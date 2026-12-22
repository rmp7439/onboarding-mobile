# Scenario 2 — local registration drafts

Scope: new employee registration only; correction and employee-update flows retain
their old behaviour. No server changes or cloud drafts. One draft per authenticated
supervisor's immutable backend account ID. Save the 38 text form fields and the
current form step; no photo, document, URI, token or full onboarding context.
No application-defined expiration. Logout preserves the account's draft; the
onboarding provider is remounted on account change.

Native Expo SecureStore encrypts the values using platform storage, with an account-scoped keychain service. Values are
small Unicode-safe chunks with a two-slot commit pointer so an interrupted save
does not overwrite the previous committed draft. The inactive slot is cleaned on
recovery; successful submission or confirmed discard invalidates queued saves and
removes both slots. Native storage errors are surfaced; there is no plaintext
fallback. Web registration remains functional without draft recovery.

A submission-started marker prevents interpreting a draft as a fresh registration
after a potentially committed API request. If the app closes mid-upload, the
supervisor must check My Applications; cross-restart upload recovery, idempotency,
and backend completion gating are explicitly Scenario 1, not implemented here.
The draft remains until confirmed discard or successful submission.

The config adds a native module and Android backup exclusion. App/runtime version
is bumped to 1.0.5 to prevent an incompatible OTA update to an older binary.
Build a fresh native client; do not publish an OTA update to 1.0.4. No release
has been performed.

## Verification

- `npm ci`
- `npm run test:drafts` (Node 24+, native secure storage modeled by an in-memory adapter)
- `npx tsc --noEmit`
- `npm run lint`

Device acceptance (use synthetic data and a development backend):
1. Start a registration, enter partial text in each step, force-stop and reopen.
   Continue restores previously committed fields/current step; photo and documents
   are not restored. Check Unicode addresses and empty fields.
2. Log out, log in as a second supervisor and create a different draft; return to
   the first supervisor and verify isolation. Check app restart and offline use
   with an existing session. Never use real identity/bank data for tests.
3. Cancel discard (draft remains); confirm discard (fresh form).
4. Finish form, select documents, submit against a development backend. After
   successful uploads, start another registration; the old draft is gone.
5. Simulate disconnect after Submit, force-stop, and verify warning rather than
   a fresh submission. Same-screen retry behaviour remains unchanged.
6. Check correction/update flows, long input, secure-store errors, and Android
   backup/restore behaviour. Force-stop can lose writes not yet committed.
