import { test } from "node:test";
import assert from "node:assert/strict";
import ts from "typescript";
import { readFileSync } from "node:fs";
const source = readFileSync(new URL("../src/utils/ist.ts", import.meta.url), "utf8");
const js = ts.transpileModule(source, { compilerOptions: {module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022} }).outputText;
const { formatIstDate, istDateKey, calendarDateKey } = await import("data:text/javascript;base64," + Buffer.from(js).toString("base64"));
test("IST day boundary and timestamp rendering independent of device zone", () => {
  assert.equal(istDateKey(new Date("2026-12-31T18:29:59Z")), "2026-12-31");
  assert.equal(istDateKey(new Date("2026-12-31T18:30:00Z")), "2027-01-01");
  assert.equal(formatIstDate("2026-12-23T20:00:00Z", true), "24-12-2026 01:30 IST");
  assert.equal(formatIstDate("2026-12-23T20:00:00Z"), "24-12-2026");
  assert.equal(formatIstDate("invalid"), "N/A");
  assert.equal(calendarDateKey("2024-02-29T00:00:00.000Z"), "2024-02-29");
});
