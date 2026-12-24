// Pure model of node-window-manager's Windows write/read rounding.
export function physicalToNativeBounds(rect,scale){
 return Object.fromEntries(['x','y','width','height'].map(key=>{
  const pixel=Math.round(rect[key]);let logical=pixel/scale;
  if(Math.floor(logical*scale)!==pixel)logical=(pixel+Math.max(1,Math.abs(pixel))*Number.EPSILON*4)/scale;
  if(Math.floor(logical*scale)!==pixel)throw new RangeError('Native bounds cannot represent the requested pixel');
  return [key,logical];
 }));
}
export function nativeReadbackBounds(rect,scale){
 return Object.fromEntries(['x','y','width','height'].map(key=>[key,Math.floor(Math.round(rect[key])/scale)*scale]));
}

// Accept only unanimous, nearby shrinkage of a freshly applied uniform grid.
// Ordinary fractional-DPI rounding, manual moves, mixed sizes and unknown
// readbacks must not change the planner's native aspect constraint.
export function inferNativeTableAspectRatio(targets,actual,scale=1){
 if(!Number.isFinite(scale)||scale<=0||!Array.isArray(targets)||!Array.isArray(actual)||
  targets.length<2||actual.length!==targets.length)return null;
 const valid=r=>r&&['x','y','width','height'].every(k=>Number.isFinite(r[k]))&&r.width>0&&r.height>0;
 if(!targets.every(valid)||!actual.every(valid))return null;
 const t0=targets[0],a0=actual[0],tol=Math.max(3,2*scale);
 if(t0.width<300||t0.height<200||targets.some(t=>Math.abs(t.width-t0.width)>1||Math.abs(t.height-t0.height)>1)||
  actual.some(a=>Math.abs(a.width-a0.width)>tol||Math.abs(a.height-a0.height)>tol))return null;
 const aspects=[];
 for(let i=0;i<targets.length;i++){
  const t=targets[i],a=actual[i],w=t.width-a.width,h=t.height-a.height;
  if(w<-tol||h<-tol||w>t.width*.08||h>t.height*.08||Math.max(w,h)<2*tol||
   a.x<t.x-tol||a.x>t.x+Math.max(0,w)+tol||a.y<t.y-tol||a.y>t.y+Math.max(0,h)+tol)return null;
  aspects.push(a.width/a.height);
 }
 const ratio=Math.round(aspects.reduce((total,r)=>total+r,0)/aspects.length*1000)/1000;
 if(ratio<1.35||ratio>1.45||Math.abs(ratio-t0.width/t0.height)<.006||
  aspects.some(r=>Math.abs(r-ratio)>.005))return null;
 return ratio;
}
