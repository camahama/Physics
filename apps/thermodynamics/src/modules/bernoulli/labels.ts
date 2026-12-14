export type LabelRect = { x:number; y:number; width:number; height:number };
export type LabelRequest = { id:string; x:number; y:number; width:number; height:number; anchorX:number; anchorY:number };
export function overlapArea(a:LabelRect,b:LabelRect):number {
 return Math.max(0,Math.min(a.x+a.width,b.x+b.width)-Math.max(a.x,b.x))*Math.max(0,Math.min(a.y+a.height,b.y+b.height)-Math.max(a.y,b.y));
}
/** Greedy placement, in priority order, using measured bounds and nearby candidates.
 * A coarse fallback search handles unusually crowded geometry. */
export function placeLabels(requests:LabelRequest[],obstacles:LabelRect[],bounds:LabelRect):LabelRect[] {
 const occupied=[...obstacles];
 return requests.map(label=>{
  const candidates:Array<[number,number]>=[[label.x,label.y]];
  for(const distance of [24,40,60,84,112,148])for(const [dx,dy] of [[0,-1],[0,1],[-1,0],[1,0],[-1,-1],[1,-1],[-1,1],[1,1]]){
   candidates.push([label.anchorX+dx*(distance+label.width/2),label.anchorY+dy*distance]);
  }
  const rect=(x:number,y:number):LabelRect=>({x:Math.max(bounds.x,Math.min(bounds.x+bounds.width-label.width,x-label.width/2)),y:Math.max(bounds.y,Math.min(bounds.y+bounds.height-label.height,y-label.height/2)),width:label.width,height:label.height});
  const score=(r:LabelRect)=>occupied.reduce((sum,o)=>sum+overlapArea(r,o),0)*1e6+(r.x+r.width/2-label.x)**2+(r.y+r.height/2-label.y)**2;
  let best=rect(label.x,label.y),bestScore=score(best);
  for(const [x,y] of candidates){const r=rect(x,y),s=score(r);if(s<bestScore){best=r;bestScore=s;}}
  if(occupied.some(o=>overlapArea(best,o)>0)){
   for(let y=bounds.y+label.height/2;y<=bounds.y+bounds.height-label.height/2;y+=16)for(let x=bounds.x+label.width/2;x<=bounds.x+bounds.width-label.width/2;x+=20){const r=rect(x,y),s=score(r);if(s<bestScore){best=r;bestScore=s;}}
  }
  occupied.push(best);return best;
 });
}

/** Browsers may reject SVG measurements while detached or display:none. */
export function geometryObstacles(node:{isConnected:boolean;getTotalLength():number;getPointAtLength(at:number):{x:number;y:number}},radius:number):LabelRect[] {
 if(!node.isConnected)return [];
 try {
  const length=node.getTotalLength();
  if(!Number.isFinite(length)||length<=0)return [];
  const boxes:LabelRect[]=[];
  for(let at=0;at<=length;at+=8){
   const p=node.getPointAtLength(at);
   if(Number.isFinite(p.x)&&Number.isFinite(p.y))boxes.push({x:p.x-radius,y:p.y-radius,width:radius*2,height:radius*2});
  }
  return boxes;
 }catch{
  // Fixed markers and estimated label boxes still provide a safe first layout.
  return [];
 }
}
