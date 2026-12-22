import test from 'node:test';
import { Buffer } from "node:buffer";
import assert from 'node:assert/strict';
import { createDraftStore, FORM_FIELDS, snapshot } from '../src/drafts/draftStore.ts';

const blank = () => Object.fromEntries(FORM_FIELDS.map(key => [key, '']));
const sample = () => ({
  ...blank(), firstName: 'Synthetic', surname: 'Employee',
  aadhaarNumber: '000000000000', accountNumber: '0000000000',
  permanentAddress: 'Test address 🧪 ગુજરાતી '.repeat(80),
});
class FakeSecureStore {
  values = new Map();
  failSet = null;
  async get(key) { return this.values.get(key) ?? null; }
  async set(key, value) {
    if (this.failSet?.(key)) throw new Error('simulated secure-store failure');
    assert.ok(Buffer.byteLength(value, 'utf8') < 2048);
    this.values.set(key, value);
  }
  async remove(key) { this.values.delete(key); }
}

test('round trip all form fields and step after store recreation; no expiry', async () => {
  const native = new FakeSecureStore();
  const store = createDraftStore(native);
  const { revision } = await store.open('supervisorA');
  await store.save('supervisorA', revision, sample(), 5);
  const restored = await createDraftStore(native).open('supervisorA');
  assert.deepEqual(restored.draft, snapshot(sample(), 5));
});

test('one draft per account; account isolation and returning account recovery', async () => {
  const native = new FakeSecureStore();
  const store = createDraftStore(native);
  await store.save('a', 0, sample(), 1);
  assert.equal((await store.open('b')).draft, null);
  await store.save('b', 0, {...sample(), firstName: 'Second'}, 4);
  await store.save('a', 0, {...sample(), firstName: 'Latest'}, 2);
  assert.equal((await store.open('a')).draft.form.firstName, 'Latest');
  assert.equal((await store.open('b')).draft.form.firstName, 'Second');
  await store.clear('b');
  assert.equal((await store.open('b')).draft, null);
  assert.equal((await store.open('a')).draft.form.firstName, 'Latest');
});

test('payload excludes photos, documents, session and other properties', async () => {
  const native = new FakeSecureStore();
  const store = createDraftStore(native);
  await store.save('a', 0, {...sample(), selfieUri: 'private-photo', documentsState: ['private-doc'], token: 'private-token'}, 3);
  const dump = [...native.values.values()].join('');
  for (const value of ['private-photo', 'private-doc', 'private-token']) assert.ok(!dump.includes(value));
  assert.deepEqual(Object.keys((await store.open('a')).draft.form).sort(), [...FORM_FIELDS].sort());
});

test('failed staging save preserves previous committed draft', async () => {
  const native = new FakeSecureStore();
  const store = createDraftStore(native);
  await store.save('a', 0, sample(), 2);
  native.failSet = key => key.endsWith('.b.1');
  await assert.rejects(store.save('a', 0, {...sample(), firstName: 'Changed'}, 6));
  native.failSet = null;
  const restored = await createDraftStore(native).open('a');
  assert.equal(restored.draft.form.firstName, 'Synthetic');
  assert.equal(restored.draft.step, 2);
  assert.ok(![...native.values.keys()].some(key => key.includes('.b.')));
});

test('failed pointer publish preserves old draft', async () => {
  const native = new FakeSecureStore();
  const store = createDraftStore(native);
  await store.save('a', 0, sample(), 2);
  native.failSet = key => key.endsWith('.active');
  await assert.rejects(store.save('a', 0, {...sample(), firstName: 'Changed'}, 3));
  native.failSet = null;
  assert.equal((await store.open('a')).draft.form.firstName, 'Synthetic');
});

test('serialized rapid edits and discard cannot resurrect an old draft', async () => {
  const native = new FakeSecureStore();
  const store = createDraftStore(native);
  await Promise.all([
    store.save('a', 0, {...sample(), firstName: 'First'}, 1),
    store.save('a', 0, {...sample(), firstName: 'Second'}, 2),
    store.save('a', 0, {...sample(), firstName: 'Third'}, 3),
  ]);
  assert.equal((await store.open('a')).draft.form.firstName, 'Third');
  const clear = store.clear('a');
  const stale = store.save('a', 0, sample(), 1);
  await clear;
  assert.equal(await stale, false);
  const entry = await store.open('a');
  assert.equal(entry.draft, null);
  assert.deepEqual([...native.values.values()], ['none']);
  await store.save('a', entry.revision, sample(), 1);
  assert.ok((await store.open('a')).draft);
});

test('submission marker survives restart, blocks unsafe form restoration, clears on success', async () => {
  const native = new FakeSecureStore();
  const store = createDraftStore(native);
  await store.save('a', 0, sample(), 6);
  await store.markStarted('a');
  await store.markStarted('a');
  const restored = createDraftStore(native);
  assert.equal((await restored.open('a')).draft.submissionStarted, true);
  assert.equal(await restored.save('a', 0, sample(), 1), false);
  await restored.clear('a');
  assert.equal((await createDraftStore(native).open('a')).draft, null);
});

test('empty form does not create a draft and invalid owner/step are rejected', async () => {
  const native = new FakeSecureStore();
  const store = createDraftStore(native);
  await store.save('a', 0, blank(), 1);
  assert.equal((await store.open('a')).draft, null);
  await assert.rejects(store.open('a.b'));
  assert.throws(() => snapshot(sample(), 7));
});

test('corrupt committed draft fails closed, never silently replaces it', async () => {
  const native = new FakeSecureStore();
  const store = createDraftStore(native);
  await store.save('a', 0, sample(), 4);
  native.values.delete('emp.registration.v1.a.a.0');
  await assert.rejects(store.open('a'));
  await assert.rejects(store.save('a', 0, sample(), 2));
});

test('submission ID and manifest persist before any upload; retry does not change them', async () => {
  const native = new FakeSecureStore();
  const store = createDraftStore(native);
  await store.save('a', 0, sample(), 6);
  const id = 'd28a8dde-e3a8-4315-9a55-76ffc0010101';
  const slots = ['selfie', 'aadhaar_front', 'aadhaar_back', 'pan_main'];
  await store.beginSubmission('a', id, slots);
  const restored = createDraftStore(native);
  assert.deepEqual((await restored.open('a')).draft.submission, {id, slots});
  assert.deepEqual(await restored.beginSubmission('a', 'd28a8dde-e3a8-4315-9a55-76ffc0010102', ['selfie']), {id, slots});
  assert.equal(await restored.save('a', 0, sample(), 2), false);
  assert.equal((await restored.open('b')).draft, null);
  await restored.clear('a');
  assert.equal((await restored.open('a')).draft, null);
});

test('failed submission journal write does not mark an unstarted draft as submitted', async () => {
  const native = new FakeSecureStore();
  const store = createDraftStore(native);
  await store.save('a', 0, sample(), 6);
  native.failSet = key => key.endsWith('.active');
  await assert.rejects(store.beginSubmission('a', 'd28a8dde-e3a8-4315-9a55-76ffc0010101', ['selfie']));
  native.failSet = null;
  assert.equal((await createDraftStore(native).open('a')).draft.submissionStarted, false);
});
