importScripts('engine.js');
self.onmessage=({data})=>{
 try{const result=ConstellationEngine.detect(new Uint8ClampedArray(data.pixels),data.width,data.height,data.threshold,data.minArea);self.postMessage({id:data.id,result},[result.mask.buffer]);}
 catch{self.postMessage({id:data.id,error:'Local star detection failed. Try another image or threshold.'});}
};
