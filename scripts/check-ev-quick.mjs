import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import ts from "typescript";

const { outputText } = ts.transpileModule(readFileSync(new URL("../src/ev-quick.ts", import.meta.url), "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
});
const exports = {};
vm.runInNewContext(outputText, { exports });
const { quickChargingState } = exports;

const standby = { charger: "Available", controller: "IDLE", online: true, watts: 0,
  mode: "Solar", readiness: "too_late_today", armed: false, restartInhibited: false, stale: false };
const state = changes => quickChargingState({ ...standby, ...changes });
assert.equal(state({}), "unplugged");
assert.equal(state({ armed: true }), "armed");
assert.equal(state({ charger: "Preparing", readiness: "connect_and_wait" }), "waitingForSolar");
assert.equal(state({ charger: "Preparing", stale: true }), "solarDataMissing");
assert.equal(state({ charger: "Preparing", mode: "Off" }), "manual");
assert.equal(state({ charger: "Preparing", controller: "CHARGING" }), "solarFinished");
assert.equal(state({ charger: "Preparing", watts: 100 }), "charging");
assert.equal(state({ charger: "Charging", watts: null }), "charging");
assert.equal(state({ charger: "Charging", online: false, watts: 4200 }), "offline");
assert.equal(state({ charger: "Charging", controller: "STOP_PENDING", watts: 4200 }), "stopping");
assert.equal(state({ charger: "Faulted", armed: true }), "fault");
assert.equal(state({ charger: "Finishing" }), "finished");
assert.equal(state({ charger: "Preparing", restartInhibited: true }), "reconnect");
assert.equal(state({ charger: "Available", restartInhibited: true }), "unplugged");
assert.equal(state({ charger: "SuspendedEV" }), "vehiclePaused");
assert.equal(state({ charger: "SuspendedEV", watts: 4200 }), "vehiclePaused");
assert.equal(state({ charger: undefined, watts: null }), "unknown");
console.log("EV quick view: connector and measured charging take precedence over solar planning and controls.");

const solar = ts.transpileModule(readFileSync(new URL("../src/ev-solar-intelligence.ts", import.meta.url), "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
});
vm.runInNewContext(solar.outputText, { exports });
const dayWindow = (start, end, now, zone = "Europe/Budapest") => exports.solarDayWindow(
  Date.parse(start), Date.parse(end), Date.parse(now), zone,
);
const winter = dayWindow("2026-12-28T11:10:00Z", "2026-12-28T13:40:00Z", "2026-12-28T09:40:00Z");
assert(winter && !winter.ended && winter.left > winter.now && winter.width > 0);
assert.equal(dayWindow("2026-12-28T11:10:00Z", "2026-12-28T13:40:00Z", "2026-12-28T22:40:00Z")?.ended, true);
assert.equal(dayWindow("2026-12-28T11:10:00Z", "2026-12-28T13:40:00Z", "2026-12-28T23:40:00Z"), null);
assert.equal(dayWindow("unavailable", "2026-12-28T13:40:00Z", "2026-12-28T09:40:00Z"), null);
assert.equal(dayWindow("2026-07-12T03:00:00Z", "2026-07-12T23:00:00Z", "2026-07-12T10:00:00Z"), null);
console.log("EV solar window: local time zone, expired window, invalid timestamps, and day boundaries passed.");
