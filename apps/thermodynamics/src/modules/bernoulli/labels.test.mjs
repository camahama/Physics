import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
const compiled=ts.transpile(readFileSync(new URL('./labels.ts',import.meta.url),'utf8'),{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ES2022});
const {placeLabels,overlapArea,geometryObstacles}=await import(`data:text/javascript;base64,${Buffer.from(compiled).toString('base64')}`);
const bounds={x:58,y:36,width:824,height:280};
const label=(id,x,y,ax=x,ay=y)=>({id,x,y,anchorX:ax,anchorY:ay,width:95,height:24});
test('crowded siphon labels avoid surface handle and one another',()=>{
 const obstacles=[{x:125,y:165,width:105,height:24},{x:190,y:200,width:40,height:40},{x:245,y:95,width:40,height:40}];
 const requests=[label('pressure',212,177,212,220),label('inlet-speed',155,180,212,180),label('outlet-speed',355,270,355,245),label('jet-speed',385,278,385,250)];
 const placed=placeLabels(requests,obstacles,bounds);
 for(let i=0;i<placed.length;i++){
  const r=placed[i];assert.ok(r.x>=bounds.x&&r.y>=bounds.y&&r.x+r.width<=bounds.x+bounds.width&&r.y+r.height<=bounds.y+bounds.height);
  for(const obstacle of [...obstacles,...placed.slice(0,i)])assert.equal(overlapArea(r,obstacle),0);
 }
 assert.deepEqual(placeLabels(requests,obstacles,bounds),placed);
});
test('uncrowded labels stay in their preferred positions; edge labels stay visible',()=>{
 const labels=[label('clear',400,150),label('edge',890,5)];const placed=placeLabels(labels,[],bounds);
 assert.equal(placed[0].x+placed[0].width/2,400);assert.equal(placed[0].y+placed[0].height/2,150);
 assert.ok(placed[1].y>=36&&placed[1].x+placed[1].width<=882);
});

test('non-rendered geometry cannot prevent module startup',()=>{
 let measured=false;
 const detached={isConnected:false,getTotalLength(){measured=true;throw new Error('non-rendered element');},getPointAtLength(){throw new Error('non-rendered element');}};
 assert.deepEqual(geometryObstacles(detached,5),[]);assert.equal(measured,false);
 assert.deepEqual(geometryObstacles({...detached,isConnected:true},5),[]);
 assert.deepEqual(geometryObstacles({...detached,isConnected:true,getTotalLength:()=>20},5),[]);
 const visible={isConnected:true,getTotalLength:()=>16,getPointAtLength:at=>({x:at,y:10})};
 assert.equal(geometryObstacles(visible,5).length,3);
});
