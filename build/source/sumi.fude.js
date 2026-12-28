// 墨穂  ‒  筆圧で穂が開き、進むにつれて墨がかすれる書道筆。
// dry = 0 はたっぷり含ませた墨、1 は渇筆。points は [x, y, 筆圧] の列。
const sumi = ({points=[[0,0,.1],[16,14,1],[54,36,.54],[105,22,0]],color='#211f1b',width=32,opacity=1,curve=true,dry=.48}={})=>{
  const path=along({points,step:Math.max(1.6,width*.06),curve});
  const rand=()=>Math.random()-.5;
  const n=Math.min(58, Math.max(9, Math.floor(width*.76)));
  const line=(ps,w,a)=>stroke({brush:'plain',points:ps,width:w,color,opacity:a*opacity,curve:false});
  // 中鋒と淡いにじみ
  const core=path.map(([x,y,p],k)=>{
    const t=k/(path.length-1);
    return [x,y,p*(1-dry*t*t*.88)*(.98+.04*rand())];
  });
  const out=[line(core,width*1.07,.12),line(core,width*.82,.89-dry*.24)];
  // 毛の束の遅れと、筆を抜いたところの飛白
  for(let j=0;j<n;j++){
    const side=2*(j+.5+rand()*.9)/n-1;
    let shake=0;
    const lean=rand()*.12, lag=rand()*.13, ink=Math.random();
    const hair=path.map(([x,y,p,a],k)=>{
      const t=k/(path.length-1);
      const angle=a*Math.PI/180;
      shake=.83*shake+rand()*.021;
      const s=width*(p*(side*.458+lean*t+shake)+side*t*dry*.034);
      const l=width*(p*lag+dry*t*t*lag*1.7);
      const gap=Math.max(.04,1-dry*t*(1.36-ink+rand()*.7));
      return [x-s*Math.sin(angle)+l*Math.cos(angle),y+s*Math.cos(angle)+l*Math.sin(angle),
        Math.min(1,(p**.75+.03)*(.94+.38*rand())*gap)];
    });
    out.push(line(hair,width/n*(1.2+2.1*ink),.54+.45*ink));
  }
  return out;
};
