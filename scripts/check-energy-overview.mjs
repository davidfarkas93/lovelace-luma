import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import ts from "typescript";

function compile(file, imports = {}) {
  const { outputText } = ts.transpileModule(readFileSync(new URL(file, import.meta.url), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  const exports = {};
  vm.runInNewContext(outputText, { exports, require: name => imports[name] });
  return exports;
}

const localize = compile("../src/localize.ts");
const presentation = compile("../src/presentation.ts", { "./localize": localize });
const { energyBalance, energyKwh, powerWatts } = compile("../src/energy-overview.ts", { "./presentation": presentation });
const entity = (state, unit, restored = false) => ({ state, attributes: { unit_of_measurement: unit, restored } });
const flow = segments => Array.from(segments, ({ channel, watts }) => [channel, watts]);

assert.equal(powerWatts(entity("0", "W")), 0);
assert.equal(powerWatts(entity("2.4", "kW")), 2_400);
assert.equal(powerWatts(entity("-0.8", "kW")), -800);
assert.equal(powerWatts(entity("420", "kWh")), null);
assert.equal(powerWatts(entity("420", "W", true)), null);
assert.equal(powerWatts(entity("unavailable", "W")), null);
assert.equal(energyKwh(entity("2340", "Wh")), 2.34);
assert.equal(energyKwh(entity("-2", "kWh")), null);

let result = energyBalance(700, 1235, 535, false);
assert.equal(result.grid, -535);
assert.equal(result.scale, 1235);
assert.deepEqual(flow(result.sources), [["solar", 700], ["import", 535]]);
assert.deepEqual(flow(result.destinations), [["home", 1235], ["export", 0]]);
result = energyBalance(2400, 1650, 750);
assert.deepEqual(flow(result.sources), [["solar", 2400], ["import", 0]]);
assert.deepEqual(flow(result.destinations), [["home", 1650], ["export", 750]]);
assert.equal(result.scale, 2400);
assert.equal(energyBalance(220, 550, null).sources, null);
assert.equal(energyBalance(220, 550, null).destinations, null);
assert.equal(energyBalance(220, null, 60).destinations, null);
assert.equal(energyBalance(100, 440, -300).scale, 440);
assert.equal(energyBalance(0, 0, 0).scale, 0);
result = energyBalance(2400, 2160, -240, false, [540, -500, -280]);
assert.equal(result.grid, 240);
assert.equal(result.hasPhases, true);
assert.equal(result.imported, 540);
assert.equal(result.exported, 780);
assert.deepEqual(flow(result.sources), [["solar", 2400], ["import", 540]]);
assert.deepEqual(flow(result.destinations), [["home", 2160], ["export", 780]]);
result = energyBalance(1400, 1400, 0, true, [700, -700, 0]);
assert.equal(result.imported, 700);
assert.equal(result.exported, 700);
result = energyBalance(700, 1235, 535, false, [135, null, 150]);
assert.equal(result.hasPhases, false);
assert.equal(result.imported, 535);
assert.equal(result.exported, 0);
result = energyBalance(0, 400, null, true, [100, 100, 200], false);
assert.equal(result.hasPhases, true);
assert.equal(result.grid, null);
assert.equal(result.imported, 400);
assert.equal(result.exported, 0);
assert.equal(result.gridOnly, true);
result = energyBalance(0, 425, 424, false, [212, 176, 34]);
assert.equal(result.imported, 424, "Single-direction import uses the aggregate meter, not the phase sum");
assert.equal(result.home, 425, "The household measurement remains independent");
assert.equal(result.gridOnly, true);
assert.equal(energyBalance(0, 425, 424, false, [212, null, 34]).gridOnly, false);
assert.equal(energyBalance(null, 425, 424, false, [212, 176, 34]).gridOnly, false);
assert.equal(energyBalance(0, 425, 424, false, [540, -150, 34]).gridOnly, false);
assert.equal(energyBalance(0, 0, 424, false, [-422, 0, 0]).gridOnly, false);
console.log("Energy overview: units, both grid sign conventions, balance scale, zero and missing inputs passed.");
