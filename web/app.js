'use strict';
const $=id=>document.getElementById(id),canvas=$('sky'),ctx=canvas.getContext('2d'),source=document.createElement('canvas'),sourceCtx=source.getContext('2d',{willReadFrequently:true}),binary=document.createElement('canvas'),binaryCtx=binary.getContext('2d');
let templates=[],config=null,worker=null,result=null,selected=[],manual=false,mode='photo',active='Orion',imageReady=false,requestId=0,imageId=0,timeout=null;
function workerStart(){worker?.terminate();try{worker=new Worker('worker.js');worker.onmessage=({data})=>{if(data.id!==requestId)return;clearTimeout(timeout);if(data.error){fail(data.error);return;}result=data.result;selected=result.stars.slice(0,3);manual=false;makeBinary();render();$('status').textContent=`${result.stars.length} candidate regions detected. ${result.stars.length<3?'At least three are required.':'Adjust the threshold to inspect the selection.'}`;$('retry').hidden=true;};worker.onerror=()=>fail('Local analysis failed. Retry to restart it.');}catch{fail('A current browser with Web Worker support is required.');}}
function fail(message){clearTimeout(timeout);result=null;selected=[];render();$('status').textContent=message;$('retry').hidden=false;}
function analyze(){if(!imageReady||!config)return;requestId++;result=null;selected=[];render();$('status').textContent='Analyzing local pixels…';$('retry').hidden=true;clearTimeout(timeout);if(!worker)workerStart();if(!worker)return;const pixels=sourceCtx.getImageData(0,0,source.width,source.height).data,id=requestId;
 timeout=setTimeout(()=>{if(id!==requestId)return;requestId++;worker?.terminate();worker=null;fail('Analysis timed out. Retry or choose another image.');},12000);
 worker.postMessage({id,pixels:pixels.buffer,width:source.width,height:source.height,threshold:Number($('threshold').value),minArea:config.minArea},[pixels.buffer]);
}
function makeBinary(){binary.width=source.width;binary.height=source.height;const image=binaryCtx.createImageData(binary.width,binary.height);for(let i=0;i<result.mask.length;i++){const p=i*4,value=result.mask[i]?235:5;image.data[p]=value;image.data[p+1]=value;image.data[p+2]=value;image.data[p+3]=255;}binaryCtx.putImageData(image,0,0);}
function render(){
 ctx.clearRect(0,0,canvas.width,canvas.height);if(imageReady)ctx.drawImage(mode==='binary'&&result?binary:source,0,0);
 const scale=canvas.width/Math.max(250,canvas.getBoundingClientRect().width);
 if(result&&$('candidates').checked){ctx.strokeStyle='#9ba8bb90';ctx.lineWidth=.8*scale;result.stars.slice(0,200).forEach(s=>{ctx.beginPath();ctx.arc(s.x,s.y,Math.max(3*scale,Math.sqrt(s.area/Math.PI)+2*scale),0,Math.PI*2);ctx.stroke();});}
 const triangle=ConstellationEngine.triangle(selected),ranked=ConstellationEngine.rank(selected,templates);
 if(selected.length){ctx.lineWidth=1.5*scale;ctx.strokeStyle='#b1a3f4';ctx.fillStyle='#c8bcff';ctx.font=`${11*scale}px monospace`;
  if(selected.length===3){ctx.beginPath();ctx.moveTo(selected[0].x,selected[0].y);selected.slice(1).forEach(s=>ctx.lineTo(s.x,s.y));ctx.closePath();ctx.stroke();}
  selected.forEach((s,i)=>{ctx.beginPath();ctx.arc(s.x,s.y,7*scale,0,Math.PI*2);ctx.stroke();ctx.fillText(String.fromCharCode(65+i),s.x+11*scale,s.y-8*scale);});
 }
 $('manual').setAttribute('aria-pressed',manual);$('manual').textContent=manual?'Manual selection on':'Select stars manually';$('stage-label').textContent=manual?'SELECT THREE CANDIDATE REGIONS':'THREE LARGEST REGIONS';
 $('selection-note').textContent=manual?`${selected.length} / 3 selected. Click a region to select or deselect it. Keyboard users can use automatic selection.`:'Automatic: the three largest eligible regions.';
 ['angle-a','angle-b','angle-c'].forEach((id,i)=>$(id).textContent=triangle?triangle.angles[i].toFixed(1)+'°':'—');
 $('ranking').replaceChildren();
 if(ranked.length){const top=ranked[0];$('match-name').textContent=top.error<=6?top.name:'No close match';$('error').textContent=top.error.toFixed(2)+'°';$('match-note').textContent=top.error<=6?'Closest geometric reference — not a verified sky identification.':`Closest reference is ${top.name}, but its error exceeds the 6° display cutoff.`;
  if(ranked[1].error-top.error<1)$('match-note').textContent+=' Several references have similar errors.';
  ranked.forEach((r,i)=>{const li=document.createElement('li');if(i===0)li.className='best';const name=document.createElement('span'),value=document.createElement('strong');name.textContent=r.name;value.textContent=r.error.toFixed(2)+'°';li.append(name,value);$('ranking').append(li);});
 }else{$('match-name').textContent=result?'No usable triangle':'Waiting for analysis';$('error').textContent='—';$('match-note').textContent=result?(selected.length<3?'Select three distinct star candidates or lower the threshold.':'The selected stars are nearly collinear. Choose another triangle.'):'Load an image to compare three-star geometry.';}
 canvas.setAttribute('aria-label',`Constellation image. ${selected.length} star candidates selected. ${$('match-name').textContent}. Mean angle error ${$('error').textContent}.`);
}
async function load(url,name,isReference=true){
 const id=++imageId;requestId++;clearTimeout(timeout);imageReady=false;result=null;selected=[];render();$('status').textContent='Opening image…';$('retry').hidden=true;
 try{const image=new Image();image.src=url;let timer;try{await Promise.race([image.decode(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('Image loading timed out.')),10000);})]);}finally{clearTimeout(timer);}if(id!==imageId)return;
  if(!image.naturalWidth||image.naturalWidth*image.naturalHeight>50000000)throw new Error('Image exceeds the 50-megapixel limit.');
  const ratio=Math.min(1,1800/Math.max(image.naturalWidth,image.naturalHeight));source.width=canvas.width=Math.round(image.naturalWidth*ratio);source.height=canvas.height=Math.round(image.naturalHeight*ratio);sourceCtx.drawImage(image,0,0,source.width,source.height);imageReady=true;active=isReference?name:null;
  $('threshold').value=config.threshold;$('threshold-value').textContent=config.threshold;$('image-label').textContent=name+(isReference?' · reference image':' · local upload');$('dimensions').textContent=source.width+' × '+source.height+' px';
  $('reference-note').textContent=isReference?'This image also defines its template. A self-match is a demonstration, not an independent accuracy test.':'Uploaded image · processed on this device. Only five reference shapes are available.';
  [...$('samples').children].forEach(b=>b.setAttribute('aria-pressed',b.dataset.name===active));analyze();
 }catch(error){if(id===imageId)fail('Could not open the image. '+error.message);}
}
canvas.onclick=event=>{if(!manual||!result)return;const rect=canvas.getBoundingClientRect(),x=(event.clientX-rect.left)/rect.width*canvas.width,y=(event.clientY-rect.top)/rect.height*canvas.height;
 let nearest=null,best=20*canvas.width/rect.width;for(const s of result.stars){const distance=Math.hypot(s.x-x,s.y-y);if(distance<best){best=distance;nearest=s;}}if(!nearest){$('status').textContent='Click near a detected region. Try enabling candidate markers.';return;}
 if(selected.includes(nearest))selected=selected.filter(s=>s!==nearest);else{if(selected.length===3)selected.shift();selected.push(nearest);}render();
};
$('manual').onclick=()=>{if(!result)return;manual=!manual;selected=manual?[]:result.stars.slice(0,3);render();};$('automatic').onclick=()=>{if(!result)return;manual=false;selected=result.stars.slice(0,3);render();};
$('rotate').onclick=()=>{if(!imageReady)return;const temp=document.createElement('canvas');temp.width=source.height;temp.height=source.width;const c=temp.getContext('2d');c.translate(temp.width,0);c.rotate(Math.PI/2);c.drawImage(source,0,0);source.width=canvas.width=temp.width;source.height=canvas.height=temp.height;sourceCtx.drawImage(temp,0,0);$('dimensions').textContent=source.width+' × '+source.height+' px';analyze();};
$('photo').onclick=()=>{mode='photo';$('photo').setAttribute('aria-pressed','true');$('binary').setAttribute('aria-pressed','false');render();};$('binary').onclick=()=>{mode='binary';$('photo').setAttribute('aria-pressed','false');$('binary').setAttribute('aria-pressed','true');render();};$('candidates').onchange=render;
let debounce;$('threshold').oninput=()=>{$('threshold-value').textContent=$('threshold').value;clearTimeout(debounce);debounce=setTimeout(analyze,100);};
$('upload').onchange=async event=>{const file=event.target.files[0];if(!file)return;if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>15000000){$('status').textContent='Choose a PNG, JPEG or WebP under 15 MB.';return;}const url=URL.createObjectURL(file);await load(url,file.name,false);URL.revokeObjectURL(url);event.target.value='';};
$('retry').onclick=()=>{if(config&&imageReady){workerStart();analyze();}else initialize();};$('about').onclick=$('details').onclick=()=>$('info').showModal();$('close').onclick=()=>$('info').close();
async function initialize(){try{const response=await fetch('templates.json',{signal:AbortSignal.timeout(10000)});if(!response.ok)throw new Error('Reference data could not load.');config=await response.json();templates=config.templates;$('samples').replaceChildren();
 for(const t of templates){const button=document.createElement('button');button.dataset.name=t.name;button.textContent=t.name;button.setAttribute('aria-pressed',t.name==='Orion');button.onclick=()=>load(t.file,t.name);$('samples').append(button);}workerStart();const first=templates.find(t=>t.name==='Orion');await load(first.file,first.name);
 }catch(error){fail(error.message+' Retry to reload the reference data.');}}
initialize();
