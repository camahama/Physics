import fs from 'node:fs';
import ts from 'typescript';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const src = fs.readFileSync(new URL('./index.ts', import.meta.url),'utf8').replace(/^import .*;$/gm,'').replace('export function','function');
const test = `
function reset(type) {
 shapeReference = null; state.processes = createPresetCycle(type);
 state.axisRange = {...DEFAULT_AXIS_RANGE}; state.stateValues = {}; state.stateValueOrigins = {};
 state.molarAmount = ''; state.molarAmountOrigin = undefined; state.gasMass = ''; state.gasMassOrigin = undefined;
}
function run(type, entries) {
 reset(type);
 for (const [label,key,value] of entries) {
  setStateFieldValue(label,key,String(value),'user'); applyStateValuesToGeometry(label);
  assert.equal(state.solverError,''); assert.equal(getNumberedStates().length,4);
 }
 return getNumberedStates().map(p=>[xToVolumeLiters(p.x), yToPressureAtm(p.y)]);
}
for (const type of ['square','stirling']) {
 const entries = [[1,'p',10],[2,'v',20],[3,'p',2],[1,'v',5]];
 const a=run(type,entries), b=run(type,[...entries].reverse());
 a.forEach((point,i)=>point.forEach((value,j)=>assert.ok(Math.abs(value-b[i][j])<1e-6)));
 assert.ok(Math.abs(a[0][0]-a[1][0])>1); assert.ok(Math.abs(a[0][1]-a[3][1])>1);
 assert.ok(Math.abs(a[0][1]-10)<1e-6); assert.ok(Math.abs(a[1][0]-20)<1e-6);
}
reset('square');
setStateFieldValue(1,'p','10','user'); applyStateValuesToGeometry(1);
const before=JSON.stringify(state.processes);
setStateFieldValue(2,'p','5','user'); applyStateValuesToGeometry(2);
assert.ok(state.solverError); assert.equal(JSON.stringify(state.processes),before);
console.log('Process regression checks passed');
`;
vm.runInNewContext(ts.transpile(src+'\n'+test,{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.None}),{assert,console});
