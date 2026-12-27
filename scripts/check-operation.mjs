import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

function compile(path, imports = {}) {
  const exports = {};
  const { outputText } = ts.transpileModule(readFileSync(new URL(path, import.meta.url), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  vm.runInNewContext(outputText, { exports, require: name => {
    assert.ok(Object.hasOwn(imports, name), `Unexpected import ${name}`);
    return imports[name];
  }, Intl });
  return exports;
}

const l10n = compile('../src/localize.ts');
const presentation = compile('../src/presentation.ts', { './localize': l10n });
const { operationActionEnabled, operationActionVisible, operationCondition, operationProgress } = compile('../src/operation.ts', {
  './presentation': presentation,
  './helpers': { conditionMatches: (entity, condition) =>
    condition.state === undefined || [condition.state].flat().includes(entity.state) },
});
const value = (state, attributes = {}) => ({ state, attributes });
const states = {
  'input_boolean.winter': value('on'),
  'binary_sensor.rain': value('on'),
  'switch.bypass': value('off'),
  'sensor.program': value('idle'),
  'sensor.progress': value('0'),
  'button.start': value('unknown'),
};
const hass = { states };
const allowed = (entity, state) => ({ entity, state });
const start = {
  when: [allowed('input_boolean.winter', 'off'), allowed('sensor.program', 'idle')],
  any: [allowed('binary_sensor.rain', 'off'), allowed('switch.bypass', 'on')],
  action: { action: 'perform-action', perform_action: 'button.press', target: { entity_id: 'button.start' } },
};
assert.equal(operationActionVisible(hass, start), false);
states['input_boolean.winter'] = value('off');
assert.equal(operationActionVisible(hass, start), false);
states['switch.bypass'] = value('on');
assert.equal(operationActionEnabled(hass, start), true);
assert.equal(operationCondition(hass, { entity: 'button.start', missing: true }), false);
states['button.start'] = value('unknown', { restored: true });
assert.equal(operationActionEnabled(hass, start), false);
assert.equal(operationCondition(hass, { entity: 'button.start', missing: true }), true);
delete states['button.start'];
assert.equal(operationActionEnabled(hass, start), false);
states['sensor.program'] = value('running');
assert.equal(operationActionVisible(hass, start), false);
const progress = { entity: 'sensor.progress', when: [allowed('sensor.program', 'running')] };
assert.equal(operationProgress(hass, progress), 0);
for (const state of ['unavailable', 'unknown', '-1', '120']) {
  states['sensor.progress'] = value(state);
  assert.equal(operationProgress(hass, progress), undefined);
}
states['sensor.progress'] = value('29', { restored: true });
assert.equal(operationProgress(hass, progress), undefined);
states['sensor.progress'] = value('29');
states['sensor.program'] = value('idle');
assert.equal(operationProgress(hass, progress), undefined);
console.log('Operation: conditional actions, winter/rain blocking, genuine zero, absent targets and unavailable progress passed.');
