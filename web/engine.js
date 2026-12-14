(function(root){
 'use strict';
 function triangle(points){
  if(points.length!==3)return null;
  const angles=points.map((p,i)=>{
   const a=points[(i+1)%3],b=points[(i+2)%3],ux=a.x-p.x,uy=a.y-p.y,vx=b.x-p.x,vy=b.y-p.y;
   if(Math.hypot(ux,uy)<1e-8||Math.hypot(vx,vy)<1e-8)return NaN;
   return Math.atan2(Math.abs(ux*vy-uy*vx),ux*vx+uy*vy)*180/Math.PI;
  });
  if(angles.some(a=>!Number.isFinite(a)||a<.1))return null;
  return {angles,sorted:[...angles].sort((a,b)=>a-b)};
 }
 function detect(pixels,width,height,threshold=80,minArea=4){
  const size=width*height,mask=new Uint8Array(size),visited=new Uint8Array(size),queue=new Int32Array(size);
  for(let i=0;i<size;i++){const p=i*4;mask[i]=pixels[p+3]>=128&&Math.round(.2126*pixels[p]+.7152*pixels[p+1]+.0722*pixels[p+2])>=threshold?1:0;}
  const stars=[];
  for(let start=0;start<size;start++){
   if(!mask[start]||visited[start])continue;
   let head=0,tail=1,sumX=0,sumY=0;queue[0]=start;visited[start]=1;
   while(head<tail){
    const i=queue[head++],x=i%width,y=Math.floor(i/width);sumX+=x;sumY+=y;
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
     const nx=x+dx,ny=y+dy;if(nx<0||nx>=width||ny<0||ny>=height)continue;
     const n=ny*width+nx;if(mask[n]&&!visited[n]){visited[n]=1;queue[tail++]=n;}
    }
   }
   if(tail>=minArea&&tail<=size*.02)stars.push({x:sumX/tail,y:sumY/tail,area:tail});
  }
  stars.sort((a,b)=>b.area-a.area||a.y-b.y||a.x-b.x);
  return {stars,mask,width,height};
 }
 function rank(points,templates){
  const shape=triangle(points);if(!shape)return [];
  return templates.map(t=>({name:t.name,angles:t.angles,error:shape.sorted.reduce((sum,a,i)=>sum+Math.abs(a-t.angles[i]),0)/3})).sort((a,b)=>a.error-b.error||a.name.localeCompare(b.name));
 }
 const api={triangle,detect,rank};if(typeof module!=='undefined')module.exports=api;else root.ConstellationEngine=api;
})(typeof self==='undefined'?globalThis:self);
