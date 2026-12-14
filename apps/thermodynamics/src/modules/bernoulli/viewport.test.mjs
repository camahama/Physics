import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
const compiled=ts.transpile(readFileSync(new URL('./viewport.ts',import.meta.url),'utf8'),{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ES2022});
const {fitHeights,heightToY,yToHeight,pixelsPerMetre,heightTicks,venturiColumnLayout,tankCanvasHeight,heightEditStep,formatHeight,formatFlowLitres,extendHeightView,containHeights}=await import(`data:text/javascript;base64,${Buffer.from(compiled).toString('base64')}`);
test('fit handles small, large, negative and coincident elevations',()=>{
 for(const heights of [[0,.01],[-1000,2500],[100,101],[2,2],[-20,-10]]){
  const view=fitHeights(heights);assert.ok(view.max>view.min);
  for(const z of heights){const y=heightToY(z,view);assert.ok(y>85&&y<490);assert.ok(Math.abs(yToHeight(y,view)-z)<1e-8);}
  const ticks=heightTicks(view);assert.ok(ticks.length>0&&ticks.length<=10);assert.ok(ticks.every(z=>z>=view.min&&z<=view.max));
 }
});
test('rescaling preserves geometry and physical speed in metres',()=>{
 for(const view of [{min:-3,max:6},fitHeights([-100,200])]){
  const pixels=heightToY(1,view)-heightToY(4,view);
  assert.ok(Math.abs(pixels/pixelsPerMetre(view)-3)<1e-10);
 }
});

test('small Venturi differences remain visible without changing physical column values',()=>{
 const levels=[4.48,4.41834,4.48],copy=[...levels];
 const view=venturiColumnLayout(levels,50,true);
 assert.equal(view.enlarged,true);assert.ok(Math.abs(view.levels[1]-view.levels[0]-160)<1e-8);
 assert.deepEqual(levels,copy);assert.equal(view.levels[0],view.levels[2]);
 for(const h of [[4,4,4],[4,-1,4]]){
  const v=venturiColumnLayout(h,50,true);assert.equal(v.enlarged,false);assert.ok(v.levels.every(Number.isFinite));
 }
});

test('Venturi diameter and column difference share a length scale, also when zoomed',()=>{
 const levels=[4.48,4.41834,4.48];
 for(const zoom of [true,false]){
  const view=venturiColumnLayout(levels,50,zoom,220/.05);
  const diameterPixels=.05*view.scale;
  const differencePixels=view.levels[1]-view.levels[0];
  assert.ok(Math.abs(differencePixels/diameterPixels-(levels[0]-levels[1])/.05)<1e-10);
 }
 const capped=venturiColumnLayout([4,3.99999,4],50,true,220/.05);
 assert.ok(.05*capped.scale<=220);
});

test('tank canvas balances diagram height with partially visible results',()=>{
 const wide=tankCanvasHeight(1600,1200,200,200);assert.ok(wide>350&&wide<500);
 const classic=tankCanvasHeight(700,768,150,200);assert.ok(classic>450&&classic<=610);
 const view={min:-3,max:6};
 for(const height of [wide,classic,610]){
  for(const z of [-3,0,4,6])assert.ok(Math.abs(yToHeight(heightToY(z,view,height),view,height)-z)<1e-8);
  assert.ok(Math.abs((heightToY(1,view,height)-heightToY(4,view,height))/pixelsPerMetre(view,height)-3)<1e-8);
 }
});

test('centimetre setups rescale tightly and retain small readings',()=>{
 const view=fitHeights([0,.03,.045,-.02]);assert.ok(view.max-view.min<.1);
 assert.ok(heightEditStep(view)<=.001);
 assert.equal(formatHeight(.005),'0.005');assert.equal(formatFlowLitres(.0000005),'0.0005');
 const tiny=fitHeights([0,.002]);assert.ok(tiny.max-tiny.min<.003);
});

test('outlet edits can pass below zero even after zooming into positive heights',()=>{
 const view={min:.01,max:.3};
 const extended=extendHeightView(view,-.2);assert.ok(extended.min<-.2);assert.equal(extended.max,view.max);
 assert.deepEqual(extendHeightView(view,.1),view);
 const y=heightToY(-.2,view);assert.ok(yToHeight(y,view)<0);
 const scaled=fitHeights([0,.25,.3,-.2]);assert.ok(scaled.min<-.2);
});

test('zooming never clips points or vessel, including small and negative heights',()=>{
 for(const heights of [[0,3,7.5,1,2,4],[0,.25,.3,.02,-.2],[-100,250,10],[2,2]]){
  let view=fitHeights(heights);
  for(let i=0;i<10;i++){
   const middle=(view.min+view.max)/2,half=(view.max-view.min)/4;
   view=containHeights({min:middle-half,max:middle+half},heights);
   for(const h of heights)for(const canvasHeight of [260,400,610]){
    const y=heightToY(h,view,canvasHeight);
    assert.ok(y>55&&y<canvasHeight-40,`${h} outside ${canvasHeight}px drawing`);
   }
  }
 }
 const wide={min:-10,max:10};assert.deepEqual(containHeights(wide,[0,1]),wide);
});
