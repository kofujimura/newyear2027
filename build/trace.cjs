const fs=require('fs'), load=p=>fs.readFileSync(__dirname+'/source/'+p,'utf8');
const src=load('card.fude.js');
const groups=[];
const js=load('fude.js')
.replace('const makeStroke = (name, v) => {', '$& if(where==="code")record(name,v);')
.replace('for (const v of args) eachLine(v, addStroke, notLine("draw"));','$& closeDraw(strokes.length);')
.replace('strokes.forEach((stroke, i2) => drawStroke(rgb, stroke, (base?.count ?? 0) + i2));','paint(rgb, strokes, drawStroke, along);');
const M={exports:{}}; const touched=new Set();
new Function('touched','module','record','closeDraw','paint',js.replace("if (alpha > 0) for", "if(alpha>0) touched.add(o); if (alpha > 0) for"))(touched,M,(type,v)=>groups.push({type,...v}),n=>groups.at(-1).end=n,(rgb,strokes,draw,along)=>{if(process.argv.includes('--list'))return; bake(groups,rgb,strokes,draw,along);});
const F=M.exports;
F.brush('sumi',load('sumi.fude.js'));
F.render(src);
if(process.argv.includes('--list')){
 let tally={};
 const list=groups.map(({type,brush,color,width,points},i)=>{
 let key=type+' '+brush;tally[key]=(tally[key]||0)+1;
 return [i,key,color,Math.round((width||0)/3),...points[0].slice(0,2).map(x=>Math.round(x/3))].join(' ')});
 console.log(groups.length, tally);
 fs.writeFileSync('marks.txt',list.join('\n'));
}

// source 0 is the paper. All other indices refer to top-level stroke/fill calls.
function scenes(){
 const cuts=[];
 const cue=(start,title,ms,path=null,ref=start)=>cuts.push({start,title,ms,path,ref});
 [170,256,192,370,158,254,443,204,167,247,376,287,144,247,117,130].forEach((ms,i)=>cue(i+1,i<7?'迎':'春',ms));
 for(let i=17;i<=46;i++){
   const title=['令','和','九','年','元','旦'][[22,30,32,38,42,47].findIndex(n=>i<n)];
   cue(i,title,36);
 }
 cue(47,'落款',220,[[384,610],[384,619]]);
 cue(169,'初日',575,[[122,151],[200,125],[284,157],[312,228],[277,306],[189,331],[115,288],[99,217],[145,175],[248,177],[267,231],[211,273],[156,236],[207,217]],170);
 cue(241,'金霞',145,[[0,248],[128,251],[241,293],[369,294]]);
 cue(255,'金砂',50,[]);
 cue(388,'梅の枝',345);
 cue(391,'梅の枝',87);
 cue(397,'梅の枝',79);
 cue(400,'梅の枝',91);
 cue(403,'梅の枝',89);
 cue(415,'つぼみ',72,[]);
 for(let i=0;i<13;i++){
  const j=445+41*i;
  const [x,y]=groups[j+2].points[0].map(n=>n/3);
  cue(j,'紅白梅',65,[[x-4,y-4],[x+2,y+2]],j+1);
 }
 cue(978,'花びら',60,[]);
 cue(982,'雪の影',167,[[73,1065],[335,1066],[716,1050]]);
 cue(988,'親羊の足',190,[[666,978],[648,1042],[591,1022],[475,1049],[400,1029]]);
 cue(1023,'親羊の毛並み',565,[[398,797],[517,731],[661,763],[713,871],[651,957],[499,998],[371,947],[391,869],[506,813],[625,842],[582,911],[471,904]]);
 cue(1455,'鈴緒',168,null,1456);
 cue(1486,'鈴',118,[[377,880],[365,910],[389,906]]);
 cue(1495,'親羊の耳',91,[[301,681],[270,720],[227,715]]);
 cue(1507,'親羊の顔',255,[[391,763],[327,741],[304,776],[279,835],[325,853],[371,812],[324,781]]);
 cue(1528,'巻き角',325,[[391,711],[449,691],[486,717],[489,760],[453,790],[409,779],[405,749],[434,739],[448,756]]);
 cue(1581,'親羊の耳',97,[[407,790],[447,812],[492,815]]);
 cue(1587,'額の巻き毛',198,[[420,704],[364,674],[306,694],[314,736],[388,736]]);
 cue(1671,'子羊の足',117,[[221,1022],[204,1076],[147,1057],[97,1073]]);
 cue(1705,'子羊の毛並み',301,[[67,923],[100,969],[166,922],[231,957],[203,1019],[120,1028],[84,975],[160,973]],1707);
 cue(1829,'子羊の顔',222,[[200,908],[239,922],[280,861],[259,851],[231,874]]);
 cue(1847,'子羊の耳',107,[[187,885],[145,888],[118,873]]);
 cue(1852,'子羊の巻き毛',185,[[237,845],[191,835],[170,867],[194,921],[243,945]]);
 cue(1926,'笹',106,[[726,996],[714,1031],[695,1034]]);
 cue(1942,'笹',87,[[49,1034],[59,1047]]);
 cue(1950,'笹',77,[[300,1028],[310,1051]]);
 cue(1960,'花びら',85,[]);
 cue(1969,'紅梅',126,[[609,1079],[627,1094]],1970);
 cue(2010,'金砂',99,[]);
 return cuts;
}
function bake(g,rgb,strokes,draw,along){
 if(g.length!==2067 || g.some(x=>!x.end))throw Error('Update cue indices for this drawing.');
 const zlib=require('node:zlib'), original=[], digest=[], cuts=scenes();
 let current=0,last=0;
 const pixels=Buffer.alloc(30000000), seen=new Uint32Array(800*1184), before=new Map();
 let pos=0;
 function save(keys,prev,idx,cut,mode){
  const m=g[idx],sm=mode==='short',guide=sm?cut.path:null,fill=m.type==='fill';
  let path=guide?guide.map(([x,y])=>[x,y,.78]):m.points.map(([x,y,p])=>[x/3,y/3,p]);
  if(!guide&&fill)path.push(path[0]);
  let pts=path.length?along(path,3.2,guide||m.curve).map(([x,y,p])=>[Math.round(x*10)/10,Math.round(y*10)/10,Math.round(p*100)/100]):[];
  let a=pos,prior=-2,run=0,x0=800,y0=1184,x1=-1,y1=-1;
  const count=pts.length,px=pts.map(v=>v[0]),py=pts.map(v=>v[1]);
  for(const i of [...keys].sort((x,y)=>x-y)){
   if(prev(i)===seen[i])continue;
   const x=i%800,y=(i/800)|0;
   x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);
   let best=Infinity,where=0;
   for(let k=0;k<count;k++){
    const dx=x+.5-px[k],dy=y+.5-py[k],dist=dx*dx+dy*dy;
    if(dist<best){where=k;best=dist;}
   }
   const frac=where/Math.max(1,count-1);
   const t=count===0?((x*7+y*13)%91)/100:fill&&!guide?.62*frac+.35*Math.min(1,Math.sqrt(best)/100):guide&&cut.start===47?.4:guide?.79*frac+.21*Math.min(1,Math.sqrt(best)/80):frac;
   if(i!==prior+1||pixels[run]===255){pixels.writeUIntLE(i,pos,3);run=pos+3;pixels[run]=0;pos+=4;}
   prior=i;pixels[run]++;pixels.writeUIntLE(seen[i],pos,3);pixels[pos+3]=Math.min(255,Math.round(t*255));pos+=4;
  }
  const ms=sm?cut.ms:Math.round(105+Math.min(510,pts.length*6));
  return {a,b:pos,index:sm?cut.start:idx,name:cut.title,brush:m.brush,color:m.color,type:m.type,pts,ms,box:[x0,y0,x1-x0+1,y1-y0+1]};
 }
 for(let j=0;j<g.length;j++){
  const m=g[j]; touched.clear();
  while(last<m.end){draw(rgb,strokes[last],last);last++;}
  const old=new Map();
  for(const i of touched){
   const n=3*i, value=Math.round(rgb[n]*255)+256*Math.round(rgb[n+1]*255)+65536*Math.round(rgb[n+2]*255);
   if(value===seen[i])continue;
   if(j){old.set(i,seen[i]);if(!before.has(i))before.set(i,seen[i]);}
   seen[i]=value;
  }
  if(!j)continue;
  const cut=cuts[current],end=(cuts[current+1]?.start||g.length)-1;
  original.push(save(old.keys(),i=>old.get(i),j,cut,'full'));
  if(j===end){
    const info=save(before.keys(),i=>before.get(i),cut.ref,cut,'short');
    info.end=j;
    digest.push(info); current++;before.clear();
  }
 }
 const short=[...digest.filter(x=>x.index<17),...digest.filter(x=>x.index>=169),...digest.filter(x=>x.index>=17&&x.index<169)];
 const data=Buffer.from(JSON.stringify({short,original}));
 const length=Buffer.alloc(4);length.writeUInt32LE(data.length);
 fs.writeFileSync('painting.gz',zlib.gzipSync(Buffer.concat([length,data,pixels.subarray(0,pos)]),{level:9}));
 console.log('bytes',pos,'cues',short.length,'nominal ms',short.reduce((t,x)=>x.ms+t,0),original.reduce((t,x)=>x.ms+t,0));
}
