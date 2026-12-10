import { quantityControl } from './quantityControl.js';
import type { Unit } from './units.js';
import { fitHeights, tankCanvasHeight, heightTicks, heightToY, yToHeight, pixelsPerMetre, type HeightView } from './viewport.js';
import { bernoulliLaw } from './equations.js';
import type { ModuleRenderContext } from '../../config/modules.js';
import { G, RHO, jetAtTime, solve, drainedLevel, type FluidScene } from './model.js';
import './styles.css';
import { renderVenturiLab } from './venturi.js';

export function renderBernoulliModule({ t, language }: ModuleRenderContext): HTMLElement {
 const sv = language === 'sv';
 const text = (en: string, se: string) => sv ? se : en;
 const root = document.createElement('main'); root.className = 'page-shell bernoulli';
 const page = document.createElement('section'); page.className = 'module-page module-page-wide'; root.append(page);
 const el = (tag: string, content = '', cls = '') => { const n = document.createElement(tag); n.textContent = content; n.className = cls; return n; };
 const header = el('header'); const back = el('a', t('common.menuButton')) as HTMLAnchorElement; back.href = '#/'; back.className = 'module-menu-button';
 header.append(el('p', text('FLUID LAB · BERNOULLI’S LAW','VÄTSKELABB · BERNOULLIS LAG'), 'eyebrow'), el('h1',text('Follow the flow','Följ flödet'),'module-title'), el('p',text('Build a pipe path. Trade pressure, speed and height.','Bygg en rörledning. Växla mellan tryck, hastighet och höjd.')), back); page.append(header);
 const presets = el('div','','bf-presets'); page.append(presets);
 const viewTools=el('div','','bf-view-tools');viewTools.setAttribute('role','toolbar');viewTools.setAttribute('aria-label',text('Simulation view','Simulationsvy'));
 const pressureReference=el('strong','','bf-pressure-reference');pressureReference.setAttribute('role','status');viewTools.append(pressureReference);
 const layout=el('div','','bf-layout'), controls=el('aside','','bf-controls'), center=el('div','','bf-main-column'); layout.append(controls,center); page.append(layout);
 const simulation=el('div','','bf-simulation');simulation.append(viewTools);center.append(simulation);
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg'); svg.setAttribute('viewBox','0 0 900 610'); svg.setAttribute('class','bf-board'); svg.setAttribute('aria-label',text('Fluid system. Select a pipe point to edit it.','Vätskesystem. Välj en rörpunkt för att redigera den.')); simulation.append(svg);
 const status=el('p','','bf-status'); status.setAttribute('role','status'); center.append(status);
 const warning=el('p','','bf-warning'); warning.setAttribute('role','status'); warning.hidden=true; center.append(warning);
 const editor=el('div','','bf-editor'); controls.append(editor);
 const results=el('section','','bf-results'); center.append(results);
 const note=el('p',text('Model: incompressible ideal liquid flow with adjustable density, no friction. The level is fixed unless level lowering is enabled. Gas pressure is imposed and held constant, including while draining. Surface speed is neglected; the tank area should be large compared with the pipe area. The pipe is assumed filled and primed; cavitation is not modelled. Height and diameter are physical; horizontal spacing is schematic. The outlet is an ideal adjustable opening: percent sets the open area, with no added friction loss. Gauges and numbered points are upstream; the jet discharges to atmosphere. Animation runs at 0.35× real time; spray follows a horizontal ballistic jet, with width set by continuity and animated speed following the calculated jet velocity.','Modell: inkompressibelt idealflöde med justerbar densitet, utan friktion. Nivån är fast om nivåsänkning inte är aktiverad. Gastrycket är pålagt och hålls konstant, även vid tömning. Ythastigheten försummas; kärlets area bör vara stor jämfört med rörets area. Röret antas vara fyllt; kavitation modelleras inte. Höjd och diameter är fysikaliska; horisontella avstånd är schematiska. Utloppet är en ideal justerbar öppning: procent anger öppen area, utan extra friktionsförlust. Mätare och numrerade punkter är uppströms; strålen mynnar i atmosfären. Animationen går i 0,35× verklig tid; strålen följer en horisontell kastbana, med bredd enligt kontinuitetsekvationen och animerad fart enligt strålens beräknade hastighet.'),'bf-note'); const modelDetails=el('details','','bf-model-details');modelDetails.append(el('summary',text('Model and assumptions','Modell och antaganden')),note);center.append(modelDetails);
 let canvasHeight=610;
 let view:HeightView={min:-3,max:6}; let pipeScale=180;
 let density=RHO;
 let tankArea=1,lowering=false,drainFrame=0,lastDrainTime=0,lastDrainDraw=0,dragging=false;
 let fixedRim:number|null=null,fixedLidTop:number|null=null;
 let scene: FluidScene; let siphon=false; let selected=1; let absolute=false; let gauges=true; let flowMeter=true;
 const preset=(kind:number) => {
  presets.querySelectorAll<HTMLButtonElement>('button[data-model]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.model)===kind)));
  lowering=false;cancelAnimationFrame(drainFrame);fixedRim=null;fixedLidTop=null;tankArea=1;density=RHO;
  if(kind===1){root.replaceChildren(renderVenturiLab({t,language},preset));return;}
  root.replaceChildren(page);
  view={min:-3,max:6};pipeScale=180;
  siphon=kind===3;
  scene=kind===3
   ? {bottom:1,level:3,pressure:0,closed:false,valve:true,stations:[{x:1.5,z:2,diameter:.05},{x:2.05,z:5,diameter:.05},{x:3.1,z:-1,diameter:.05}]}
   : {bottom:0,level:kind===2?3:4,pressure:30,closed:kind===2,valve:true,stations:[{x:2.5,z:1,diameter:kind===2?.06:.08},{x:4.25,z:kind===2?2:1,diameter:kind===2?.06:.08},{x:6,z:kind===2?4:1,diameter:.04}]};
  selected=1; render();
 };
 const button=(label:string,action:()=>void,parent:HTMLElement) => { const b=el('button',label) as HTMLButtonElement; b.type='button'; b.onclick=action; parent.append(b); return b; };
 [[text('Open tank','Öppen tank'),0],[text('Pressurized vessel','Tryckkärl'),2],[text('Siphon','Hävert'),3],['Venturi',1]].forEach(([label,kind])=>{const b=button(String(label),()=>preset(Number(kind)),presets);b.dataset.model=String(kind);});
 button(text('Rescale','Omskala'),()=>{
  const rim=siphon?siphonRim():vesselRim();
  view=fitHeights([scene.bottom,scene.level,(scene.closed?lidTop(rim):rim),...scene.stations.map(p=>p.z)]);
  pipeScale=20/Math.max(...scene.stations.map(p=>p.diameter));render();
 },viewTools);
 button(text('Wider height range','Större höjdområde'),()=>{
  const middle=(view.min+view.max)/2,span=view.max-view.min;
  view={min:middle-span,max:middle+span};render();
 },viewTools);
 const viewCaption=el('span','','bf-note bf-view-caption');viewTools.append(viewCaption);
 function range(parent:HTMLElement,label:string,min:number,max:number,step:number,value:number,change:(v:number)=>void){
  const unit:Unit=label.includes('%')?'%':label.includes('kg/dm³')?'kg/dm³':label.includes('kPa')?'kPa':'mm';
  return quantityControl(parent,label,unit,min,max,step,value,change,draw,sv,unit==='kg/dm³').input;
 }
 function check(parent:HTMLElement,label:string,value:boolean,change:(v:boolean)=>void){const l=el('label','','bf-check'); const input=document.createElement('input'); input.type='checkbox';input.checked=value; input.onchange=()=>{change(input.checked);render();};l.append(input,document.createTextNode(label));parent.append(l);}
 function toggle(parent:HTMLElement,label:string,value:boolean,change:(v:boolean)=>void,onLabel=text('On','På'),offLabel=text('Off','Av')){
  const row=el('label','','bf-toggle');const input=document.createElement('input');input.type='checkbox';input.setAttribute('role','switch');input.setAttribute('aria-label',label);input.checked=value;
  const stateLabel=el('span',value?onLabel:offLabel,'bf-toggle-state');
  input.onchange=()=>{change(input.checked);stateLabel.textContent=input.checked?onLabel:offLabel;draw();};
  row.append(el('span',label),input,stateLabel);parent.append(row);
 }
 function render(){
  viewCaption.textContent=`${text('Height range','Höjdområde')}: ${view.min.toFixed(1)}–${view.max.toFixed(1)} m`;
  editor.replaceChildren(); editor.append(el('h2',text('Vessel','Behållare')));
  editor.append(el('p',siphon?text('Open vessel · primed siphon over the rim','Öppen behållare · fylld hävert över kanten'):scene.closed?text('Pressurized vessel · sealed vessel','Tryckkärl · sluten behållare'):text('Open tank','Öppen tank'),'bf-note'));
  editor.append(el('p',text('Drag the liquid surface and vessel bottom on the diagram. Arrow keys move a focused handle by 0.1 m.','Dra vätskeytan och behållarens botten i diagrammet. Piltangenter flyttar ett fokuserat handtag 0,1 m.'),'bf-note'));
  const areaLabel=el('label','','bf-field');areaLabel.append(el('span',text('Tank bottom area / m²','Kärlets bottenarea / m²')));
  const areaInput=document.createElement('input');areaInput.type='number';areaInput.min='0';areaInput.step='any';areaInput.value=String(tankArea);areaInput.required=true;
  areaInput.oninput=()=>{areaInput.setCustomValidity('');if(areaInput.value===''||!Number.isFinite(areaInput.valueAsNumber)||areaInput.valueAsNumber<=0){areaInput.setCustomValidity(text('Enter a positive area.','Ange en positiv area.'));return;}tankArea=areaInput.valueAsNumber;};
  areaInput.onchange=()=>areaInput.reportValidity();areaLabel.append(areaInput);editor.append(areaLabel);
  toggle(editor,text('Lower liquid level','Sänk vätskenivån'),lowering,value=>{
   if(value){freezeVessel();lowering=true;lastDrainTime=performance.now();lastDrainDraw=0;drainFrame=requestAnimationFrame(drainTick);}
   else{lowering=false;cancelAnimationFrame(drainFrame);}
  });
  range(editor,text('Outlet opening / %','Utloppsöppning / %'),0,100,1,(scene.outletOpening??1)*100,value=>{scene.outletOpening=value/100;scene.valve=value>0;});
  editor.append(el('p',text('Opening sets the available outlet area. Pipe speed and exit-jet speed are shown separately.','Öppningen anger tillgänglig utloppsarea. Fart i röret och utloppsstrålens fart visas separat.'),'bf-note'));
  editor.append(el('p',text('Level lowering uses real time. Tank walls stay fixed while draining; imposed gas pressure stays constant.','Nivåsänkningen sker i verklig tid. Kärlets väggar ligger stilla under tömning; pålagt gastryck hålls konstant.'),'bf-note'));
  range(editor,text('Liquid density / kg/dm³','Vätskans densitet / kg/dm³'),.5,2,.01,density/1000,v=>density=v*1000);
  if(scene.closed)range(editor,text('Gas gauge pressure / kPa','Gasens övertryck / kPa'),0,500,.001,scene.pressure,v=>scene.pressure=v);
  if(siphon){
   editor.append(el('h2',text('Siphon tube','Hävertrör')));
   range(editor,text('Constant diameter / mm','Konstant diameter / mm'),5,120,.5,scene.stations[0].diameter*1000,v=>scene.stations.forEach(p=>p.diameter=v/1000));
   const velocity=el('p','','bf-section-velocity');velocity.dataset.sectionVelocity='0';editor.append(velocity);
  }else{
  editor.append(el('h2',text('Pipe sections','Rörsektioner')));
  scene.stations.forEach((p,i)=>{
   const section=i===0?text('Vessel–1','Behållare–1'):`${i}–${i+1}`;
   range(editor,`${section} · ${text('Diameter / mm','Diameter / mm')}`,5,120,.5,p.diameter*1000,v=>p.diameter=v/1000);
   const velocity=el('p','','bf-section-velocity');velocity.dataset.sectionVelocity=String(i);editor.append(velocity);
  });
  button(text('+ Add pipe section','+ Lägg till rörsektion'),()=>{if(scene.stations.length>=4)return;const last=scene.stations.at(-1)!;scene.stations.splice(scene.stations.length-1,0,{x:0,z:last.z,diameter:.08});space();selected=scene.stations.length-2;render();},editor).disabled=scene.stations.length>=4;
  editor.append(el('p',`${scene.stations.length}/4 ${text('pipe sections (including vessel–1)','rörsektioner (inklusive behållare–1)')}`,'bf-note'));
  if(!siphon&&selected>0&&selected<scene.stations.length-1) button(`${text('Remove section','Ta bort sektion')} ${selected}–${selected+1}`,()=>{scene.stations.splice(selected,1);selected=0;space();render();},editor);
  }
  editor.append(el('h2',text('Instruments','Instrument')));
  check(editor,text('Pressure gauges','Tryckmätare'),gauges,v=>gauges=v);check(editor,text('Flow meter','Flödesmätare'),flowMeter,v=>flowMeter=v);check(editor,text('Absolute pressure','Absoluttryck'),absolute,v=>absolute=v);
  editor.append(el('p',siphon?text('Drag the inlet, top bend or outlet. The rim follows the top bend; one diameter applies to the whole tube.','Dra inloppet, övre böjen eller utloppet. Kanten följer övre böjen; samma diameter gäller hela röret.'):text('Drag pipe points vertically. Set each section’s diameter above. Blue outlines mark the selected point.','Dra rörpunkterna i höjdled. Ställ in varje rörsektions diameter ovan. Blå kant markerar vald punkt.'),'bf-note'));draw();
 }
 function space(){scene.stations.forEach((s,i)=>s.x=2.5+3.5*i/(scene.stations.length-1));}
 const X=(x:number)=>70+x*95, Y=(z:number)=>heightToY(z,view,canvasHeight);
 const clampHeight=(z:number)=>Math.max(view.min,Math.min(view.max,Math.round(z*100)/100));
 // All animation uses the same slowed clock and current spatial scale.
 const animationScale=0.35;
 function verticalDrag(node:Element, change:(z:number)=>void){
  node.addEventListener('pointerdown',(event:PointerEvent)=>{
   if(event.button!==0)return;
   event.preventDefault();dragging=true;fixedRim=null;fixedLidTop=null;svg.setPointerCapture(event.pointerId);
   const move=(e:PointerEvent)=>{const matrix=svg.getScreenCTM();if(!matrix)return;const pt=new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix.inverse());change(clampHeight(yToHeight(pt.y,view,canvasHeight)));draw();};
   const up=(e:PointerEvent)=>{dragging=false;if(lowering)freezeVessel();svg.removeEventListener('pointermove',move);svg.removeEventListener('pointerup',up);svg.removeEventListener('pointercancel',up);if(svg.hasPointerCapture(e.pointerId))svg.releasePointerCapture(e.pointerId);render();};
   svg.addEventListener('pointermove',move);svg.addEventListener('pointerup',up);svg.addEventListener('pointercancel',up);
  });
 }

 function lidTop(rim:number){return fixedLidTop??rim+(rim-scene.level)*.5;}
 function freezeVessel(){const rim=siphon?siphonRim():vesselRim();fixedLidTop=lidTop(rim);fixedRim=rim;}
 function vesselRim(){if(fixedRim!==null)return fixedRim;return scene.closed?scene.bottom+2*(scene.level-scene.bottom):scene.level+Math.max(.05,(scene.level-scene.bottom)*.25);}
 function siphonRim(){if(fixedRim!==null)return fixedRim;return Math.min(vesselRim(),scene.stations[1].z-.7);}
 function movePoint(i:number,z:number){
  selected=i;
  if(!siphon){scene.stations[i].z=z;return;}
  const [inlet,crest,outlet]=scene.stations;
  if(i===1){
   crest.z=Math.max(inlet.z+1.1,outlet.z+.6,z);
   scene.level=Math.min(scene.level,crest.z-.9);
   scene.bottom=Math.min(scene.bottom,scene.level-.2);
  }else scene.stations[i].z=Math.min(z,crest.z-(i===0?1.1:.6));
 }
 function drainTick(now:number){
  if(!lowering||!root.isConnected||!page.isConnected){lowering=false;return;}
  const seconds=Math.min(.25,Math.max(0,(now-lastDrainTime)/1000));lastDrainTime=now;
  if(!dragging&&!document.hidden)scene.level=drainedLevel(scene,tankArea,seconds,density);
  if(!dragging&&now-lastDrainDraw>=100){lastDrainDraw=now;draw();}
  drainFrame=requestAnimationFrame(drainTick);
 }
 function draw(){
  svg.setAttribute('viewBox',`0 0 900 ${canvasHeight}`);
  svg.replaceChildren(); const pressureOffset=absolute?101.325:0;
  pressureReference.textContent=absolute?text('ABSOLUTE PRESSURE · atmosphere = 101.325 kPa','ABSOLUTTRYCK · atmosfär = 101,325 kPa'):text('GAUGE PRESSURE · atmosphere = 0 kPa','ÖVERTRYCK · atmosfär = 0 kPa');
  const r=solve(scene,density); const valid=!r.dry && (scene.valve ? r.head>scene.stations.at(-1)!.z : true);
  editor.querySelectorAll<HTMLElement>('[data-section-velocity]').forEach(label=>{const speed=r.points[Number(label.dataset.sectionVelocity)].speed;label.textContent=`v = ${valid?speed.toFixed(2):'—'} m/s`;});
  const shape=(tag:string,attrs:Record<string,string|number>,label?:string)=>{const n=document.createElementNS(svg.namespaceURI,tag);Object.entries(attrs).forEach(([k,v])=>n.setAttribute(k,String(v)));if(label)n.textContent=label;svg.append(n);return n;};
  for(const z of heightTicks(view)){shape('line',{x1:55,y1:Y(z),x2:850,y2:Y(z),stroke:z===0?'#99afb9':'#dce6e9','stroke-dasharray':z===0?'none':'3 6'});shape('text',{x:18,y:Y(z)+5,fill:'#677b84','font-size':14},`${z} m`);}
  shape('rect',{x:85,y:Y(scene.level),width:180,height:Y(scene.bottom)-Y(scene.level),fill:'#c2e9f4'});
  const rim=siphon?siphonRim():vesselRim();
  shape('path',{d:`M85 ${Y(rim)} V${Y(scene.bottom)} H265 V${Y(rim)}`,fill:'none',stroke:'#345461','stroke-width':5});
  if(scene.closed)shape('path',{d:`M85 ${Y(rim)} Q175 ${Y(lidTop(rim))} 265 ${Y(rim)}`,fill:'#edf2f2',stroke:'#345461','stroke-width':5});
  shape('line',{x1:85,y1:Y(scene.level),x2:265,y2:Y(scene.level),stroke:'#269bc3','stroke-width':3});
  const vesselHandle=(kind:'level'|'bottom',label:string,color:string)=>{
   const z=scene[kind];
   const h=shape('g',{class:'bf-vessel-handle',tabindex:0,role:'slider','aria-label':label,'aria-valuemin':kind==='level'?scene.bottom+.2:view.min,'aria-valuemax':kind==='bottom'?scene.level-.2:(siphon?scene.stations[1].z-.9:view.max),'aria-valuenow':z});
   const line=shape('line',{x1:86,y1:Y(z),x2:264,y2:Y(z),stroke:color,'stroke-width':18,'stroke-opacity':0});h.append(line);
   const grip=shape('rect',{x:137,y:Y(z)-7,width:76,height:14,rx:7,fill:'white',stroke:color,'stroke-width':2});h.append(grip);
   const caption=shape('text',{x:175,y:Y(z)+4,'text-anchor':'middle',fill:color,'font-size':11,'pointer-events':'none'},`${label} ${z.toFixed(1)} m`);h.append(caption);
   const change=(value:number)=>{scene[kind]=kind==='level'?Math.max(scene.bottom+.2,Math.min(siphon?scene.stations[1].z-.9:view.max,clampHeight(value))):Math.min(scene.level-.2,clampHeight(value));};
   verticalDrag(h,change);
   h.addEventListener('keydown',(e:KeyboardEvent)=>{if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();change(scene[kind]+(e.key==='ArrowUp'?.1:-.1));draw();const replacement=svg.querySelectorAll('.bf-vessel-handle')[kind==='level'?0:1] as SVGElement;replacement?.focus();}});
  };
  vesselHandle('level',text('Surface','Yta'),'#1986ad');vesselHandle('bottom',text('Bottom','Botten'),'#345461');
  shape('text',{x:100,y:28,fill:'#345461','font-size':15},scene.closed?`${(scene.pressure+pressureOffset).toFixed(2)} kPa ${absolute?text('absolute','absolut'):text('gauge','övertryck')}`:`${text('Open tank','Öppen tank')} · ${absolute?text('Absolute pressure','Absoluttryck'):text('Gauge pressure','Övertryck')}: ${pressureOffset} kPa`);
  const pts=scene.stations;
  const start={x:siphon?pts[0].x:2.05,z:siphon?pts[0].z-.3:pts[0].z,diameter:pts[0].diameter};
  if(siphon){
   const [inlet,crest,outlet]=pts;
   const left=X(inlet.x),right=317,top=Y(crest.z),end=Y(outlet.z);
   const radius=Math.min((right-left)/2,(Y(inlet.z)-top)*.7,(end-top)*.7);
   const elbow=Math.min(24,(end-top-radius)/2);
   // One continuous inverted U, ending in a horizontal 90-degree outlet elbow.
   const path=`M${left} ${Y(inlet.z)} V${top+radius} Q${left} ${top} ${(left+right)/2} ${top} Q${right} ${top} ${right} ${top+radius} V${end-elbow} Q${right} ${end} ${right+elbow} ${end} H${X(outlet.x)}`;
   const width=inlet.diameter*pipeScale;
   shape('path',{d:path,fill:'none',stroke:'#45616d','stroke-width':width+6,'stroke-linecap':'butt','stroke-linejoin':'round'});
   shape('path',{d:path,fill:'none',stroke:'#b9e8f4','stroke-width':width,'stroke-linecap':'butt','stroke-linejoin':'round'});
   if(r.flow>0){const trace=shape('path',{d:path,class:'bf-flow',fill:'none',stroke:'#1681ac','stroke-width':4,'stroke-linecap':'round','stroke-dasharray':'1 24','pointer-events':'none'});trace.setAttribute('style',`animation-duration:${25/(pixelsPerMetre(view,canvasHeight)*animationScale*r.points[0].speed)}s;animation-delay:${-performance.now()/1000}s`);}
   [[left-58,(Y(inlet.z)+top+radius)/2],[right+58,(top+radius+end-elbow)/2],[(right+elbow+X(outlet.x))/2,end+28]].forEach(([x,y])=>shape('text',{x,y,'text-anchor':'middle',fill:'#1979a4','font-size':13,'pointer-events':'none',stroke:'#fbfdfc','stroke-width':4,'paint-order':'stroke'},`v = ${valid?r.points[0].speed.toFixed(2):'—'} m/s`));
  }else{
  [start,...pts].slice(0,-1).forEach((a,i)=>{const b=pts[i];const width=pts[i].diameter*pipeScale;shape('line',{x1:X(a.x),y1:Y(a.z),x2:X(b.x),y2:Y(b.z),stroke:'#45616d','stroke-width':width+6,'stroke-linecap':'round'});shape('line',{x1:X(a.x),y1:Y(a.z),x2:X(b.x),y2:Y(b.z),stroke:'#b9e8f4','stroke-width':width,'stroke-linecap':'round'});if(r.flow>0){const trace=shape('path',{d:`M${X(a.x)} ${Y(a.z)} L${X(b.x)} ${Y(b.z)}`,class:'bf-flow',fill:'none',stroke:'#1681ac','stroke-width':5,'stroke-linecap':'round','stroke-dasharray':'1 24','pointer-events':'none'});trace.setAttribute('style',`animation-duration:${25/(pixelsPerMetre(view,canvasHeight)*animationScale*r.points[i].speed)}s;animation-delay:${-performance.now()/1000}s`);}});
  [start,...pts].slice(0,-1).forEach((a,i)=>{
   const b=pts[i];
   shape('text',{x:(X(a.x)+X(b.x))/2,y:(Y(a.z)+Y(b.z))/2+28,'text-anchor':'middle',fill:'#1979a4','font-size':13,'pointer-events':'none',stroke:'#fbfdfc','stroke-width':4,'paint-order':'stroke'},`v = ${valid?r.points[i].speed.toFixed(2):'—'} m/s`);
  });
  }
  const last=pts.at(-1)!;
  let exitLabelX=Math.min(820,X(last.x)+85),exitLabelY=Y(last.z)+28;
  if(r.flow>0){
   const speed=r.exitSpeed;
   // Horizontal outlet: x = vt, downward displacement = gt²/2.
   const flight=Math.min((885-X(last.x))/(pixelsPerMetre(view,canvasHeight)*speed),Math.sqrt(2*(canvasHeight-35-Y(last.z))/(pixelsPerMetre(view,canvasHeight)*G)));
   const samples=Array.from({length:41},(_,i)=>{
    const time=flight*i/40;const jet=jetAtTime(speed,r.exitDiameter,time);
    const nx=-G*time/jet.speed, ny=speed/jet.speed;
    return {x:X(last.x)+pixelsPerMetre(view,canvasHeight)*jet.x,y:Y(last.z)+pixelsPerMetre(view,canvasHeight)*jet.fall,nx,ny,width:jet.diameter*pipeScale};
   });
   exitLabelX=samples[15].x;exitLabelY=samples[15].y+28;
   // Use the same diameter magnification as the pipe. Continuity narrows the jet
   // as gravity accelerates it: A(t) v(t) = Q.
   const edge=(side:number)=>samples.map(p=>`${p.x+side*p.nx*p.width/2},${p.y+side*p.ny*p.width/2}`);
   shape('polygon',{points:[...edge(1),...edge(-1).reverse()].join(' '),fill:'#8ed4e8','fill-opacity':.8,'pointer-events':'none'});
   const count=Math.max(8,Math.min(64,Math.ceil(r.flow*1000*7)));
   const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
   for(let i=0;i<count;i++){
    const lane=((i*0.61803398875)%1-.5)*.65;
    const coords=samples.map(p=>({x:p.x+p.nx*p.width*lane,y:p.y+p.ny*p.width*lane}));
    const droplet=shape('circle',{r:Math.max(.7,r.exitDiameter*pipeScale*.12),fill:i%2?'#218ab6':'#e0f8ff','pointer-events':'none'});
    const initial=coords[Math.floor(i*40/count)];droplet.setAttribute('cx',String(initial.x));droplet.setAttribute('cy',String(initial.y));
    if(!reduced){
     for(const axis of ['x','y'] as const){
      const motion=document.createElementNS(svg.namespaceURI,'animate');
      motion.setAttribute('attributeName',axis==='x'?'cx':'cy');
      motion.setAttribute('values',coords.map(p=>p[axis]).join(';'));
      motion.setAttribute('dur',`${flight/animationScale}s`);
      motion.setAttribute('begin',`${-(performance.now()/1000)%(flight/animationScale)-i*flight/(count*animationScale)}s`);
      motion.setAttribute('repeatCount','indefinite');motion.setAttribute('calcMode','linear');droplet.append(motion);
     }
    }
   }
  }
  r.points.forEach((p,i)=>{
   const n=shape('circle',{cx:X(p.x),cy:Y(p.z),r:13,fill:i===selected?'#1979a4':'white',stroke:'#1979a4','stroke-width':3,tabindex:0,role:'button','aria-label':`${text('Select pipe point','Välj rörpunkt')} ${i+1}`});
   shape('text',{x:X(p.x),y:Y(p.z)+5,'text-anchor':'middle',fill:i===selected?'white':'#1979a4','font-size':13,'pointer-events':'none'},String(i+1));
   n.addEventListener('keydown',(event:KeyboardEvent)=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();selected=i;render();}});
   verticalDrag(n,z=>movePoint(i,z));
   if(gauges&&valid)shape('text',{x:X(p.x),y:Y(p.z)-33,'text-anchor':'middle',fill:'#345461','font-size':14},`${(p.pressure+pressureOffset).toFixed(1)} kPa`);
  });
  shape('text',{x:exitLabelX,y:exitLabelY,'text-anchor':'middle',fill:'#1979a4','font-size':13,'pointer-events':'none',stroke:'#fbfdfc','stroke-width':4,'paint-order':'stroke'},`v = ${valid?r.exitSpeed.toFixed(2):'—'} m/s`);
  if(flowMeter)shape('text',{x:490,y:canvasHeight-18,fill:'#1979a4','font-size':19},`Q = ${valid?(r.flow*1000).toFixed(3):'—'} l/s`);
  status.textContent=r.dry?text('The inlet must be between the vessel bottom and liquid surface. Move point 1 or a vessel handle.','Inloppet måste ligga mellan botten och vätskeytan. Flytta punkt 1 eller behållarens handtag.'):!scene.valve?text('Valve closed: hydrostatic pressure, zero flow.','Stängd ventil: hydrostatiskt tryck, inget flöde.'):r.blocked?text('Insufficient driving pressure to reach the outlet. Lower it or increase pressure / liquid level.','Otillräckligt drivande tryck för att nå utloppet. Sänk det eller öka trycket / vätskenivån.'):!scene.closed&&scene.stations.some(p=>p.z>scene.level)?text('Primed siphon: pressure at the crest is below atmospheric pressure. The drop from the liquid surface to the outlet drives the flow.','Fylld hävert: trycket vid krönet är lägre än atmosfärstrycket. Höjdskillnaden från vätskeytan till utloppet driver flödet.'):text('Steady ideal flow · select a point to explore its energy.','Stationärt idealflöde · välj en punkt för att undersöka dess energi.');
  warning.hidden=!r.cavitation;
  warning.textContent=r.cavitation?text('Cavitation warning: calculated pressure falls below the water-at-20 °C vapour-pressure reference (2.34 kPa absolute). Vapour bubbles may form, so the results may not be reliable. Ideal flow and animation are still shown.','Varning för kavitation: beräknat tryck understiger ångtrycksreferensen för vatten vid 20 °C (2,34 kPa absolut). Ångbubblor kan bildas, så resultaten kan vara otillförlitliga. Idealflöde och animation visas fortfarande.'):'';
  const comparisonOpen=results.querySelector<HTMLDetailsElement>('.bf-energy-details')?.open??false;
  const resultRow=el('div','','bf-result-row');
  results.replaceChildren(resultRow);
  const table=document.createElement('table');const thead=table.createTHead();const row=thead.insertRow();[text('Point','Punkt'),text('Height / m','Höjd / m'),absolute?text('Static (abs.) / kPa','Statiskt (abs.) / kPa'):text('Static (gauge) / kPa','Statiskt (övertryck) / kPa'),text('Dynamic / kPa','Dynamiskt / kPa'),text('Potential / kPa','Potentiellt / kPa'),absolute?text('Sum (abs.) / kPa','Summa (abs.) / kPa'):text('Sum (gauge) / kPa','Summa (övertryck) / kPa'),text('Speed / m/s','Fart / m/s')].forEach(s=>{const th=document.createElement('th');th.textContent=s;row.append(th);});
  const body=table.createTBody();r.points.forEach((p,i)=>{const tr=body.insertRow();if(i===selected)tr.className='bf-selected';[String(i+1),p.z.toFixed(2),valid?(p.pressure+pressureOffset).toFixed(2):'—',valid?(p.kinetic*density*G/1000).toFixed(2):'—',(p.z*density*G/1000).toFixed(2),valid?(r.head*density*G/1000+pressureOffset).toFixed(2):'—',valid?p.speed.toFixed(2):'—'].forEach(s=>tr.insertCell().textContent=s);});
  const jetRow=body.insertRow();jetRow.className='bf-jet-row';
  const exitPoint=scene.stations.at(-1)!;
  [text('Jet (after valve)','Stråle (efter ventil)'),exitPoint.z.toFixed(2),valid&&r.opening>0?pressureOffset.toFixed(2):'—',valid&&r.opening>0?(.5*density*r.exitSpeed**2/1000).toFixed(2):'—',(exitPoint.z*density*G/1000).toFixed(2),valid&&r.opening>0?(r.head*density*G/1000+pressureOffset).toFixed(2):'—',valid?r.exitSpeed.toFixed(2):'—'].forEach(value=>jetRow.insertCell().textContent=value);
  const tableWrap=el('div','','bf-result-table');tableWrap.append(table);resultRow.append(tableWrap,bernoulliLaw(sv));
  if(!valid)return;
  const p=r.points[selected];const bars=el('div','','bf-bars');[[text('Static','Statiskt'),p.pressure+pressureOffset,'#b77935'],[text('Dynamic','Dynamiskt'),p.kinetic*density*G/1000,'#268eb8'],[text('Potential','Potentiellt'),p.z*density*G/1000,'#75894e']].forEach(([label,value,color])=>{const row=el('div','','bf-bar-row');row.append(el('span',`${label} ${Number(value).toFixed(2)} kPa`));const bar=el('div','','bf-bar');bar.style.width=`${Math.min(100,Math.abs(Number(value))/Math.max(Math.abs(p.pressure+pressureOffset),p.kinetic*density*G/1000,Math.abs(p.z*density*G/1000),1)*100)}%`;bar.style.background=String(color);row.append(bar);bars.append(row);});const energyDetails=el('details','','bf-energy-details') as HTMLDetailsElement;energyDetails.open=comparisonOpen;energyDetails.append(el('summary',text('Compare pressure contributions','Jämför tryckbidragen')),el('p',text('Static pressure p · dynamic pressure ½ρv² · potential pressure ρgz (kPa). The pressure reference follows the absolute-pressure setting; potential pressure is zero at z = 0. Bar lengths show magnitudes.','Statiskt tryck p · dynamiskt tryck ½ρv² · potentiellt tryck ρgz (kPa). Tryckreferensen följer inställningen för absoluttryck; potentiellt tryck är noll vid z = 0. Stapellängder visar belopp.')),bars);results.append(energyDetails);
 }
 const resizeAbort=new AbortController();
 const fitCanvas=()=>{
  if(!root.isConnected||!page.isConnected||dragging)return;
  const bounds=simulation.getBoundingClientRect();
  const next=tankCanvasHeight(bounds.width,window.innerHeight,bounds.top,results.getBoundingClientRect().height);
  if(Math.abs(next-canvasHeight)>.5){canvasHeight=next;draw();}
 };
 const resizeObserver=new ResizeObserver(fitCanvas);resizeObserver.observe(simulation);resizeObserver.observe(results);
 window.addEventListener('resize',fitCanvas,{signal:resizeAbort.signal});
 requestAnimationFrame(()=>{
  if(!root.parentElement)return;
  const removalObserver=new MutationObserver(()=>{if(!root.isConnected){resizeObserver.disconnect();resizeAbort.abort();removalObserver.disconnect();}});
  removalObserver.observe(root.parentElement,{childList:true});fitCanvas();
 });
 preset(0); return root;
}
