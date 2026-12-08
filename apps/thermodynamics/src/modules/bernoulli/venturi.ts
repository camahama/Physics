import { quantityControl } from './quantityControl.js';
import type { Unit } from './units.js';
import { venturiColumnLayout } from './viewport.js';
import { bernoulliLaw, venturiEquations } from './equations.js';
import type { ModuleRenderContext } from '../../config/modules.js';
import { G, RHO, solveVenturi } from './model.js';

/** Separate apparatus: a horizontal Venturi with three open piezometer tubes. */
export function renderVenturiLab({t, language}: ModuleRenderContext, onPreset:(kind:number)=>void): HTMLElement {
 const text=(en:string,sv:string)=>language==='sv'?sv:en;
 const el=(tag:string,content='',cls='')=>{const n=document.createElement(tag);n.textContent=content;n.className=cls;return n;};
 const page=el('section','','module-page module-page-wide');
 const header=el('header');const back=el('a',t('common.menuButton'),'module-menu-button') as HTMLAnchorElement;back.href='#/';
 header.append(el('p',text('FLUID LAB · BERNOULLI’S LAW','VÄTSKELABB · BERNOULLIS LAG'),'eyebrow'),el('h1',text('Venturi tube','Venturirör'),'module-title'),el('p',text('The same flow. A narrower passage. A lower pressure.','Samma flöde. En smalare passage. Ett lägre tryck.')),back);page.append(header);
 const presets=el('div','','bf-presets');
 [[text('Open tank','Öppen tank'),0],[text('Pressurized vessel','Tryckkärl'),2],[text('Siphon','Hävert'),3],['Venturi',1]].forEach(([label,kind])=>{const b=el('button',String(label)) as HTMLButtonElement;b.type='button';b.onclick=()=>onPreset(Number(kind));b.setAttribute('aria-pressed',String(kind===1));presets.append(b);});page.append(presets);
 const layout=el('div','','bf-layout'),controls=el('aside','','bf-controls'),center=el('div','','bf-main-column');layout.append(controls,center);page.append(layout);
 controls.append(el('h2',text('Venturi apparatus','Venturiuppställning')));
 let flow=.8,diameter=60,throat=30,inletPressure=1.5,density=RHO,columnScale=340/(1500/(RHO*G)),magnify=false;
 function slider(label:string,min:number,max:number,step:number,value:number,change:(v:number)=>void){
  const unit:Unit=label.includes('kg/dm³')?'kg/dm³':label.includes('kPa')?'kPa':label.includes('mm')?'mm':'l/s';
  return quantityControl(controls,label,unit,min,max,step,value,change,draw,language==='sv',unit==='kg/dm³');
 }
 slider(text('Flow rate / l/s','Volymflöde / l/s'),0,4,.001,flow,v=>flow=v);
 slider(text('Inlet & outlet diameter / mm','Inlopps- och utloppsdiameter / mm'),40,100,1,diameter,v=>{diameter=v;narrow.input.max=String(v);if(throat>v){throat=v;narrow.input.value=String(v);narrow.update();}});
 const narrow=slider(text('Throat diameter / mm','Halsdiameter / mm'),20,diameter,1,throat,v=>throat=v);
 slider(text('Upstream static pressure / kPa','Statiskt tryck uppströms / kPa'),.1,60,.1,inletPressure,v=>inletPressure=v);
 slider(text('Liquid density / kg/dm³','Vätskans densitet / kg/dm³'),.5,2,.01,density/1000,v=>density=v*1000);
 controls.append(el('p',text('The flow is supplied by an external circuit. The vertical tubes are open to atmosphere and measure static pressure.','Flödet drivs av en extern krets. De vertikala rören är öppna mot atmosfären och mäter statiskt tryck.'),'bf-note'));
 const simulation=el('div','','bf-simulation'),viewTools=el('div','','bf-view-tools');viewTools.setAttribute('role','toolbar');viewTools.setAttribute('aria-label',text('Simulation view','Simulationsvy'));simulation.append(viewTools);center.append(simulation);
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 900 600');svg.setAttribute('class','bf-board');svg.setAttribute('role','img');svg.setAttribute('aria-label',text('Horizontal Venturi with three open pressure columns','Horisontellt venturirör med tre öppna tryckrör'));simulation.append(svg);
 const status=el('p','','bf-status');status.setAttribute('role','status');center.append(status);
 const warning=el('p','','bf-warning');warning.setAttribute('role','status');center.append(warning);
 const rescale=el('button',text('Rescale','Omskala')) as HTMLButtonElement;rescale.type='button';rescale.onclick=()=>{columnScale=340/(inletPressure*1000/(density*G));const r=solveVenturi(flow/1000,diameter/1000,throat/1000,inletPressure*1000/(density*G),density);magnify=!r.suction&&r.deltaHead*columnScale<45&&r.deltaHead>1e-10;draw();};viewTools.append(rescale);
 const zoom=el('button',text('Magnify level difference','Förstora nivåskillnaden')) as HTMLButtonElement;zoom.type='button';zoom.onclick=()=>{magnify=!magnify;draw();};viewTools.append(zoom);
 const results=el('section','','bf-results');center.append(results);
 const modelDetails=el('details','','bf-model-details');modelDetails.append(el('summary',text('Model and assumptions','Modell och antaganden')),el('p',text('Ideal incompressible liquid flow, horizontal circular tube, no friction. Density is adjustable; the vapour-pressure warning uses water at 20 °C as a reference. The equal inlet and outlet diameters give complete pressure recovery. Column levels measure static gauge pressure: p = ρgh, with h measured from the tube axis; pipe diameters and vertical distances use the same length scale. The measuring tubes have a 10 mm bore. Flow markers follow local velocity on a common slowed clock. Cavitation is advisory.','Idealt inkompressibelt vätskeflöde, horisontellt cirkulärt rör, ingen friktion. Densiteten är justerbar; ångtrycksvarningen använder vatten vid 20 °C som referens. Lika inlopps- och utloppsdiameter ger fullständig tryckåtervinning. Nivåerna mäter statiskt övertryck: p = ρgh, med h mätt från röraxeln; rördiametrar och vertikala avstånd använder samma längdskala. Stigrörens innerdiameter är 10 mm. Flödesmarkörer följer lokal hastighet med en gemensam långsam klocka. Kavitation ger endast en varning.'),'bf-note'));center.append(modelDetails);
 function draw(){
  const r=solveVenturi(flow/1000,diameter/1000,throat/1000,inletPressure*1000/(density*G),density);svg.replaceChildren();
  const shape=(tag:string,attrs:Record<string,string|number>,content?:string)=>{const n=document.createElementNS(svg.namespaceURI,tag);Object.entries(attrs).forEach(([k,v])=>n.setAttribute(k,String(v)));if(content)n.textContent=content;svg.append(n);return n;};
  const axis=425;
  const columnView=venturiColumnLayout(r.points.map(p=>p.pressureHead),columnScale,magnify,220/(diameter/1000));
  const radius=diameter/1000*columnView.scale/2,neck=throat/1000*columnView.scale/2;
  const riserRadius=.01*columnView.scale/2;
  zoom.textContent=columnView.enlarged?text('Show full columns','Visa hela stigrören'):text('Magnify level difference','Förstora nivåskillnaden');
  zoom.setAttribute('aria-pressed',String(columnView.enlarged));
  const upper=`M40 ${axis-radius} H270 C325 ${axis-radius} 340 ${axis-neck} 395 ${axis-neck} H505 C560 ${axis-neck} 575 ${axis-radius} 630 ${axis-radius} H860`;
  const lower=`L860 ${axis+radius} H630 C575 ${axis+radius} 560 ${axis+neck} 505 ${axis+neck} H395 C340 ${axis+neck} 325 ${axis+radius} 270 ${axis+radius} H40 Z`;
  shape('path',{d:upper+lower,fill:'#a9e5e6'});
  const positions=[170,450,730];
  positions.forEach((x,i)=>{
   const rad=i===1?neck:radius,level=columnView.levels[i];
   if(r.points[i].pressureHead>=0)shape('rect',{x:x-riserRadius,y:level,width:riserRadius*2,height:Math.max(0,axis-rad-level),fill:'#c8f0ee'});
   // Open tube sides interrupt the upper wall; the apparatus remains connected.
   shape('path',{d:`M${x-riserRadius} ${axis-rad} V35 M${x+riserRadius} 35 V${axis-rad}`,stroke:'#345461','stroke-width':1,fill:'none'});
   if(level<=axis-rad)shape('line',{x1:x-riserRadius,y1:level,x2:x+riserRadius,y2:level,stroke:'#218f9f','stroke-width':3});
   if(columnView.enlarged){
    const breakY=(280+axis-Math.max(radius,neck))/2;
    const breakWidth=riserRadius+3;
    const breakPath=`M${x-breakWidth} ${breakY+3} l${breakWidth*2/3} -6 l${breakWidth*2/3} 6 l${breakWidth*2/3} -6`;
    shape('path',{d:breakPath,fill:'none',stroke:'#fbfdfc','stroke-width':9});
    shape('path',{d:breakPath,fill:'none',stroke:'#6f8991','stroke-width':1.5});
   }
   shape('text',{x,y:20,'text-anchor':'middle',fill:'#516168','font-size':14},text('Open','Öppet'));
   shape('text',{x,y:axis+rad+28,'text-anchor':'middle',fill:'#345461','font-size':19},String(i+1));
   shape('text',{x,y:axis+rad+51,'text-anchor':'middle',fill:'#345461','font-size':14},`p = ${r.points[i].pressure.toFixed(1)} kPa`);
   shape('text',{x,y:axis+rad+73,'text-anchor':'middle',fill:'#1979a4','font-size':14},`v = ${r.points[i].speed.toFixed(2)} m/s`);
  });
  // Mask only the pressure-tap openings out of the upper wall.
  const defs=shape('defs',{});const mask=document.createElementNS(svg.namespaceURI,'mask');mask.id='bf-venturi-wall';defs.append(mask);
  const maskRect=document.createElementNS(svg.namespaceURI,'rect');Object.entries({x:'0',y:'0',width:'900',height:'600',fill:'white'}).forEach(([k,v])=>maskRect.setAttribute(k,v));mask.append(maskRect);
  positions.forEach(x=>{const hole=document.createElementNS(svg.namespaceURI,'rect');Object.entries({x:String(x-riserRadius),y:'0',width:String(riserRadius*2),height:String(axis),fill:'black'}).forEach(([k,v])=>hole.setAttribute(k,v));mask.append(hole);});
  shape('path',{d:upper,fill:'none',stroke:'#345461','stroke-width':1,mask:'url(#bf-venturi-wall)'});
  shape('path',{d:lower.replace(/^L/,'M').replace(/ Z$/,''),fill:'none',stroke:'#345461','stroke-width':1});
  shape('line',{x1:55,y1:axis,x2:845,y2:axis,stroke:'#58828a','stroke-opacity':.3,'stroke-dasharray':'5 6'});
  if(!r.suction){
   const [y1,y2]=columnView.levels;
   shape('line',{x1:185,y1:y1,x2:540,y2:y1,stroke:'#63b6bb','stroke-dasharray':'5 5'});
   shape('line',{x1:465,y1:y2,x2:540,y2:y2,stroke:'#63b6bb','stroke-dasharray':'5 5'});
   shape('line',{x1:530,y1:y1,x2:530,y2:y2,stroke:'#345461','stroke-width':2});
   [y1,y2].forEach(y=>shape('line',{x1:524,y1:y,x2:536,y2:y,stroke:'#345461','stroke-width':2}));
   shape('text',{x:546,y:(y1+y2)/2-8,fill:'#345461','font-size':17},`Δp = ${(r.deltaHead*density*G/1000).toFixed(2)} kPa`);
   shape('text',{x:546,y:(y1+y2)/2+16,fill:'#345461','font-size':17},`Δh = ${r.deltaHead.toFixed(4)} m`);
  }
  if(columnView.enlarged)shape('text',{x:450,y:48,'text-anchor':'middle',fill:'#516168','font-size':14},text('Level difference magnified · columns shown with a scale break','Nivåskillnaden förstorad · stigrören visas med skalbrott'));
  shape('text',{x:450,y:580,'text-anchor':'middle',fill:'#1979a4','font-size':16},`Q = ${flow.toFixed(3)} l/s = ${(flow*60).toFixed(2)} l/min`);
  if(flow>0){
   // Numerical travel times make tracers accelerate continuously through the throat.
   const samples=Array.from({length:165},(_,i)=>{
    const x=40+i*5;
    const u=x<270?0:x<395?(x-270)/125:x<=505?1:x<630?1-(x-505)/125:0;
    const blend=u*u*(3-2*u),d=diameter+(throat-diameter)*blend;
    return {x,rad:d/1000*columnView.scale/2,speed:(flow/1000)/(Math.PI*(d/1000)**2/4),time:0};
   });
   samples.forEach((p,i)=>{if(i)p.time=samples[i-1].time+5/(columnView.scale*.35*(p.speed+samples[i-1].speed)/2);});
   const duration=samples.at(-1)!.time,reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
   const particleCount=150;
   for(let i=0;i<particleCount;i++){
    const lane=((i*.61803398875)%1-.5)*1.3,initial=samples[Math.floor(i*(samples.length-1)/particleCount)];
    const dot=shape('circle',{cx:initial.x,cy:axis+lane*initial.rad,r:Math.min(2.4,neck*.16),fill:i%2?'#218aab':'#edffff','pointer-events':'none'});
    if(!reduced)for(const attr of ['cx','cy']){const motion=document.createElementNS(svg.namespaceURI,'animate');motion.setAttribute('attributeName',attr);motion.setAttribute('values',samples.map(p=>attr==='cx'?p.x:axis+lane*p.rad).join(';'));motion.setAttribute('keyTimes',samples.map(p=>p.time/duration).join(';'));motion.setAttribute('dur',`${duration}s`);motion.setAttribute('begin',`${-i*duration/particleCount}s`);motion.setAttribute('repeatCount','indefinite');dot.append(motion);}
   }
  }
  status.textContent=flow===0?text('No flow: all three pressure columns reach the same level.','Inget flöde: alla tre tryckrör har samma nivå.'):throat===diameter?text('Equal diameters: speed and pressure stay constant through the tube.','Lika diametrar: hastighet och tryck är konstanta genom röret.'):text('The throat speeds up the liquid and lowers its pressure. The wider outlet slows it down and restores the pressure.','Halsen ökar vätskans hastighet och sänker trycket. Det bredare utloppet bromsar vätskan och återställer trycket.');
  warning.hidden=!r.suction&&!r.cavitation;
  warning.textContent=r.cavitation?text('Cavitation warning: pressure falls below the water-at-20 °C vapour-pressure reference. Results may not be reliable; ideal flow is still shown.','Varning för kavitation: trycket understiger ångtrycksreferensen för vatten vid 20 °C. Resultaten kan vara otillförlitliga; idealflödet visas fortfarande.'):r.suction?text('The predicted throat pressure is below atmosphere. An open pressure tube would admit air, so the shown ideal full-pipe results may not be reliable. Reduce flow, widen the throat, or increase upstream pressure.','Beräknat halstryck är lägre än atmosfärstrycket. Ett öppet tryckrör skulle släppa in luft, så de visade idealresultaten kan vara otillförlitliga. Minska flödet, vidga halsen eller öka trycket uppströms.'):'';
  const explanationOpen=results.querySelector<HTMLDetailsElement>('.bf-energy-details')?.open??false;
  results.replaceChildren(el('h2',text('Static and dynamic pressure','Statiskt och dynamiskt tryck')));
  results.append(el('p',`ρ = ${density} kg/m³ · Δh = ${r.deltaHead.toFixed(4)} m · Δp = ${(r.deltaHead*density*G/1000).toFixed(2)} kPa`));

  const table=document.createElement('table');const row=table.createTHead().insertRow();[text('Point','Punkt'),text('Height / m','Höjd / m'),'d / mm','v / (m/s)',text('Static / kPa','Statiskt / kPa'),text('Dynamic / kPa','Dynamiskt / kPa'),text('Potential / kPa','Potentiellt / kPa'),text('Sum / kPa','Summa / kPa')].forEach(label=>{const th=document.createElement('th');th.textContent=label;row.append(th);});
  const body=table.createTBody();r.points.forEach((p,i)=>{const row=body.insertRow();[String(i+1),'0.00',(p.diameter*1000).toFixed(0),p.speed.toFixed(2),p.pressure.toFixed(2),(p.kinetic*density*G/1000).toFixed(2),'0.00',(r.head*density*G/1000).toFixed(2)].forEach(value=>row.insertCell().textContent=value);});const resultRow=el('div','','bf-result-row'),tableWrap=el('div','','bf-result-table');tableWrap.append(table);resultRow.append(tableWrap,bernoulliLaw(language==='sv'));results.append(resultRow);
  const explanation=el('details','','bf-energy-details') as HTMLDetailsElement;explanation.open=explanationOpen;explanation.append(el('summary',text('Equations and interpretation','Ekvationer och tolkning')),venturiEquations(language==='sv'),el('p',text('Static pressure is gauge pressure; potential pressure is zero along the horizontal tube axis (z = 0).','Statiskt tryck anges som övertryck; potentiellt tryck är noll längs den horisontella röraxeln (z = 0).')));results.append(explanation);
 }
 draw();return page;
}
