import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
const compiled=ts.transpile(readFileSync(new URL('./units.ts',import.meta.url),'utf8'),{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ES2022});
const {parseQuantity}=await import(`data:text/javascript;base64,${Buffer.from(compiled).toString('base64')}`);
test('compatible quantities convert exactly, including exercise inputs',()=>{
 for(const [raw,unit,expected] of [['50 l/min','l/s',50/60],['3 cm','mm',30],['0,91 kg/dm³','kg/m³',910],['0.91 g/cm^3','kg/m³',910],['550 Pa','kPa',.55],['0.1 bar','kPa',10],['10','mm',10],['8.333333333e-4 m³/s','l/s',.8333333333]]){
  assert.ok(Math.abs(parseQuantity(raw,unit)-expected)<1e-10,raw);
 }
});
test('invalid, nonfinite and incompatible units are rejected',()=>{
 for(const raw of ['','Infinity','1e999','3 kg','30 cm','10 kPa extra','hello'])assert.equal(parseQuantity(raw,'kPa'),null,raw);
});

test('density display units support entries beyond the slider range',()=>{
 for(const [raw,expected] of [['910 kg/m³',.91],['13.6 kg/dm³',13.6],['0,91',.91],['1.2 g/cm³',1.2]])assert.ok(Math.abs(parseQuantity(raw,'kg/dm³')-expected)<1e-10);
});

test('crest heights accept signed values and length units',()=>{
 for(const [raw,expected] of [['12 m',12],['50 cm',.5],['-2 m',-2],['0',0],['1.5 km',1500]])assert.equal(parseQuantity(raw,'m'),expected);
 assert.equal(parseQuantity('5 kPa','m'),null);
});
