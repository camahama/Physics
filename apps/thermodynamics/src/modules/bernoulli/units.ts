export type Unit = 'mm' | 'kPa' | 'l/s' | 'kg/m³' | 'kg/dm³' | '%' | 'm';
const factors: Record<Unit, Record<string, number>> = {
  m: {m:1,cm:.01,mm:.001,km:1000},
  '%': {'%':1},
  mm: {mm:1,cm:10,m:1000},
  kPa: {pa:.001,hpa:.1,kpa:1,mpa:1000,bar:100,atm:101.325},
  'l/s': {'l/s':1,'l/min':1/60,'l/h':1/3600,'ml/s':.001,'ml/min':1/60000,'m3/s':1000,'m3/min':1000/60,'m3/h':1000/3600},
  'kg/dm³': {'kg/m3':.001,'kg/dm3':1,'g/cm3':1,'g/ml':1,'g/l':.001},
  'kg/m³': {'kg/m3':1,'kg/dm3':1000,'g/cm3':1000,'g/ml':1000,'g/l':1},
};
/** Converts only compatible units into the control's displayed unit. */
export function parseQuantity(raw:string,unit:Unit):number|null {
  const normalized=raw.trim().toLowerCase().replace(/³|\^3/g,'3').replace(/liter|litre/g,'l').replace(/\s+/g,'').replace(',','.');
  const match=normalized.match(/^([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?)(.*)$/);
  if(!match)return null;
  const multiplier=match[2]?factors[unit][match[2]]:1;
  if(multiplier===undefined)return null;
  const result=Number(match[1])*multiplier;
  return Number.isFinite(result)?result:null;
}
