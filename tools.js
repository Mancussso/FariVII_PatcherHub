(()=>{
const $=id=>document.getElementById(id),{games,names,local}=Hub;
const node=(tag,t,c='')=>{let e=document.createElement(tag);e.className=c;e.textContent=t;return e};
function button(t,f){const b=node('button',t);b.type='button';b.onclick=f;return b}
function persist(k,v){if(!local.write(k,v))$('storageNote').textContent='Memoria locale non disponibile. Esporta il diario prima di uscire.'}
const format=n=>n.toString(16).padStart(8,'0').toUpperCase();
const table=Uint32Array.from({length:256},(_,c)=>{for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c});
let check=0;
$('detect').onchange=async()=>{
 const token=++check,file=$('detect').files[0],r=$('romResult'),bar=$('crcProgress');
 $('routes').replaceChildren();bar.hidden=true;r.textContent='';
 if(!file)return;
 if(!/\.nds$/i.test(file.name)||file.size<512||file.size>536870912){r.textContent='Scegli una ROM Nintendo DS .nds estratta, fino a 512 MiB.';return}
 try{
 let c=-1;bar.hidden=false;bar.value=0;r.textContent='Verifica del file…';
 for(let i=0;i<file.size;i+=2097152){
 const part=new Uint8Array(await file.slice(i,i+2097152).arrayBuffer());
 if(token!==check)return;
 for(let j=0;j<part.length;j++)c=(c>>>8)^table[(c^part[j])&255];
 bar.value=100*(i+part.length)/file.size;
 }
 const code=format((~c)>>>0),ids=['D4427FD1','C180A0E9','69D628E8','D3BD5E56','FE70A62B','544EE567'];
 const idx=ids.indexOf(code),g=games[idx%3];
 r.textContent='CRC32 '+code+' · '+(idx<0?'File non riconosciuto. Le ROM personalizzate hanno un CRC diverso.':names[idx%3]+(idx<3?' · ROM originale compatibile':' · Versione italiana'));
 if(g){
 const link=(t,p)=>{const a=node('a',t,'hub-btn primary');a.href=p;$('routes').append(a)};
 if(idx<3)link('Applica patch',g+'/applica-patch-ios.html');
 if(idx===0)link('Patch + Randomizer',Hub.random+'?patch=1');
 if(idx===3)link('Randomizza',Hub.random);
 link('Apri progetto',g+'/index.html');
 }
 }catch{r.textContent='Lettura non riuscita. Controlla che il file sia disponibile in locale.'}
 finally{if(token===check)bar.hidden=true}
};
const marker='|<--Snip above here to create a raw sav by excluding this DeSmuME savedata footer:',cookie='|-DESMUME SAVE-|';
$('savFile').onchange=async()=>{
 const f=$('savFile').files[0],a=$('converted'),r=$('savResult');
 const alt=$('convertedAlt');r.textContent='';
 for(const link of [a,alt]){link.hidden=true;if(link.hasAttribute('href'))URL.revokeObjectURL(link.href);link.removeAttribute('href')}
 if(!f)return;
 try{
 const raw=[1048576,1048698].includes(f.size)?1048576:524288;const sav=/\.(sav|srm)$/i.test(f.name);
 if(!(sav&&f.size===raw||/\.dsv$/i.test(f.name)&&f.size===raw+marker.length+24+cookie.length))throw Error('Dimensione o estensione non supportata.');
 const b=new Uint8Array(await f.arrayBuffer());if(f!==$('savFile').files[0])return;
 const data=b.subarray(0,raw);
 if(data.every(x=>x===255)||data.every(x=>x===0))throw Error('Il salvataggio sembra vuoto.');
 let out;
 if(sav){
 const meta=new DataView(new ArrayBuffer(24));[raw,raw,raw===1048576?7:6,3,raw,0].forEach((v,i)=>meta.setUint32(4*i,v,true));
 out=new Blob([data,marker,meta,cookie]);
 }else{
 const text=new TextDecoder(),d=new DataView(b.buffer,raw+marker.length);
 if(text.decode(b.subarray(raw,raw+marker.length))!==marker||text.decode(b.slice(-16))!==cookie||d.getUint32(4,true)!==raw||d.getUint32(20,true)!==0)throw Error('Intestazione DeSmuME non riconosciuta.');
 out=new Blob([data]);
 }
 a.href=URL.createObjectURL(out);a.download=f.name.slice(0,-4)+(sav?'.dsv':'.sav');a.textContent='Scarica '+a.download;a.hidden=false;alt.href=URL.createObjectURL(new Blob([data]));alt.download=f.name.slice(0,-4)+(/\.srm$/i.test(f.name)?'.sav':'.srm');alt.textContent='Scarica '+alt.download;alt.hidden=false;r.textContent='Formato riconosciuto · '+(raw===1048576?'1 MiB':'512 KiB')+' di dati.';
 }catch(e){r.textContent=e.message}
};
const types='Normale Lotta Volante Veleno Terra Roccia Coleottero Spettro Acciaio Fuoco Acqua Erba Elettro Psico Ghiaccio Drago Buio Folletto'.split(' ');
const dex=window.hubDex,byId=new Map(dex.map(m=>[m[1],m])),bst=m=>m[3].reduce((a,b)=>a+b,0);
for(const [name] of dex)$('dex').append(new Option(name,name));
let team=local.read('active',[]).filter(n=>byId.has(n)),teams=local.read('teams',[]);
function render(){
 persist('active',team);
 const ms=team.map(n=>byId.get(n)),count=new Set(ms.flatMap(m=>m[2])).size;
 $('teamInfo').textContent=ms.length+'/6 · '+count+' tipi · BST medio '+Math.round(ms.reduce((s,m)=>s+bst(m),0)/(ms.length||1));
 $('members').replaceChildren();$('teams').replaceChildren();
 for(const [name,id,t,v] of ms){
 const card=node('div','','member');card.append(node('b','#'+id+' · '+name),node('p',t.map(i=>types[i]).join(' / ')+' · BST '+v.reduce((a,b)=>a+b,0)),node('p',['PS','Att','Dif','Att. Sp','Dif. Sp','Vel'].map((l,i)=>l+' '+v[i]).join(' · '),'mini'),button('Rimuovi',()=>{team=team.filter(n=>n!==id);render()}));$('members').append(card)
 }
 teams.forEach((v,i)=>$('teams').append(button(v.name,()=>{team=[...v.ids];render()}),button('Elimina '+v.name,()=>{if(confirm('Eliminare questa squadra salvata?')){teams.splice(i,1);persist('teams',teams);render()}})))
}
$('add').onclick=()=>{const m=dex.find(v=>v[0].toLowerCase()===$('member').value.trim().toLowerCase());if(!m||team.includes(m[1])||team.length===6){$('teamInfo').textContent='Seleziona una specie diversa e verifica che ci sia spazio.';return}team.push(m[1]);$('member').value='';render()};
function fill(){
 const tier=+$('tier').value;
 while(team.length<6){
 const picked=team.map(i=>byId.get(i)),seen=new Set(picked.flatMap(m=>m[2])),phys=picked.filter(m=>m[3][1]>m[3][3]).length;
 const scores=dex.filter(m=>!team.includes(m[1])&&(!tier||tier===(bst(m)<=400?1:bst(m)<=520?2:3))).map(m=>[m[1],m[2].filter(t=>seen.has(t)).length*5+Number((phys*2>picked.length)===(m[3][1]>m[3][3]))*2+Math.random()]);
 if(!scores.length)break;
 team.push(scores.sort((a,b)=>a[1]-b[1])[0][0]);
 }render()
}
$('roll').onclick=()=>{team=[];fill()};$('complete').onclick=fill;$('empty').onclick=()=>{team=[];render()};
$('storeTeam').onclick=()=>{let name=$('teamName').value.trim();if(!team.length||!name){$('teamInfo').textContent='Aggiungi almeno un Pokémon e dai un nome alla squadra.';return}teams=teams.filter(v=>v.name!==name);teams.push({name,ids:[...team]});persist('teams',teams);render()};render();
const rules=['single','dupes','perma'],results=[...$('outcome').options].map(x=>x.value);
names.forEach((n,i)=>$('game').add(new Option(n,games[i])));
let diary,key;
function load(){
 key='diary-'+$('game').value;diary=local.read(key,{rows:[],single:true,dupes:true,perma:true});
 rules.forEach(k=>$(k).checked=!!diary[k]);draw()
}
function draw(){
 persist(key,diary);const rows=diary.rows;
 $('runInfo').textContent=rows.length+' incontri · '+rows.filter(r=>r.state==='Squadra').length+'/6 in squadra · '+rows.filter(r=>r.state==='KO').length+' KO';
 $('log').replaceChildren();
 rows.forEach((r,i)=>{
 const box=node('div','','member'),sel=node('select','');
 sel.setAttribute('aria-label','Esito di '+r.mon);
 results.forEach(v=>sel.add(new Option(v,v)));sel.value=r.state;sel.disabled=diary.perma&&r.state==='KO';
 sel.onchange=()=>{if(sel.value==='Squadra'&&rows.filter(x=>x.state==='Squadra').length>=6){sel.value=r.state;$('runInfo').textContent='Squadra al completo.';return}r.state=sel.value;draw()};
 box.append(node('b',r.zone),node('p',r.mon+(r.nick?' · '+r.nick:'')),sel,button('Elimina',()=>{if(confirm('Eliminare questo incontro?')){rows.splice(i,1);draw()}}));$('log').append(box)
 })
}
rules.forEach(k=>$(k).onchange=()=>{diary[k]=$(k).checked;draw()});$('game').onchange=load;load();
$('encounter').onsubmit=e=>{
 e.preventDefault();const zone=$('zone').value.trim(),mon=$('mon').value.trim(),nick=$('nick').value.trim(),state=$('outcome').value,eq=(a,b)=>a.toLowerCase()===b.toLowerCase();
 if(!zone||!mon)return;
 if(diary.single&&diary.rows.some(x=>eq(zone,x.zone)))return $('runInfo').textContent='Zona già registrata.';
 if(diary.dupes&&state!=='Perso'&&diary.rows.some(x=>eq(mon,x.mon)&&x.state!=='Perso'))return $('runInfo').textContent='Specie già catturata.';
 if(state==='Squadra'&&diary.rows.filter(x=>x.state==='Squadra').length>=6)return $('runInfo').textContent='Squadra al completo.';
 diary.rows.unshift({zone,mon,nick,state});e.target.reset();draw()
};
$('backup').onclick=()=>{const a=node('a','');a.href=URL.createObjectURL(new Blob([JSON.stringify({game:$('game').value,diary})],{type:'application/json'}));a.download=key+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)};
$('restore').onclick=()=>$('importRun').click();
$('importRun').onchange=async e=>{try{
 const f=e.target.files[0];if(!f||f.size>1000000)throw Error();
 const {game,diary:d}=JSON.parse(await f.text());
 if(!games.includes(game)||!rules.every(k=>typeof d[k]==='boolean')||!Array.isArray(d.rows)||d.rows.length>1500||!d.rows.every(r=>['zone','mon','nick'].every(k=>typeof r[k]==='string'&&r[k].length<100)&&results.includes(r.state)))throw Error();
 if(confirm('Sostituire il diario di '+names[games.indexOf(game)]+' con il backup?')){$('game').value=game;load();diary=d;rules.forEach(k=>$(k).checked=d[k]);draw()}
 }catch{$('runInfo').textContent='Backup non valido.'}finally{e.target.value=''}};
})();