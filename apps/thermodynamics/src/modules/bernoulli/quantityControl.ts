import { parseQuantity, type Unit } from './units.js';

export function quantityControl(parent:HTMLElement,label:string,unit:Unit,min:number,max:number,step:number,value:number,onChange:(value:number)=>void,redraw:()=>void,swedish:boolean,positiveUnbounded=false,unbounded=false){
 const wrapper=document.createElement('div');wrapper.className='bf-field';
 const title=document.createElement('span');title.textContent=label;
 const display=document.createElement('button');display.type='button';display.className='bf-value';
 display.title=swedish?'Dubbelklicka för att ange värde och enhet':'Double-click to enter a value and unit';display.setAttribute('aria-label',`${label}. ${display.title}`);
 const edit=document.createElement('input');edit.type='text';edit.hidden=true;edit.setAttribute('aria-label',label);edit.autocomplete='off';edit.spellcheck=false;
 const error=document.createElement('span');error.className='bf-input-error';error.setAttribute('role','alert');
 const input=document.createElement('input');input.type='range';input.min=String(min);input.max=String(max);input.step=String(step);input.value=String(value);input.setAttribute('aria-label',label);
 let current=value,editing=false;
 const show=()=>display.textContent=`${Number(current.toPrecision(7))} ${unit}`;
 const update=(next=Number(input.value))=>{current=next;input.value=String(next);show();};
 const finish=()=>{editing=false;edit.hidden=true;display.hidden=false;error.textContent='';};
 const commit=()=>{
  if(!editing)return;
  const next=parseQuantity(edit.value,unit);
  if(next===null||(!unbounded&&(positiveUnbounded?next<=0:next<Number(input.min)||next>Number(input.max)))){
   error.textContent=unbounded?(swedish?'Ange en ändlig höjd med en kompatibel enhet.':'Enter a finite height with a compatible unit.'):positiveUnbounded?(swedish?'Ange en positiv densitet med en kompatibel enhet.':'Enter a positive density with a compatible unit.'):swedish?`Ange ett värde mellan ${input.min} och ${input.max} ${unit}, med en kompatibel enhet.`:`Enter a value between ${input.min} and ${input.max} ${unit}, with a compatible unit.`;
   edit.setAttribute('aria-invalid','true');return;
  }
  edit.removeAttribute('aria-invalid');update(next);finish();onChange(next);redraw();
 };
 const open=()=>{if(editing)return;editing=true;display.hidden=true;edit.hidden=false;edit.value=`${Number(current.toPrecision(14))} ${unit}`;edit.focus();edit.select();};
 display.ondblclick=open;
 display.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();open();}};
 edit.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();commit();if(!editing)display.focus();}else if(e.key==='Escape'){e.preventDefault();finish();display.focus();}};
 edit.onblur=commit;
 input.oninput=()=>{finish();update();onChange(current);redraw();};show();
 wrapper.append(title,display,edit,error,input);parent.append(wrapper);return {input,update};
}
