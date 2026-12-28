const fs=require('fs');
const text=p=>fs.readFileSync(p,'utf8');
const source=Object.fromEntries(['card','watercolor','sumi'].map(name=>[name,text('source/'+name+'.fude.js')]));
fs.writeFileSync('../docs/index.html',text('page.html').replace('__LOGO__',fs.readFileSync('source/FudeScript-Shodo.png').toString('base64')).replace('__ENGINE__',()=>text('source/fude.min.js')+'\n/*\n'+text('source/LICENSE')+'\n'+text('source/THIRD-PARTY-LICENSES')+'\n*/').replace('__PAINT__',fs.readFileSync('painting.gz').toString('base64')).replace('__SOURCE__',()=>JSON.stringify(source).replaceAll('<','\\u003c')).replace('__PLAYER__',()=>text('player.js')));
