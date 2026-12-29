function romFiles(bytes,u,h,check){
  const root=u(64), fat=u(72), files=new Map();
  function directory(id,path) {
    check(id*8<u(68),'cartella');
    let pos=root+u(root+8*id), index=h(root+8*id+4);
    while(bytes.at(pos)) {
      const tag=bytes.at(pos++), len=tag&127;
      check(pos+len<=root+u(68),'nomi file');
      const name=path+String.fromCharCode(...bytes.subarray(pos,pos+len));
      pos+=len;
      if(tag&128) {
        if(['a','a/0','a/1','a/0/1','a/0/2','a/0/9','a/1/2','a/0/5','a/2','a/2/8','a/0/0','a/2/0'].includes(name))
          directory(h(pos)&4095,name+'/');
        pos+=2;
      } else files.set(name,fat+8*index++);
    }
  }
  directory(0,'');
  return files;
}
async function openRomParts(file,options){
 const parts=[],offsets=new WeakMap();
 let total=0,last;
 function check(ok,label){if(!ok)throw Error('ROM non compatibile · '+label)}
 function part(at,size){
  if(!last||at<last.start||at+size>last.end)last=parts.find(p=>p.start<=at&&at+size<=p.end);
  check(last&&size>=0,'intervallo '+at);
  return last;
 }
 const view={
  getUint32(at){const p=part(at,4);return p.dv.getUint32(at-p.start,true)},
  getUint16(at){const p=part(at,2);return p.dv.getUint16(at-p.start,true)},
  setUint32(at,v){const p=part(at,4);p.dv.setUint32(at-p.start,v,true)}
 };
 const bytes={
  length:file.size,
  at(at){const p=part(at,1);return p.data[at-p.start]},
  subarray(at,end=file.size){const p=part(at,end-at);return p.data.subarray(at-p.start,end-p.start)},
  set(data,at){const p=part(at,data.length);p.data.set(data,at-p.start)}
 };
 async function add(start,size){
  check(start>=0&&size>0&&start+size<=file.size,'dimensione archivio');
  const end=start+size;
  if(parts.some(p=>start>=p.start&&end<=p.end))return;
  check(!parts.some(p=>start<p.end&&end>p.start),'archivi sovrapposti');
  total+=size;check(total<110*1024*1024,'archivi troppo grandi');
  const buf=await file.slice(start,end).arrayBuffer();
  check(buf.byteLength===size,'lettura incompleta');
  offsets.set(buf,start);parts.push({start,end,data:new Uint8Array(buf),dv:new DataView(buf)});
 }
 const u=view.getUint32,h=view.getUint16;
 check(file.size===536870912,'dimensione');
 await add(0,1024);
 check(u(12)===0x45574d49,'Black 2 IMWE');
 for(const field of [64,72])await add(u(field),u(field+4));
 const files=romFiles(bytes,u,h,check);
 const fat=u(72);
 async function loadEntry(entry){
  check(entry>=fat&&entry+8<=fat+u(76),'indice dei file');
  await add(u(entry),u(entry+4)-u(entry));
 }
 const names=['0/1/6','0/1/8','0/1/9','0/2/1','0/5/6','0/9/1','0/9/2','1/2/7','2/8/2'];
 if(options.starters)names.push('0/0/4','2/0/2','0/0/3');
 if(options.tm)names.push('0/0/2');
 for(const name of names)await loadEntry(files.get('a/'+name));
 if(options.tm||+options.shiny)await add(u(32),u(44));
 if(options.starters){
  await add(u(80),u(84));
  let ov=u(80);
  while(ov<u(80)+u(84)&&u(ov)!==316)ov+=32;
  check(ov<u(80)+u(84),'selezione starter');
  await loadEntry(fat+8*u(ov+24));
 }
 const dest=Math.ceil(u(128)/512)*512;
 const tail=file.size-32768;
 const room=Math.min(524288,u(0x1c0)-dest,tail-dest);
 
 await add(tail,32768);
 return {bytes,view,absolute:row=>offsets.get(row.buffer)+row.byteOffset,
  exportParts:()=>parts.sort((a,b)=>a.start-b.start).map(p=>({start:p.start,data:p.data}))};
}
async function readGame(file){
 const buffer=await openRomParts(file,{});
  const view=buffer.view||new DataView(buffer),bytes=buffer.bytes||new Uint8Array(buffer),absolute=buffer.absolute||(row=>row.byteOffset);
  const u = i => view.getUint32(i,true), h = i => view.getUint16(i,true);
  function check(ok, name) {
    if (!ok) throw Error('Formato non riconosciuto ('+name+'). Nessun file generato.');
  }
  check(bytes.length >= 512 && u(12)===0x45574d49,'Black 2 IMWE');
  const fat=u(72),files=romFiles(bytes,u,h,check);
  function archive(name) {
    const entry=files.get('a/'+name);
    check(entry && entry+8<=fat+u(76),name);
    const start=u(entry), end=u(entry+4), table=start+16;
    check(end<=bytes.length && u(start)===0x4352414e && u(table)===0x46415442,name);
    const count=u(table+8), names=table+u(table+4), data=names+u(names+4);
    check(count>0 && count<=65535 && table+12+8*count<=names &&
      u(names)===0x464e5442 && u(data)===0x46494d47 && data+u(data+4)<=end,name);
    let last=0;
    const records=Array.from({length:count},(_,i)=>{
      const a=u(table+12+8*i), b=u(table+16+8*i);
      check(a<=b && b+8<=u(data+4),name);

      return bytes.subarray(data+8+a,data+8+b);
    });
    const ranges=new Set();
    for(const row of [...records].sort((a,b)=>a.byteOffset-b.byteOffset)){
      if(!row.length)continue;
      const key=row.byteOffset+'-'+row.length;
      if(['0/5/6','0/0/4','0/0/2','0/0/3'].includes(name) && ranges.has(key))continue;
      check(row.byteOffset>=last,name+' sovrapposizione');
      last=row.byteOffset+row.length;
      ranges.add(key);
    }
    return records;
  }
  const personal=archive('0/1/6'), wild=archive('1/2/7');
  check(personal.length>=1547 && personal[1].length===76 && wild.length>=219 &&
    wild.every(x=>[232,928].includes(x.length)),'profilo Boundless');
 return {personal,wild,evo:archive('0/1/9'),learn:archive('0/1/8'),move:archive('0/2/1'),trainers:archive('0/9/1'),teams:archive('0/9/2')};
}
function encounters(area,season=0){
 let o=area.length===232?0:season*232,p=o+8;
 return [12,12,12,5,5,5,5].map((n,m)=>{
 const list=[];
 for(let k=0;k<n;k++,p+=4)if(area[o+m]&&area[p+2])list.push([(area[p]+256*area[p+1])&2047,area[p+2],area[p+3]]);
 return list;
 })
}
async function openPreviewRom(file){
  const read=async(off,len)=>{
    if(!Number.isSafeInteger(off)||!Number.isSafeInteger(len)||off<0||len<0||off+len>file.size)throw Error('Limiti ROM');
    return new Uint8Array(await file.slice(off,off+len).arrayBuffer());
  };
  const dv=r=>new DataView(r.buffer,r.byteOffset,r.byteLength);
  const header=dv(await read(0,512));
  if(file.size!==536870912||header.getUint32(12,true)!==0x45574d49)throw Error('Intestazione ROM');
  const fnt=await read(header.getUint32(64,true),header.getUint32(68,true));
  const fat=dv(await read(header.getUint32(72,true),header.getUint32(76,true))),ft=dv(fnt),files=new Map(),seen=new Set();
  function dir(id,prefix){
    if(seen.has(id)||id*8+8>fnt.length)throw Error('FNT');
    seen.add(id);let pos=ft.getUint32(id*8,true),index=ft.getUint16(id*8+4,true);
    while(pos<fnt.length&&fnt[pos]){
      const tag=fnt[pos++],n=tag&127;if(!n||pos+n>fnt.length)throw Error('FNT nome');
      const name=prefix+String.fromCharCode(...fnt.subarray(pos,pos+n));pos+=n;
      if(tag&128){const sub=ft.getUint16(pos,true)&4095;pos+=2;if(['a','a/0','a/0/0','a/0/1'].includes(name))dir(sub,name+'/');}
      else files.set(name,index++);
    }
  }
  dir(0,'');
  async function archive(name){
    const i=files.get(name);if(i===undefined)throw Error('Archivio '+name);
    const start=fat.getUint32(i*8,true),end=fat.getUint32(i*8+4,true),head=dv(await read(start,28));
    if(head.getUint32(0,true)!==0x4352414e||head.getUint32(16,true)!==0x46415442)throw Error('NARC');
    const count=head.getUint32(24,true),tableSize=head.getUint32(20,true),names=start+16+tableSize;
    if(count>65535||tableSize<12+8*count||names>=end)throw Error('NARC tabella');
    const table=dv(await read(start+28,8*count)),nh=dv(await read(names,8)),data=names+nh.getUint32(4,true);
    const dh=dv(await read(data,8));if(nh.getUint32(0,true)!==0x464e5442||dh.getUint32(0,true)!==0x46494d47||data+dh.getUint32(4,true)>end)throw Error('NARC dati');
    return {count,record:async k=>{
      if(!Number.isInteger(k)||k<0||k>=count)throw Error('Record');
      const a=table.getUint32(8*k,true),z=table.getUint32(8*k+4,true);
      if(z<a||z+8>dh.getUint32(4,true))throw Error('Record limiti');
      return read(data+8+a,z-a);
    }};
  }
  const [personal,art]=await Promise.all([archive('a/0/1/6'),archive('a/0/0/4')]);
  const validHeader=a=>a[0]===17&&a[1]===48&&a[2]===18&&a[3]===0;
  if(personal.count<1547||art.count<22000||(await personal.record(1)).length!==76)throw Error('Non è il profilo Boundless');
  const extra=validHeader(await art.record(751*20))?0:validHeader(await art.record(751*20+45))?45:-1;
  if(extra<0)throw Error('Layout sprite');
  return async id=>{
    if(!STARTER_NAMES[id])throw Error('Specie');
    const idx=id*20+(id>=751?extra:0);
    const [p,src,pal]=await Promise.all([personal.record(id),art.record(idx),art.record(idx+18)]);
    if(p.length!==76||!validHeader(src)||pal.length!==72)throw Error('Profilo sprite');
    const out=new Uint8Array(4656);let i=4,j=0;
    while(j<out.length){
      const flags=src[i++];if(i>src.length)throw Error('Sprite incompleto');
      for(let m=128;m&&j<out.length;m>>=1){
        if(i>=src.length)throw Error('Sprite incompleto');
        if(!(flags&m)){out[j++]=src[i++];continue}
        let a=src[i++],len=a>>4;
        if(!len){len=17+(a&15)*16+(src[i]>>4);a=src[i++]}
        else if(len===1){len=273+(a&15)*4096+src[i++]*16+(src[i]>>4);a=src[i++]}
        else len++;
        const d=(a&15)*256+src[i++]+1;
        if(!Number.isFinite(d)||d>j||j+len>out.length)throw Error('Sprite compresso');
        while(len--){out[j]=out[j-d];j++}
      }
    }
    const rgba=new Uint8ClampedArray(96*96*4),pv=dv(pal);
    for(let y=0;y<96;y++)for(let x=0;x<96;x++){
      const n=(Math.floor(y/8)*12+Math.floor(x/8))*64+(y%8)*8+x%8,color=(out[48+(n>>1)]>>((n&1)*4))&15;
      if(!color)continue;
      const rgb=pv.getUint16(40+color*2,true),off=(y*96+x)*4;
      rgba[off]=(rgb&31)*255/31;rgba[off+1]=((rgb>>5)&31)*255/31;rgba[off+2]=((rgb>>10)&31)*255/31;rgba[off+3]=255;
    }
    return {stats:[...p.subarray(0,6)],types:[p[6],p[7]],abilities:[...new Set(p.subarray(24,27))].filter(Boolean),rgba};
  };
}


(async()=>{
'use strict';
const $=id=>document.getElementById(id),{local}=Hub,W='boundless-black-2/Boundless_Black_2_Wiki_ITA/docs/';
const node=(tag,text='',cls='')=>{let x=document.createElement(tag);x.textContent=text;x.className=cls;return x};
const btn=(text,action)=>{const b=node('button',text);b.type='button';b.onclick=action;return b};
const get=async path=>{const r=await fetch(W+path);if(!r.ok)throw Error();return r.json()};
const [db,tr]=await Promise.all([get('data/dex-game.json'),get('i18n/'+(local.read('lang','it')==='en'?'en':'it')+'/dex.json')]);
const mons=db.mons.filter(x=>x.k.endsWith('-0')),types=tr.types;
const byNat=new Map(mons.map(m=>[m.d,parseInt(m.k)])),base=new Map(mons.map(m=>[parseInt(m.k),m]));
const name=id=>tr.pokemon[id+'-0']||'#'+id;
const idOf=s=>Number(mons.find(x=>tr.pokemon[x.k]?.toLowerCase()===s.trim().toLowerCase())?.k.split('-')[0]);
const {zones,evo}=window.atlasData,unique=a=>[...new Set(a)],word=(r,j)=>r[j]+256*r[j+1];
for(const m of mons)$('names').append(new Option(tr.pokemon[m.k],tr.pokemon[m.k]));
let game,portrait,save,saveFile,cart,stamp=0,active,cartKey,progress,hunts;
function profile(id){
 const b=base.get(id);if(!b)throw Error('Scegli una specie dall’elenco.');
 const p=game?.personal[id];
 if(!p)return {...b,t:unique(b.t),a:unique([...b.a,b.h].filter(Boolean))};
 const lv=[],r=game.learn[id];
 for(let i=0;r&&i<r.length-4;i+=4)lv.push([word(r,i+2),word(r,i)]);
 return {s:[p[0],p[1],p[2],p[4],p[5],p[3]],t:unique([p[6],p[7]]),a:unique([p[24],p[25],p[26]].filter(Boolean)),lv}
}
function move(id){const r=game?.move[id];return r?[r[0],r[2],r[3],r[4],r[5]]:db.moves[id]}
function evolution(id){
 if(!game)return db.edges.flatMap(([a,b],i)=>a===id+'-0'?[[parseInt(b),tr.evolutions[i]]]:[]);
 const r=game.evo[id],list=[];
 for(let j=0;r&&j+6<=r.length;j+=6){
 const method=word(r,j),arg=word(r,j+2),next=word(r,j+4)&2047;
 if(!method||!next)continue;
 const why=method===4?'Livello '+arg:evo[method+'-'+arg]||({1:'Amicizia',2:'Amicizia di giorno',3:'Amicizia di notte',5:'Scambio',6:'Scambio con strumento '+arg,8:'Strumento '+arg})[method]||'Metodo '+method+' · parametro '+arg;
 list.push([next,why])
 }
 return list
}
function hide(){
 ++stamp;for(const id of ['monData','evoData','result','analysis','area'])$(id).replaceChildren();
 $('attack').replaceChildren();$('reveal').hidden=!$('blind').checked;
}
$('blind').onchange=()=>{local.write('blind',$('blind').checked);hide();if(!$('blind').checked){show();details();fillMoves()}};
$('blind').checked=local.read('blind',true);
async function show(){
 const token=++stamp,box=$('monData'),id=idOf($('searchMon').value);
 box.replaceChildren();$('evoData').replaceChildren();
 if(!base.has(id)){box.textContent='Scegli una specie dall’elenco.';return}
 const p=profile(id),card=node('div','','member'),stats=['PS','Attacco','Difesa','Att. speciale','Dif. speciale','Velocità'];
 box.append(card);
 card.append(node('h3',name(id)+' · '+p.t.map(i=>types[i]).join(' / ')),node('p','Abilità · '+p.a.map(n=>tr.abilities[n]?.[0]||'#'+n).join(' / ')));
 p.s.forEach((v,i)=>{const bar=node('progress');bar.max=255;bar.value=v;card.append(node('small',stats[i]+' · '+v),bar)});
 const d=node('details');d.append(node('summary','Mosse per livello'),node('p',p.lv.map(([l,m])=>'L'+l+' '+(tr.moves[m]||'#'+m)).join(' · ')));card.append(d);
 if(!$('blind').checked)showEvo();
 if(portrait)try{const p=await portrait(id);if(token!==stamp)return;const c=node('canvas');c.width=c.height=96;c.getContext('2d').putImageData(new ImageData(p.rgba,96,96),0,0);card.prepend(c)}catch{}
}
function showEvo(){
 const id=idOf($('searchMon').value),box=$('evoData');box.replaceChildren();
 if(!base.has(id))return;
 const rows=evolution(id);box.append(node('h3','Evoluzioni di '+name(id)));
 if(!rows.length)box.append(node('p','Nessuna evoluzione registrata.'));
 for(const [to,why] of rows)box.append(btn(name(to)+' · '+why,()=>{$('searchMon').value=name(to);show()}));
}
$('showMon').onclick=show;$('showEvo').onclick=showEvo;$('searchMon').oninput=()=>{$('monData').replaceChildren();$('evoData').replaceChildren();++stamp};
// Type order matches the Boundless personal-data table.
const chart=[
 [[],[5,8],[7]],[[0,5,8,14,16],[2,3,6,13,17],[7]],[[1,6,11],[5,8,12]],[[11,17],[3,4,5,7],[8]],[[3,5,8,9,12],[6,11],[2]],[[2,6,9,14],[1,4,8]],[[11,13,16],[1,2,3,7,8,9,17]],[[7,13],[16],[0]],[[5,14,17],[8,9,10,12]],[[6,8,11,14],[5,9,10,15]],[[4,5,9],[10,11,15]],[[4,5,10],[2,3,6,8,9,11,15]],[[2,10],[11,12,15],[4]],[[1,3],[8,13],[16]],[[2,4,11,15],[8,9,10,14]],[[15],[8],[17]],[[7,13],[1,16,17]],[[1,15,16],[3,8,9]]
];
function mult(at,def){const [up,down,no=[]]=chart[at];return def.reduce((m,t)=>m*(no.includes(t)?0:up.includes(t)?2:down.includes(t)?.5:1),1)}
function fillMoves(){
 const id=idOf($('attacker').value),select=$('attack');select.replaceChildren();if(!base.has(id))return;
 const known=new Set(profile(id).lv.map(x=>x[1]));
 for(const n of unique([...known,...Object.keys(tr.moves).map(Number)])){
 const m=move(n);if(m&&m[0]<18&&[1,2].includes(m[1])&&m[2]>1)select.add(new Option((known.has(n)?'★ ':'')+(tr.moves[n]||'#'+n)+' · '+types[m[0]]+' · '+m[2],n))
 }
}
$('attacker').onchange=fillMoves;$('attack').onfocus=()=>{if(!$('attack').options.length)fillMoves()};
$('calc').onclick=()=>{
 const el=$('result');try{
 if(!$('attack').value)fillMoves();const a=profile(idOf($('attacker').value)),d=profile(idOf($('defender').value)),lv=+$('lv').value,m=move(+$('attack').value);
 if(!Number.isInteger(lv)||lv<1||lv>100||!m)throw Error('Verifica il livello e la mossa.');
 const stat=n=>Math.floor((2*n+31)*lv/100)+5,atk=stat(a.s[m[1]===1?1:3]),def=stat(d.s[m[1]===1?2:4]),hp=stat(d.s[0])+lv+5;
 const dmg=Math.floor(Math.floor((Math.floor(2*lv/5)+2)*m[2]*atk/def)/50)+2;
 const eff=mult(m[0],d.t),stab=a.t.includes(m[0])?1.5:1;
 const hit=p=>eff?Math.max(1,Math.floor(Math.floor(Math.floor(dmg*p/100)*stab)*eff)):0;
 el.textContent=hit(85)+'–'+hit(100)+' PS su '+hp+' ('+(100*hit(85)/hp).toFixed(1)+'–'+(100*hit(100)/hp).toFixed(1)+'%) · efficacia ×'+eff+' · STAB ×'+stab;
 }catch(e){el.textContent=e.message}
};
function analyze(ids){
 const el=$('analysis');el.replaceChildren();ids=ids.filter(n=>base.has(n));if(!ids.length){el.textContent='Aggiungi almeno una specie alla squadra.';return}
 const ps=ids.map(profile),own=unique(ps.flatMap(p=>p.t));el.append(node('h3',ids.map(name).join(' · ')));
 for(const [label,pred] of [['Debolezze condivise',t=>ps.filter(p=>mult(t,p.t)>1).length>=2],['Resistenza o immunità',t=>ps.some(p=>mult(t,p.t)<1)],['Copertura superefficace',t=>own.some(x=>mult(x,[t])>1)],['Tipi senza risposta superefficace',t=>own.every(x=>mult(x,[t])<=1)]]){
 const row=node('p');row.append(node('b',label+' · '),types.filter((_,t)=>pred(t)).join(', ')||'Nessuna');el.append(row)
 }
}
$('fromBuilder').onclick=()=>analyze(local.read('active',[]).map(n=>byNat.get(n)));
$('fromSave').onclick=()=>analyze(save.partyMons.map(m=>m.id));
let zone=0,page=0;
function mapPage(){
 const rail=$('rail');rail.replaceChildren();
 $('prev').disabled=!page;$('next').disabled=page>=Math.floor((zones.length-1)/12);
 zones.slice(page*12,page*12+12).forEach(([n],k)=>{
 const id=page*12+k,b=btn((progress.zones.includes(id)?'✓ ':'')+(id+1)+' · '+n,()=>selectZone(id));
 b.className=id===zone?'selected':'';b.style.order=Math.floor(k/3)*3+(Math.floor(k/3)%2?2-k%3:k%3);rail.append(b)
 })
}
function selectZone(i){zone=i;page=Math.floor(i/12);$('place').value=i;mapPage();$('area').replaceChildren();$('explored').textContent=progress.zones.includes(i)?'Segna da esplorare':'Segna esplorata';if(!$('blind').checked)details()}
zones.forEach(([n],i)=>$('place').add(new Option((i+1)+' · '+n,i)));
$('place').onchange=()=>selectZone(+$('place').value);$('prev').onclick=()=>selectZone((page-1)*12);$('next').onclick=()=>selectZone((page+1)*12);$('reveal').onclick=details;
$('explored').onclick=()=>{progress.zones=progress.zones.includes(zone)?progress.zones.filter(n=>n!==zone):[...progress.zones,zone];draw();selectZone(zone)};
function details(){
 const [n,areas,people,items,methods,tms,index]=zones[zone],box=$('area');
 box.replaceChildren(node('h3',n));
 const labels=['Erba','Erba scura','Erba mossa','Surf','Acqua increspata','Pesca','Pesca speciale'];
 methods.forEach(([m,ids],k)=>{
 const data=game?.wild[index[k]>=0?index[k]:areas.length===1?areas[0]:-1];
 const list=data?unique(Array.from({length:data.length/232},(_,season)=>encounters(data,season)[m].map(([id,l,h])=>name(id)+' L'+l+(h!==l?'–'+h:''))).flat()):ids.map(name);
 box.append(node('b',labels[m]+(data?' · ROM, tutte le stagioni':' · Guida')),node('p',list.join(', ')))
 });
 box.append(node('b','Strumenti e MT · Guida'),node('p',[...items,...tms].filter(Boolean).join(' · ')||'Nessuno elencato'),node('b','Allenatori'));
 if(!people.length)box.append(node('p','Nessuno elencato'));
 for(const [label,ids] of people){
 const line=node('p',label);
 if(game)for(const id of ids){
 const r=game.teams[id],count=game.trainers[id]?.[3];if(!r||!count)continue;
 const team=Array.from({length:count},(_,i)=>{const a=i*r.length/count;return name(word(r,a+4))+' L'+word(r,a+2)});
 line.append(node('small',' · ROM '+team.join(', ')))
 }
 box.append(line)
 }
}
function persist(){if(!local.write('journey-'+active,progress))$('counts').textContent='Memoria non disponibile. I progressi non saranno conservati.'}
function draw(){
 const badges=$('badges');badges.replaceChildren();
 ['Komor','Velia','Artemisio','Camelia','Rafan','Anemone','Aristide','Ciprian',...Array.from({length:8},(_,i)=>'Johto '+(i+1))].forEach((n,i)=>{
 const l=node('label'),c=node('input');c.type='checkbox';c.checked=progress.badges.includes(i);c.onchange=()=>{progress.badges=c.checked?[...progress.badges,i]:progress.badges.filter(x=>x!==i);draw()};l.append(c,' '+n);badges.append(l)
 });
 $('journey').value=progress.zones.length;$('counts').textContent=progress.zones.length+'/161 zone · '+progress.badges.length+'/16 medaglie · '+progress.goals.filter(x=>x.done).length+'/'+progress.goals.length+' obiettivi';
 $('goals').replaceChildren();
 progress.goals.forEach((g,i)=>{const line=node('div','','hub-actions'),l=node('label'),c=node('input');c.type='checkbox';c.checked=g.done;c.onchange=()=>{g.done=c.checked;draw()};l.append(c,' '+g.kind+' · '+g.title);line.append(l,btn('Elimina',()=>{progress.goals.splice(i,1);draw()}));$('goals').append(line)});persist()
}
$('goal').onsubmit=e=>{e.preventDefault();const title=$('goalText').value.trim();if(title){progress.goals.push({title,kind:$('kind').value,done:false});$('goalText').value='';draw()}};
function count(step=0){
 const key=$('target').value.trim().toLowerCase()||'shiny';
 const n=hunts[key]||{tries:0,rate:512};if(step===null)$('rate').value=Number(n.rate)||512;
 const rate=+$('rate').value;if(!Number.isInteger(rate)||rate<1||rate>10000000){$('prob').textContent='Indica un valore intero da 1 a 10 milioni.';return}
 const tries=Math.max(0,(Number(n.tries)||0)+(step||0));
 hunts[key]={tries,rate};local.write('hunt-'+active,hunts);
 $('tries').textContent=tries.toLocaleString('it-IT')+' incontri';$('prob').textContent=(100*(1-Math.pow(1-1/rate,tries))).toFixed(2)+'% di probabilità cumulativa · prossimo incontro 1/'+rate
}
$('target').onchange=()=>count(null);$('rate').onchange=()=>count();$('plus').onclick=()=>count(1);$('ten').onclick=()=>count(10);$('subtract').onclick=()=>count(-1);$('restart').onclick=()=>{if(confirm('Azzerare il contatore di questa specie?'))count(-Number.MAX_SAFE_INTEGER)};
function choose(key,title){
 if(![...$('slot').options].some(o=>o.value===key))$('slot').add(new Option(title,key));
 $('slot').value=key;active=key;progress=local.read('journey-'+key,{zones:[],badges:[],goals:[]});hunts=local.read('hunt-'+key,{});draw();count(null);selectZone(zone)
}
$('slot').onchange=()=>choose($('slot').value);
const stem=n=>n.replace(/\.[^.]+$/,'').toLowerCase();
function linkSave(){
 if(!saveFile)return;
 const key='save-'+stem(saveFile.name);
 if(cart&&stem(cart.name)===stem(saveFile.name)){choose(cartKey,cart.name);$('vaultNote').textContent='Stesso nome della ROM. Profilo associato automaticamente.'}
 else{choose(local.read(key,key),saveFile.name);$('vaultNote').textContent='Seleziona il profilo desiderato prima del backup.';
 if(cart)$('vaultNote').append(btn('Collega alla ROM aperta',()=>{local.write(key,cartKey);choose(cartKey,cart.name);$('vaultNote').textContent='Profilo associato.'}))}
}
$('cart').onchange=async e=>{
 const file=e.target.files[0];if(!file)return;hide();game=null;portrait=null;cart=null;cartKey=null;$('cartMsg').textContent='Lettura degli archivi…';
 try{
 const [data,reader]=await Promise.all([readGame(file),openPreviewRom(file)]);
 if(file!==e.target.files[0])return;
 let hash=2166136261;
 for(const rows of [data.personal,data.wild,data.teams,data.evo,data.move])for(const r of rows)for(const b of r)hash=Math.imul(hash^b,16777619);
 cartKey='bb2-'+(hash>>>0).toString(16);game=data;portrait=reader;cart=file;
 choose(cartKey,file.name);$('cartMsg').textContent='Profilo '+cartKey+' · 1.025 specie · dati della ROM attivi.';linkSave();
 if(!$('blind').checked){show();fillMoves()}
 }catch(e){$('cartMsg').textContent='ROM non compatibile. Usa Boundless 1.1.0 ITA in formato .nds. Dati base ripristinati.'}
};
function card(m){
 const box=node('div','','member');box.append(node('b',(m.shiny?'★ ':'')+name(m.id)+(m.nickname?' · '+m.nickname:'')),node('span','Livello '+(m.level??'—')+' · '+(tr.abilities[m.ability]?.[0]||'Abilità '+m.ability)));
 box.append(node('p',(m.moves||[]).filter(Boolean).map(n=>tr.moves[n]||'#'+n).join(' · ')));return box
}
function drawBox(){
 const i=+$('boxNumber').value,ms=(save.boxMons||[]).filter(m=>m.box===i);$('boxContents').replaceChildren(...ms.map(card));if(!ms.length)$('boxContents').textContent='Nessun Pokémon leggibile in questo box.'
}
$('boxNumber').onchange=drawBox;
async function loadSave(file){
 save=saveFile=null;$('boxLabel').hidden=true;$('party').replaceChildren();$('boxContents').replaceChildren();$('syncSave').disabled=$('fromSave').disabled=$('vault').disabled=true;
 try{
 if(!file||![1048576,1048698].includes(file.size))throw Error();
 const r=BB2SaveReader.read(new Uint8Array(await file.arrayBuffer()),new Set(base.keys()));
 save=r;saveFile=file;
 const time=r.playTime;
 $('profileInfo').replaceChildren(node('h3',r.trainer||'Allenatore'),node('p',[time?time.hours+' h '+time.minutes+' min':'Tempo non disponibile','Unima '+(r.unysBadges??'—')+'/8','Johto '+(r.johtoBadges??'—')+'/8',r.caught.length+' specie catturate'].join(' · ')));
 $('party').replaceChildren(...(r.partyMons||[]).map(card));if(!r.partyRead)$('party').textContent='Squadra non leggibile.';
 $('fromSave').disabled=!r.partyMons?.length;
 $('boxLabel').hidden=!r.boxesRead;$('boxNumber').replaceChildren();
 for(let i=0;i<Math.max(Number(r.boxesRead)||0,...(r.boxMons||[]).map(m=>m.box+1));i++)$('boxNumber').add(new Option((r.boxNames?.[i]||'Box '+(i+1))+' · '+(r.boxMons||[]).filter(m=>m.box===i).length,i));
 if(r.boxesRead)drawBox();$('syncSave').disabled=r.unysBadgeMask==null&&r.johtoBadgeMask==null;$('vault').disabled=false;linkSave()
 }catch{$('profileInfo').textContent='Formato non compatibile. Usa il salvataggio in gioco di Boundless con Pokédex esteso, non uno stato rapido.'}
}
$('sav').onchange=e=>loadSave(e.target.files[0]);
$('syncSave').onclick=()=>{for(const [mask,offset] of [[save.unysBadgeMask,0],[save.johtoBadgeMask,8]])for(let k=0;k<8;k++)if((mask>>k)&1&&!progress.badges.includes(offset+k))progress.badges.push(offset+k);draw()};
function vault(method,...args){
 return new Promise((ok,no)=>{
 const req=indexedDB.open('farivii-saves',1);req.onupgradeneeded=()=>req.result.createObjectStore('backups',{keyPath:'key',autoIncrement:true});req.onerror=()=>no(req.error);
 req.onsuccess=()=>{const db=req.result,tx=db.transaction('backups',method==='getAll'?'readonly':'readwrite'),q=tx.objectStore('backups')[method](...args);tx.oncomplete=()=>{ok(q.result);db.close()};tx.onabort=()=>no(tx.error)}
 })
}
async function copies(){
 const list=$('copies');list.replaceChildren();
 try{for(const rec of (await vault('getAll')).reverse()){
 const box=node('div','','member'),out=btn('Esporta',()=>{const a=node('a');a.href=URL.createObjectURL(rec.data);a.download=rec.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)});
 box.append(node('b',rec.name),node('p',new Date(rec.time).toLocaleString('it-IT')+' · '+rec.version+' · '+rec.profile),btn('Apri copia',async()=>{await loadSave(new File([rec.data],rec.name));choose(rec.profile,rec.profile)}),out,btn('Elimina',async()=>{if(confirm('Eliminare questa copia dal browser?')){await vault('delete',rec.key);copies()}}));list.append(box)
 }}catch{list.textContent='Backup locali non disponibili in questo browser.'}
}
$('vault').onclick=async()=>{try{const f=saveFile;await vault('add',{name:f.name,data:new Blob([await f.arrayBuffer()]),time:Date.now(),version:cart?.name||'Boundless · versione non associata',profile:active});$('vaultNote').textContent='Copia salvata nel browser.';copies()}catch{$('vaultNote').textContent='Spazio insufficiente o memoria locale non disponibile.'}};
choose('base');hide();if(!$('blind').checked){show();fillMoves();details()}copies();
})().catch(err=>{document.getElementById('cartMsg').textContent='Archivio non disponibile. Ricarica la pagina con una connessione attiva.';console.error(err)});
