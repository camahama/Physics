import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
const compiled = ts.transpile(readFileSync(new URL('./model.ts', import.meta.url), 'utf8'), { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ES2022 });
const { solve, G, jetAtTime, solveVenturi, drainedLevel } = await import(`data:text/javascript;base64,${Buffer.from(compiled).toString('base64')}`);
const scene = { bottom: 0, level: 4, pressure: 30, closed: false, valve: true, stations: [{x: 2,z: 1,diameter: .08},{x: 4,z: 1,diameter: .04},{x: 7,z: 1,diameter: .08}] };
const near = (a,b) => assert.ok(Math.abs(a-b)<1e-8, `${a} != ${b}`);
test('Torricelli outlet, continuity and Bernoulli balance', () => {
 const r=solve(scene); near(r.points.at(-1).speed, Math.sqrt(2*G*3)); near(r.points.at(-1).pressure,0);
 for(const p of r.points) { near(p.pressureHead+p.kinetic+p.z,r.head); near(p.speed*Math.PI*p.diameter**2/4,r.flow); }
 near(r.points[1].speed,4*r.points[0].speed); assert.ok(r.points[1].pressure<r.points[0].pressure);
});
test('sealed pressure increases discharge; open vessel ignores pressure setting',()=>{
 assert.ok(solve({...scene,closed:true}).flow>solve(scene).flow);
 near(solve({...scene,pressure:100}).flow,solve(scene).flow);
});
test('closed valve, dry connection and high outlet stop flow',()=>{
 for(const s of [{...scene,valve:false},{...scene,level:.5},{...scene,stations:[scene.stations[0],{x:7,z:5,diameter:.08}]}]) near(solve(s).flow,0);
 near(solve({...scene,valve:false}).points[0].pressure, 3*G);
});
test('strong constriction retains ideal flow and negative pressure',()=>{
 const r=solve(scene);assert.ok(r.flow>0);assert.ok(r.points[1].pressure < -99);
});
test('primed siphon flows over a crest; outlet drop sets flow',()=>{
 const siphon={...scene,bottom:1,level:3,stations:[{x:2.5,z:2,diameter:.05},{x:4,z:5,diameter:.05},{x:6,z:-1,diameter:.05}]};
 const r=solve(siphon);assert.ok(r.flow>0);assert.ok(r.points[1].pressure<0);
 near(r.points.at(-1).speed,Math.sqrt(2*G*4));near(r.points.at(-1).pressure,0);
 const raised=solve({...siphon,stations:siphon.stations.map((p,i)=>i===1?{...p,z:6}:p)});
 near(raised.flow,r.flow);assert.ok(raised.points[1].pressure<r.points[1].pressure);
 near(solve({...siphon,stations:siphon.stations.map((p,i)=>i===2?{...p,z:3}:p)}).flow,0);
});

test('negative elevations obey continuity and Bernoulli; datum changes preserve flow',()=>{
 const low={...scene, bottom:-3,level:-.5,stations:scene.stations.map(p=>({...p,z:-2}))};
 const r=solve(low); assert.ok(r.flow>0); near(r.points.at(-1).speed,Math.sqrt(2*G*1.5));
 for(const p of r.points)near(p.pressureHead+p.kinetic+p.z,r.head);
 const shifted=solve({...low,bottom:low.bottom+2,level:low.level+2,stations:low.stations.map(p=>({...p,z:p.z+2}))});
 near(shifted.flow,r.flow);r.points.forEach((p,i)=>near(shifted.points[i].pressure,p.pressure));
});
test('raising bottom above inlet blocks flow without changing head of a submerged inlet',()=>{
 near(solve({...scene,bottom:2}).flow,0);
 near(solve({...scene,bottom:.5}).flow,solve(scene).flow);
});

test('free jet accelerates under gravity while preserving volume flow',()=>{
 const v=4,d=.06,q=Math.PI*d*d*v/4;
 for(const t of [0,.1,.5,1,2]){
  const j=jetAtTime(v,d,t);near(j.x,v*t);near(j.fall,G*t*t/2);
  near(Math.PI*j.diameter*j.diameter*j.speed/4,q);
  near(j.speed*j.speed,v*v+2*G*j.fall);
  assert.ok(j.diameter<=d);
 }
});

test('cavitation is advisory and does not cut off ideal flow',()=>{
 const r=solve(scene);assert.ok(r.cavitation);assert.ok(r.flow>0);
 const wide={...scene,stations:scene.stations.map(p=>({...p,diameter:.08}))};
 assert.equal(solve(wide).cavitation,false);
 near(solve(wide).flow,r.flow);
 assert.equal(solve({...scene,valve:false}).cavitation,false);
 const siphon={...wide,stations:wide.stations.map((p,i)=>({...p,z:i===1?5:1}))};
 assert.equal(solve(siphon).cavitation,false);
});

test('Venturi columns measure pressure drop and full ideal recovery',()=>{
 const r=solveVenturi(.002,.06,.035,4);assert.ok(r.points[1].speed>r.points[0].speed);
 assert.ok(r.points[1].pressureHead<r.points[0].pressureHead);
 near(r.points[2].pressureHead,4);near(r.points[2].speed,r.points[0].speed);
 near(r.deltaHead,(r.points[1].speed**2-r.points[0].speed**2)/(2*G));
 for(const p of r.points){near(p.pressureHead+p.kinetic,r.head);near(p.speed*Math.PI*p.diameter**2/4,.002);}
 assert.equal(r.suction,false);
});
test('Venturi rests at equal column levels and predicts quadratic drop',()=>{
 const rest=solveVenturi(0,.06,.035,4);near(rest.deltaHead,0);
 for(const p of rest.points){near(p.speed,0);near(p.pressureHead,4);}
 near(solveVenturi(.002,.06,.035,4).deltaHead,4*solveVenturi(.001,.06,.035,4).deltaHead);
 near(solveVenturi(.002,.06,.06,4).deltaHead,0);
 assert.ok(solveVenturi(.004,.06,.02,1).suction);
});

test('beer keg exercise: 0.50 litre in 20 s through a 10 mm tap, one metre rise',()=>{
 const flow=.0005/20,diameter=.01,speed=flow/(Math.PI*diameter**2/4);
 const pressure=(1000*G+500*speed**2)/1000;
 const r=solve({bottom:0,level:3,pressure,closed:true,valve:true,stations:[{x:2.5,z:1,diameter:.02},{x:4.25,z:2,diameter:.02},{x:6,z:4,diameter}]});
 near(r.flow,flow);near(.0005/r.flow,20);near(r.points.at(-1).speed,speed);
 near(r.points.at(-1).pressure,0);assert.ok(pressure>9.86&&pressure<9.861);
});

test('Venturi density scales pressure, not velocity or column difference at fixed flow',()=>{
 const water=solveVenturi(.002,.06,.035,4,1000),dense=solveVenturi(.002,.06,.035,4,2000);
 near(water.deltaHead,dense.deltaHead);
 water.points.forEach((p,i)=>{near(p.speed,dense.points[i].speed);near(dense.points[i].pressure,2*p.pressure);});
 const pressure=40000;
 const a=solveVenturi(.002,.06,.035,pressure/(1000*G),1000);
 const b=solveVenturi(.002,.06,.035,pressure/(2000*G),2000);
 near(a.points[0].pressure,b.points[0].pressure);near(a.deltaHead,b.deltaHead);
 near(b.points[0].pressureHead,a.points[0].pressureHead/2);
 near(b.points[0].pressure-b.points[1].pressure,2*(a.points[0].pressure-a.points[1].pressure));
});

test('olive oil exercise: 50 litres per minute, 50/30 mm diameters, density 910',()=>{
 const r=solveVenturi(50/60000,.05,.03,40000/(910*G),910);
 const expected=910/2*((50/60000/(Math.PI*.03**2/4))**2-(50/60000/(Math.PI*.05**2/4))**2);
 near(r.points[0].pressure-r.points[1].pressure,expected/1000);
 near(r.deltaHead,expected/(910*G));
 assert.ok(expected>550&&expected<551);assert.ok(r.deltaHead>.0616&&r.deltaHead<.0617);
});

test('draining conserves volume and scales inversely with tank area',()=>{
 const seconds=.001,area=1,initial=solve(scene).flow;
 const drop=scene.level-drainedLevel(scene,area,seconds);
 assert.ok(Math.abs(area*drop/seconds-initial)/initial<1e-5);
 near(drainedLevel(scene,2,10),drainedLevel(scene,1,5));
 let smallSteps={...scene};for(let i=0;i<100;i++)smallSteps.level=drainedLevel(smallSteps,1,.1);
 near(smallSteps.level,drainedLevel(scene,1,10));
});
test('draining stops at inlet, bottom or pressure equilibrium and never raises level',()=>{
 const low=drainedLevel(scene,1,1e9);near(low,scene.stations[0].z);near(solve({...scene,level:low}).flow,0);
 const pressurized={...scene,closed:true,pressure:10,stations:[scene.stations[0],{x:6,z:5,diameter:.04}]};
 const equilibrium=5-10000/(1000*G);near(drainedLevel(pressurized,1,1e9),equilibrium);
 near(drainedLevel({...scene,valve:false},1,100),scene.level);
 near(drainedLevel({...scene,level:.5},1,100),.5);
 for(const area of [0,-1,Infinity,NaN])near(drainedLevel(scene,area,100),scene.level);
});

test('tank liquid density changes pressures consistently in static, dynamic and potential terms',()=>{
 const water=solve(scene,1000),oil=solve(scene,910);
 near(water.flow,oil.flow);
 water.points.forEach((p,i)=>{near(oil.points[i].speed,p.speed);near(oil.points[i].pressure,p.pressure*.91);});
 near(drainedLevel(scene,1,10,910),drainedLevel(scene,1,10,1000));
 const pressure={...scene,closed:true,pressure:30};
 assert.ok(solve(pressure,910).flow>solve(pressure,1000).flow);
 assert.ok(drainedLevel(pressure,1,10,910)<drainedLevel(pressure,1,10,1000));
 const rest=solve({...pressure,valve:false},910);
 near(rest.points[0].pressure,30+910*G*(scene.level-scene.stations[0].z)/1000);
 const equilibrium={...pressure,stations:[scene.stations[0],{x:6,z:5,diameter:.04}],pressure:10};
 near(drainedLevel(equilibrium,1,1e9,910),5-10000/(910*G));
});

test('partial outlet opening restricts area and flow; pipe and jet speeds differ',()=>{
 const full=solve(scene),quarter=solve({...scene,outletOpening:.25});
 near(quarter.flow,full.flow/4);near(quarter.exitSpeed,full.exitSpeed);near(quarter.exitDiameter,scene.stations.at(-1).diameter/2);
 near(quarter.flow,Math.PI*quarter.exitDiameter**2/4*quarter.exitSpeed);
 quarter.points.forEach((p,i)=>{near(p.speed,full.points[i].speed/4);near(p.pressureHead+p.kinetic+p.z,quarter.head);});
 assert.ok(quarter.points.at(-1).pressure>0);
 const exit=scene.stations.at(-1);near(.5*1000*quarter.exitSpeed**2/1000+1000*G*exit.z/1000,quarter.head*G);
 near(drainedLevel({...scene,outletOpening:.25},1,20),drainedLevel(scene,1,5));
 const shut=solve({...scene,outletOpening:0});near(shut.flow,0);near(shut.exitSpeed,0);near(drainedLevel({...scene,outletOpening:0},1,100),scene.level);
});

test('fish-tank siphon drains a small tank through a 4 mm tube',()=>{
 const aquarium={bottom:0,level:.25,pressure:0,closed:false,valve:true,stations:[{x:1.5,z:.02,diameter:.004},{x:2.05,z:.3,diameter:.004},{x:3.1,z:-.1,diameter:.004}]};
 const r=solve(aquarium);assert.ok(r.flow>0);assert.ok(r.points[1].pressure<0);
 const later=drainedLevel(aquarium,.12,60);assert.ok(later<aquarium.level&&later>.02);
 near(drainedLevel(aquarium,.12,1e9),.02);
});
