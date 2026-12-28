'use strict';
const $=id=>document.getElementById(id);
const pen=$('pen'),seek=$('seek'),toggle=$('toggle'),ctx=document.querySelector('canvas').getContext('2d',{alpha:false,willReadFrequently:true});
const frame=ctx.createImageData(800,1184),rgba=frame.data;
let bytes,tracks,items=[],times=[],mode='10',duration=1,pos=0,playing=false,base=0,request=0,completed=0,ready=false;
const modes=[...document.querySelectorAll('[data-mode]')];
const fmt=ms=>Math.floor(ms/60000)+':'+String(Math.floor(ms/1000)%60).padStart(2,'0');
const clamp=x=>Math.min(1,Math.max(0,x));
function paper(){
 for(let i=0;i<rgba.length;i+=4) {
   rgba[i]=255;rgba[i+1]=250;rgba[i+2]=240;rgba[i+3]=255;
 }
 completed=0;
}
function paint(item,t,buffer=rgba){
 const limit=Math.floor(t*255);
 for(let j=item.a;j<item.b;){
  let p=(bytes[j]|bytes[j+1]<<8|bytes[j+2]<<16)*4,n=bytes[j+3];j+=4;
  while(n--){
   if(bytes[j+3]<=limit){buffer[p]=bytes[j];buffer[p+1]=bytes[j+1];buffer[p+2]=bytes[j+2];}
   j+=4;p+=4;
  }
 }
}
function point(pts,t){
 const p=(pts.length-1)*clamp(t),i=Math.floor(p),q=p-i;
 const a=pts[i],b=pts[Math.min(pts.length-1,i+1)];
 return a.map((v,k)=>v+(b[k]-v)*q);
}
function cursor(item,idx,u,t){
 if(!item.pts.length||pos===duration||pos<=0){pen.setAttribute("hidden","");return;}
 let [x,y,p]=point(item.pts,t),alpha=1,angle=29,up=0;
 const next=items[idx+1];
 if(u>.8){
   const f=(u-.8)/.2,k=f*f*(3-2*f);
   up=Math.sin(Math.PI*f);
   if(next?.pts.length){
    const [a,b]=next.pts[0];
    if(Math.hypot(x-a,y-b)>190)alpha=1-k;
    else {x+=(a-x)*k;y+=(b-y)*k-9*up;}
   }else alpha=1-k;
 }else if(u<.12){
   const last=items[idx-1]?.pts.at(-1);
   if(!last||Math.hypot(item.pts[0][0]-last[0],item.pts[0][1]-last[1])>190)alpha=u/.12;
 }
 $('pigment').setAttribute('stop-color',item.color);
 pen.removeAttribute("hidden");
 pen.style.opacity=alpha;
 pen.style.transform='translate('+(x/800*100/0.052-50)+'%,'+(y/1184*100/(.052*277/40/1.48)-100)+'%) rotate('+(angle+5*p-4*up)+'deg) scale('+(0.9+.08*p+.06*up)+')';
}
function render(ms){
 ms=Math.min(duration,Math.max(0,ms));
 const backward=ms<pos;pos=ms;
 let lo=0,hi=items.length;
 while(lo<hi){const mid=(lo+hi)>>1;if(times[mid+1]<=ms)lo=mid+1;else hi=mid;}
 const idx=lo,previous=completed;
 if(backward)paper();
 while(completed<idx)paint(items[completed++],1);
 const end=idx===items.length;
 const item=items[Math.min(idx,items.length-1)];
 if(!end){
   const u=(ms-times[idx])/(times[idx+1]-times[idx]);
   const v=clamp(u/.80),t=v*.56+.44*v*v*(3-2*v);
   if(u>0)paint(item,t);
   cursor(item,idx,u,t);
 }else pen.setAttribute("hidden","");
 if(backward||previous!==completed||ms===0||end)ctx.putImageData(frame,0,0);
 else if(item.box[2]>0)ctx.putImageData(frame,0,0,...item.box);
 const labelItem=idx>0&&ms===times[idx]&&!playing?items[idx-1]:item;
 $('subject').textContent=end?'完成':labelItem.name+(mode==='full'?'　'+labelItem.index.toLocaleString('en-US')+' / 2,066':labelItem.index<=16?'　'+labelItem.index+' / 16':'');
 $('tool').textContent=end?'FudeScript':labelItem.brush;
 $('swatch').style.background=end?'#cf4632':labelItem.color;
 $('now').textContent=fmt(ms);
 seek.value=Math.round(ms*10000/duration);seek.style.setProperty('--progress',ms/duration*100+'%');
 seek.setAttribute('aria-valuetext',fmt(ms)+' / '+fmt(duration));
 $('prev').disabled=ms<=0;$('next').disabled=end;
}
function setPlaying(v){
 playing=v;
 cancelAnimationFrame(request);
 const label=v?'一時停止':pos>=duration?'もう一度再生':'再生';
 toggle.setAttribute('aria-label',label);toggle.title=label;
 $('playIcon').setAttribute('d',v?'M5 4h5v16H5zM14 4h5v16h-5z':'M6 3v18l15-9z');
 if(v){
  if(pos>=duration)render(0);
  base=performance.now()-pos;
  request=requestAnimationFrame(tick);
 }
}
function tick(now){
 if(!playing)return;
 render(now-base);
 if(pos>=duration)setPlaying(false);else request=requestAnimationFrame(tick);
}
function choose(value,autoplay){
 const oldDuration=duration,oldPos=pos,same=mode!=='full'&&value!=='full'&&ready;
 setPlaying(false);mode=value;
 items=value==='full'?tracks.original:tracks.short;
 const sum=items.reduce((total,p)=>total+p.ms,0);
 duration=value==='full'?Math.round(sum/1000)*1000:Number(value)*1000;
 times=[0];let s=0;
 for(const item of items){s+=item.ms;times.push(Math.round(s/sum*duration));}
 $('total').textContent=fmt(duration);
 modes.forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.mode===value)));
 $('hint').textContent=mode==='full'?'全2,066回の描画を原稿の順に再生します。左右のボタンで一筆ずつ確認できます。':'「迎春」は一画ずつ、梅や羊の細部はまとめて描きます。'+(mode==='10'?'':' 筆先を追いやすい半分の速さです。');
 paper();render(same&&oldPos<oldDuration?oldPos/oldDuration*duration:0);
 if(autoplay)setPlaying(true);
}
function step(dir){
 setPlaying(false);
 const index=dir>0?times.findIndex(x=>x>pos):times.findLastIndex(x=>x<pos);
 if(index>=0){render(times[index]);pen.setAttribute("hidden","");}
 setPlaying(false);
}
function bind(){
 toggle.onclick=()=>setPlaying(!playing);
 $('again').onclick=()=>{render(0);setPlaying(true);};
 $('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1);
 seek.onpointerdown=()=>setPlaying(false);
 seek.oninput=()=>{setPlaying(false);render(Number(seek.value)/10000*duration);setPlaying(false);};
 for(const b of modes)b.onclick=()=>{
   if(b.dataset.mode===mode){render(0);setPlaying(true);return;}
   choose(b.dataset.mode,true);
 };
 document.addEventListener('visibilitychange',()=>{if(document.hidden)setPlaying(false);});
 document.addEventListener('keydown',e=>{
  if($('codeView').open||e.altKey||e.ctrlKey||e.metaKey)return;
  if(e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();setPlaying(!playing);}
  if(['ArrowRight','ArrowLeft'].includes(e.code)){e.preventDefault();step(e.code==='ArrowRight'?1:-1);}
 });
}

FudeScript.brush('sumi',sourceFiles.sumi);
const levels={sumi:68,watercolor:62};
let active='sumi';
function sample(){
 if(active==='card')return;
 const sumi=active==='sumi',level=Number($('level').value);
 levels[active]=level;
 const option=(sumi?'dry':'opacity')+': '+(level/100).toFixed(2);
 $('value').textContent=option;
 const code=`canvas({width:800,height:148});
 draw(fill({brush:'plain',color:'#fffaf0',points:[[0,0,1],[800,0,1],[800,148,1],[0,148,1]]}));
 draw(stroke({brush:'${active}',color:'${sumi?'#201e1b':'#c83726'}',curve:true,width:60,
    points:[[55,94,.06],[136,59,.88],[231,48,.95],[374,80,.38],[549,99,.92],[666,84,.56],[746,43,.01]],${option}}));`;
 FudeScript.show($('trial'),FudeScript.render(code));
}
$('level').oninput=sample;
function codeTab(file){
 active=file;$('sample').hidden=file==='card';
 if(file!=='card'){
   $('param').textContent=file==='sumi'?'墨のかすれ':'水彩の濃さ';
   $('level').value=levels[file];
   sample();
 }
 document.querySelectorAll('[data-file]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.file===file)));
 $('codeText').textContent=sourceFiles[file];$('codeText').scrollTop=0;$('codeText').scrollLeft=0;
 const link=$('downloadSource');link.download=file+'.fude.js';
 if(link.href)URL.revokeObjectURL(link.href);
 link.href=URL.createObjectURL(new Blob([sourceFiles[file]],{type:'text/plain;charset=utf-8'}));
}
document.querySelectorAll('[data-file]').forEach(el=>el.onclick=()=>codeTab(el.dataset.file));
$('openCode').onclick=()=>{
 if(ready)setPlaying(false);
 codeTab($('tool').textContent==='watercolor'?'watercolor':'sumi');
 $('codeView').showModal();
};
$('close').onclick=()=>$('codeView').close();
async function load(){
 paper();ctx.putImageData(frame,0,0);
 const raw=atob($('bundle').textContent.trim());$('bundle').remove();
 const a=new Uint8Array(raw.length);for(let j=0;j<a.length;j++)a[j]=raw.charCodeAt(j);
 const pack=new Blob([a]).stream().pipeThrough(new DecompressionStream('gzip'));
 const all=await new Response(pack).arrayBuffer();
 const n=new DataView(all).getUint32(0,true);
 tracks=JSON.parse(new TextDecoder().decode(new Uint8Array(all,4,n)));bytes=new Uint8Array(all,4+n);
 const output=document.createElement('canvas');output.width=800;output.height=1184;
 const c=output.getContext('2d');const image=new ImageData(rgba.slice(),800,1184);
 for(const item of tracks.original)paint(item,1,image.data);
 c.putImageData(image,0,0);output.toBlob(blob=>{$('save').href=URL.createObjectURL(blob);});
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 choose('10',!reduce&&!$('codeView').open);
 if(reduce){render(duration);setPlaying(false);}
 ready=true;bind();
}
load().catch(e=>{console.error(e);$('subject').textContent='再生データを開けませんでした';$('hint').textContent='最新のSafari、Chrome、Firefoxでお試しください。';});
