const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {triangle,detect,rank}=require('../web/engine.js'),config=JSON.parse(fs.readFileSync(path.join(__dirname,'../web/templates.json')));
test('true triangle angles handle vertical edges and obtuse vertices',()=>{
 const right=triangle([{x:0,y:0},{x:0,y:2},{x:2,y:0}]);assert.ok(Math.abs(right.sorted[2]-90)<1e-10);assert.ok(Math.abs(right.angles.reduce((a,b)=>a+b)-180)<1e-10);
 const obtuse=triangle([{x:0,y:0},{x:4,y:0},{x:1,y:.5}]);assert.ok(obtuse.sorted[2]>90);assert.equal(triangle([{x:0,y:0},{x:1,y:0},{x:2,y:0}]),null);assert.equal(triangle([{x:0,y:0},{x:0,y:0},{x:2,y:2}]),null);
});
test('angle matching is invariant to rotation, translation, scale, reflection and point order',()=>{
 const points=[{x:1,y:2},{x:5,y:3},{x:2,y:8}],base=triangle(points).sorted;
 for(const transform of [p=>({x:-p.y+50,y:p.x+40}),p=>({x:p.x*5+3,y:p.y*5-10}),p=>({x:-p.x,y:p.y})]){
  const changed=triangle(points.map(transform).reverse()).sorted;assert.ok(changed.every((a,i)=>Math.abs(a-base[i])<1e-10));
 }
});
test('eight-connected components, centroid, area ranking and transparency',()=>{
 const w=40,h=30,pixels=new Uint8ClampedArray(w*h*4);for(let i=0;i<w*h;i++)pixels[i*4+3]=255;
 function rect(x,y,ww,hh,value=255,alpha=255){for(let j=y;j<y+hh;j++)for(let i=x;i<x+ww;i++)pixels.set([value,value,value,alpha],(j*w+i)*4);}
 rect(2,2,4,4);rect(20,2,3,3);rect(10,20,2,2);rect(30,20,2,2,255,0);rect(38,28,1,1);
 const result=detect(pixels,w,h,80,4);assert.equal(result.stars.length,3);assert.equal(result.stars[0].area,16);assert.equal(result.stars[0].x,3.5);assert.equal(result.stars[0].y,3.5);assert.ok(triangle(result.stars));
 assert.equal(detect(pixels,w,h,256,4).stars.length,0);
});
test('five references have valid geometry and match their own recalibration points',()=>{
 assert.equal(config.templates.length,5);assert.equal(config.threshold,80);
 for(const t of config.templates){assert.ok(Math.abs(t.angles.reduce((a,b)=>a+b)-180)<1e-9);const ranked=rank(t.points,config.templates);assert.equal(ranked[0].name,t.name);assert.ok(ranked[0].error<1e-9);
 const file=fs.readFileSync(path.join(__dirname,'../web',t.file));assert.equal(require('node:crypto').createHash('sha256').update(file).digest('hex'),t.sourceSha256);}
});
test('incomplete and degenerate selections have no forced prediction',()=>{
 assert.deepEqual(rank([],config.templates),[]);assert.deepEqual(rank([{x:0,y:0},{x:1,y:1},{x:2,y:2}],config.templates),[]);
});
