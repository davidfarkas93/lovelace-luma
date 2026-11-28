import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

process.env.TZ = 'Europe/Budapest';
const { outputText } = ts.transpileModule(readFileSync(new URL('../src/history.ts', import.meta.url), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
});
const exports = {};
vm.runInNewContext(outputText, { exports, Date });
const { historyNumber, historyTimestamp, recordTime, recordValue, historyGroups, chartWindow, bucketCenter, bucketStart, shiftBucket, activityAt, activityIntervals, mergeActivityIntervals, historySegments, historyLinePoints, tooltipLeft } = exports;
const plain = value => JSON.parse(JSON.stringify(value));
for (const value of [null, undefined, '', ' ', true, 'unknown', 'unavailable', NaN, Infinity]) assert.equal(historyNumber(value), undefined);
assert.equal(historyNumber('0'), 0);
assert.equal(historyTimestamp(1792252275.725), 1792252275725);
assert.equal(historyTimestamp(1792252275725), 1792252275725);
assert.equal(recordTime({lc:1792252275,lu:1792252375}),1792252375000);
assert.equal(recordValue({s:'heat',a:{current_temperature:22.4}},'current_temperature'),22.4);
assert.equal(recordValue({s:'unavailable',a:{current_temperature:22.4}},'current_temperature'),undefined);
assert.equal(recordValue({s:'heat',a:{restored:true,hvac_action:'heating'}},'hvac_action'),undefined);
assert.equal(historyGroups({'sensor.ev':[{s:'0',lu:1792252275}]}).length,1);
assert.equal(historyGroups([[{entity_id:'sensor.ev',state:'0'}]])[0].id,'sensor.ev');

const now = new Date('2026-10-17T20:00:00+02:00').getTime();
const days = chartWindow(now, 14*24, 'day');
assert.equal(new Date(days.start).getDate(),4); // Fourteen calendar days including today, no partial 15th bar.
assert.equal(new Date(days.end).getDate(),18);
const starts = Array.from({length:15},(_,i)=>shiftBucket(days.start,'day',i-1));
const visible = starts.filter(time=>time>=days.start&&time<days.end);
assert.equal(visible.length,14);
assert(visible.every((time,index)=>index===0||bucketCenter(time,'day')>bucketCenter(visible[index-1],'day')));
const months = chartWindow(now,365*24,'month');
assert.equal(new Date(months.start).getMonth(),10);
assert.equal(new Date(months.start).getFullYear(),2025);
assert.equal(new Date(months.end).getMonth(),10);
assert.equal(new Date(months.end).getFullYear(),2026);
const dst = new Date('2026-10-25T00:00:00+02:00').getTime();
assert.equal(shiftBucket(dst,'day',1)-dst,25*3600000);
assert.equal(bucketStart(now,'day'),new Date('2026-10-17T00:00:00+02:00').getTime());

assert.deepEqual(plain(activityIntervals([{time:0,active:true},{time:15,active:undefined},{time:18,active:true}],{start:10,end:20})),[{start:10,end:15},{start:18,end:20}]);
assert.deepEqual(plain(activityIntervals([{time:12,active:false}],{start:10,end:20})),[]);
assert.deepEqual(plain(mergeActivityIntervals([{start:10,end:15},{start:14,end:18},{start:20,end:22}])),[{start:10,end:18},{start:20,end:22}]);
assert.deepEqual(plain(historySegments([{time:0,value:5},{time:15},{time:18,value:0}],{start:10,end:20})),[[{time:10,value:5},{time:15,value:5}],[{time:18,value:0},{time:20,value:0}]]);
assert.deepEqual(plain(historySegments([{time:15}],{start:10,end:20})),[]);
assert.equal(tooltipLeft(0,150,300),8);
assert.equal(tooltipLeft(300,150,300),142);
assert.equal(tooltipLeft(150,150,300),75);
console.log('History: recorder timestamps/attributes, calendar buckets/DST, unknown gaps, activity unions and tooltip bounds passed.');

// An old zero followed hours later by the first charging measurement must
// remain flat until that measurement; area fills use the same stepped path.
const sparse = [{time:0,value:0},{time:8*3600000,value:4200},{time:9*3600000,value:0}];
assert.deepEqual(plain(historyLinePoints(sparse,'step')),[
  {time:0,value:0},{time:8*3600000,value:0},{time:8*3600000,value:4200},
  {time:9*3600000,value:4200},{time:9*3600000,value:0},
]);
assert.deepEqual(plain(historyLinePoints(sparse)),sparse);
const gapSegments=historySegments([{time:0,value:0},{time:4},{time:8,value:4200}],{start:0,end:10});
assert.equal(historyLinePoints(gapSegments[0],'step').at(-1).time,4);
assert.equal(historyLinePoints(gapSegments[1],'step')[0].time,8);
console.log('History: sparse step changes keep old values until the new measurement and preserve unavailable gaps.');

// Per-room hover states use the last recorded change, never a future sample
// or the thermostat's current state. Unknowns terminate the previous state.
const activity = [{time:10,active:true},{time:15},{time:18,active:false},{time:20,active:true}];
assert.equal(activityAt(activity,9),undefined);
assert.equal(activityAt(activity,10),true);
assert.equal(activityAt(activity,14.999),true);
assert.equal(activityAt(activity,15),undefined);
assert.equal(activityAt(activity,17),undefined);
assert.equal(activityAt(activity,18),false);
assert.equal(activityAt(activity,20),true);
assert.equal(activityAt([],20),undefined);
console.log('History: per-source activity tooltips respect transitions, missing seeds and unavailable gaps.');

// A continuous curve goes through the recorder samples and its control
// values cannot fabricate a peak, even when sample intervals vary widely.
const { historyCurve } = exports;
const uneven = [{time:0,value:18},{time:80,value:18.5},{time:81,value:21},{time:400,value:20},{time:402,value:20},{time:910,value:18}];
const curve = historyCurve(uneven);
assert.deepEqual(plain([curve.first, ...curve.segments.map(segment=>segment.end)]),uneven);
assert.ok(curve.segments.some(segment=>segment.controls));
for (const [index, {end, controls}] of curve.segments.entries()) {
  if (!controls) continue;
  let prior = uneven[index];
  const direction = Math.sign(end.value - prior.value);
  for (const point of [...controls,end]) {
    assert.ok(Number.isFinite(point.value) && Number.isFinite(point.time));
    assert.ok(point.time > prior.time);
    assert.ok((point.value - prior.value)*direction >= -1e-10);
    prior = point;
  }
}
const duplicate = historyCurve([{time:0,value:2},{time:3,value:5},{time:3,value:4},{time:8,value:4}]);
assert.deepEqual(plain(duplicate.segments.map(segment=>segment.end)),[{time:3,value:4},{time:8,value:4}]);
assert.deepEqual(plain(historyCurve([{time:1,value:10}])),{first:{time:1,value:10},segments:[]});
assert.equal(historyCurve([]),undefined);
assert.deepEqual(plain(gapSegments.map(samples=>historyCurve(samples).segments.at(-1).end.time)),[4,10]);
console.log('History: smooth geometry preserves samples, extrema, timestamp order and gaps.');

const { temperatureAxis } = exports;
const roomAxis = temperatureAxis(20.73, 21.77);
assert.deepEqual(plain(roomAxis.ticks), [20.8, 21, 21.2, 21.4, 21.6]);
assert.equal(roomAxis.decimals, 1);
assert.deepEqual(plain(temperatureAxis(21.11, 21.14)), {
  min: 21.1, max: 21.2, ticks: [21.1, 21.2], decimals: 1,
});
assert.deepEqual(plain(temperatureAxis(-0.14, 0.23).ticks), [-0.1, 0, 0.1, 0.2]);
assert.equal(temperatureAxis(18, 85).decimals, 0);
console.log('History: temperature axes use round ticks up to tenths, including flat trends and negative readings.');

const { withoutTransientSpikes } = exports;
const filter = {max_delta: .1, max_duration_seconds: 600};
const samples = (entries) => entries.map(([minute, value]) => ({time: minute * 60000, value}));
const noise = samples([[0,21.4],[1,21.5],[2,21.5],[7,21.4],[8,21.3],[9,21.4],[15,21.6]]);
assert.deepEqual(plain(withoutTransientSpikes(noise, filter)),samples([[0,21.4],[7,21.4],[9,21.4],[15,21.6]]));
assert.equal(noise.length,7); // Hover and touch use the original samples.
for (const preserved of [
  samples([[0,21.4],[2,21.5],[13,21.4]]), // Sustained shift.
  samples([[0,21.4],[2,21.6],[4,21.4]]), // A larger change, even if brief.
  samples([[0,21.4],[2,21.5],[3,21.5]]), // No confirmed return.
  samples([[0,21.4],[2,21.5],[3,21.6],[5,21.4]]), // A larger change within the candidate window.
]) assert.deepEqual(plain(withoutTransientSpikes(preserved, filter)),preserved);
const gapNoise = [{time:0,value:20},{time:60000,value:20.1},{time:120000},{time:180000,value:20}];
const plotted = historySegments(gapNoise,{start:0,end:240000}).map(segment=>withoutTransientSpikes(segment,filter));
assert.equal(plotted.length,2);
assert.equal(plotted[0].at(-1).value,20.1); // Never infer a return through an unavailable reading.
assert.equal(plotted[1][0].time,180000);
console.log('History: only small, short excursions with a known return are filtered.');
