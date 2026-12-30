// Run against the packaged trial modules with TZ=Asia/Tokyo.
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
const root = pathToFileURL(process.argv[2] + "/js/").href;
const { dayOf } = await import(root + "util.js");
const { rowDay } = await import(root + "config.js");
const { insertEvent } = await import(root + "db.js");
assert.equal(dayOf(new Date("2026-01-02T03:59")), "2026-01-01");
assert.equal(dayOf(new Date("2026-01-02T04:00")), "2026-01-02");
for (const kind of ["散歩", "睡眠"]) {
  const at = new Date("2026-01-02T07:00");
  assert.equal(rowDay({ kind, at, note: "開始 2026-01-02 02:00" }), "2026-01-01");
  assert.equal(rowDay({ kind, at, value: 240 }), "2026-01-01");
}
assert.notEqual(await insertEvent(), await insertEvent());
