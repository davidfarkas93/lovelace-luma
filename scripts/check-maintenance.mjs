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

const localize = compile('../src/localize.ts');
const presentation = compile('../src/presentation.ts', { './localize': localize });
const waste = compile('../src/waste.ts', { './localize': localize, './presentation': presentation });
const { readMaintenanceGroup, compareMaintenanceTasks } = compile('../src/maintenance.ts', {
  './localize': localize, './presentation': presentation, './waste': waste,
  './helpers': { entityName: (entity, fallback) => entity.attributes.friendly_name ?? fallback },
});
const states = {};
function add(id, state, attributes = {}) {
  states[id] = { entity_id: id, state, attributes };
}
const battery = { device_class: 'battery', unit_of_measurement: '%' };
add('sensor.low', '0', battery);
add('sensor.watch', '25', battery);
add('sensor.full', '60', battery);
add('sensor.out_of_range', '101', battery);
add('sensor.restored', '14', { ...battery, restored: true });
add('sensor.simulated', '2', battery);
add('sensor.phone', '6', battery);
add('sensor.hidden', '4', battery);
add('sensor.named_battery', '7', { unit_of_measurement: '%' });
add('sensor.near', '14');
add('sensor.expired', '-2');
add('sensor.later', '30');
add('sensor.offline', 'unavailable');
add('sensor.prefilter', '0');
add('binary_sensor.backup_stale', 'on');
add('input_button.watered', 'unknown');
const hass = { locale: { language: 'en' }, states, entities: {
  'sensor.phone': { platform: 'mobile_app' },
  'sensor.hidden': { hidden_by: 'user' },
} };
const certs = ['later', 'offline', 'near', 'expired'].map(name => ({
  entity: `sensor.${name}`, name, format: 'number', critical_below: 14, below: 30, priority: 'planned', task: 'Review certificate',
}));
const model = readMaintenanceGroup(hass, {
  items: [
    { entity: 'sensor.prefilter', name: 'Filter', format: 'number', below: 24 },
    { entity: 'binary_sensor.backup_stale', name: 'Backup', priority: 'critical', due_states: ['on'], states: { on: 'Stale' } },
    { entity: 'input_button.watered', name: 'Last watering', format: 'date' },
    { entity: 'sensor.missing', name: 'Missing source', format: 'number', below: 24 },
  ],
  list: { items: certs },
  batteries: { warning_below: 60, critical_below: 25, exclude: ['sensor.simulated'], exclude_platforms: ['mobile_app'] },
});
assert.equal(JSON.stringify(model.items.map(row => [row.status, row.value])),
  JSON.stringify([['due', '0'], ['critical', 'Stale'], ['missing', 'Unknown'], ['missing', 'Unavailable']]));
assert.equal(JSON.stringify(model.list.map(row => [row.item.name, row.status])),
  JSON.stringify([['expired', 'critical'], ['near', 'planned'], ['later', 'normal'], ['offline', 'missing']]));
assert.equal(JSON.stringify(model.low.map(row => [row.item.entity, row.status])),
  JSON.stringify([['sensor.low', 'critical'], ['sensor.watch', 'planned']]));
assert.equal(model.batteries[0].value, '0%');
assert.equal(model.batteries.filter(row => row.status === 'missing').length, 2);
assert.equal(model.batteries.length, 5);
assert.ok(compareMaintenanceTasks(model.items[1], model.items[0]) < 0);
assert.ok(compareMaintenanceTasks(model.items[0], model.list[1]) < 0);
console.log('Maintenance: task priorities, strict thresholds, real zero, missing data and physical battery filters passed.');

add('sensor.general_collection', '1 day', { daysTo: 1 });
add('sensor.plastic_collection', '1 day', { daysTo: '1' });
add('sensor.paper_collection', 'unknown', { daysTo: 0 });
add('sensor.organic_collection', '2 days', { daysTo: null });
add('input_boolean.bins_out', 'off');
const schedule = { waste: { hash: 'waste', acknowledgement_entity: 'input_boolean.bins_out',
  items: ['general', 'plastic', 'paper', 'organic'].map(name => ({ entity: `sensor.${name}_collection`, name })) } };
let collection = readMaintenanceGroup(hass, schedule).waste;
assert.equal(collection.types, 'general · plastic');
assert.equal(collection.nearest, 1);
assert.equal(collection.task.item.action.service, 'input_boolean.turn_on');
assert.equal(collection.task.actionAvailable, true);
assert.equal(collection.rows.filter(row => row.status === 'missing').length, 2);
add('input_boolean.bins_out', 'on');
collection = readMaintenanceGroup(hass, schedule).waste;
assert.equal(collection.done, true);
assert.equal(collection.task, undefined);
add('input_boolean.bins_out', 'unavailable');
assert.equal(readMaintenanceGroup(hass, schedule).waste.task.actionAvailable, false);
add('sensor.general_collection', '2 days', { daysTo: 2 });
add('sensor.plastic_collection', '2 days', { daysTo: 2 });
assert.equal(readMaintenanceGroup(hass, schedule).waste.task, undefined);
assert.equal(waste.wasteDays({ state: '0 days', attributes: { daysTo: 0, restored: true } }), undefined);
assert.equal(waste.wasteDays({ state: '0 days', attributes: { daysTo: -1 } }), undefined);
assert.equal(waste.wasteDays({ state: '0 days', attributes: { daysTo: 0 } }), 0);
assert.match(waste.wasteDateLabel({ locale: {language: 'en'}, config: {time_zone: 'Europe/Budapest'} },
  1, new Date('2026-12-27T23:15:00Z')), /Dec 29/);
console.log('Collection: shared dates, real today, missing feeds, acknowledgement and Home Assistant time zone passed.');
