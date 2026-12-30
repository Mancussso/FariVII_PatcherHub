const combo=new URLSearchParams(location.search).get('patch')==='1';
let prepared=null,tempDir,prepFile;
async function removeTemp(){
 const old=tempDir;tempDir=null;prepared=null;
 if(old)await navigator.storage.getDirectory().then(d=>d.removeEntry(old,{recursive:true})).catch(()=>{});
}
if(combo){
 const hero=document.querySelector('header.hero');
 hero.querySelector('h1').textContent='Patch + Randomizer';
 hero.querySelector('p').textContent='Scegli la ROM originale e personalizza la partita. Otterrai direttamente Boundless Black 2 DEFINITIVE in italiano con le tue impostazioni.';
 document.getElementById('iosHint').querySelector('p').textContent='Su iPhone e iPad seleziona il file .nds originale dall’app File. Mantieni aperta questa pagina in Safari fino alla fine del download.';
 el('sourceHint').textContent='Seleziona Pokémon Black 2 originale (USA, Europe, CRC32 D4427FD1) in formato .nds. La patch italiana viene applicata prima della randomizzazione. Tieni aperta questa pagina e lascia circa 2 GB liberi.';
 el('run').textContent='Applica patch e randomizza';
 el('modeLink').textContent='Ho già Boundless →';
 el('modeLink').href='Randomizer.html';
 el('modeTitle').textContent='Patch + Randomizer';
 addEventListener('pagehide',e=>{if(!e.persisted)removeTemp()});
}
async function prepareItalian(file){
 if(prepared&&prepFile===file)return prepared;
 await removeTemp();
 const info=PatchCatalog.entry(await PatchCatalog.load(),'def');
 if(info.format!=='bps')throw Error('Patch non compatibile con questa modalità.');
 const root=await navigator.storage?.getDirectory?.().catch(()=>null);
 if(root?.keys)for await(const k of root.keys())if(/^fari-bps-\d+-[a-f0-9]+$/.test(k)&&Date.now()-Number(k.split('-')[2])>86400000)await root.removeEntry(k,{recursive:true}).catch(()=>{});
 const id=root&&'fari-bps-'+Date.now()+'-'+Math.random().toString(16).slice(2);
 tempDir=id;prepFile=file;
 const worker=new Worker('../../patch-worker.js?v=7'),estimate=Hub.clock();
 try{
  const data=await new Promise((resolve,reject)=>{
   worker.onmessage=({data})=>{
    if(data.error)reject(Error(data.error));
    else if(data.done)resolve(data);
    else{el('batchBar').value=data.percent;el('status').textContent=data.label+' · '+data.percent+'%'+estimate(data.label,data.percent)}
   };
   worker.onerror=()=>reject(Error('Patch interrotta. Verifica lo spazio disponibile e riprova.'));
   worker.postMessage({rom:file,id,info,urls:PatchCatalog.targets(info).map(t=>t.url)});
  });
  const result=data.file||await (await (await root.getDirectoryHandle(id)).getFileHandle('result')).getFile();
  prepared=new File([result],info.name.replace(/\.bps$/i,'.nds'),{type:'application/octet-stream'});
  profileReader=await openPreviewRom(prepared);
  el('romCheck').textContent='DEFINITIVE ITA verificata. Puoi riutilizzarla in questa pagina.';
  refreshStarterPreview();
  return prepared;
 }catch(e){await removeTemp();throw e}finally{worker.terminate();el('batchBar').removeAttribute('value')}
}
async function drawResult(log){
 const target=el('resultSprites');target.replaceChildren();
 if(!profileReader)return;
 for(const entry of log.filter(x=>x.startsWith('Starter ')).slice(0,3)){
  const id=Number(entry.split(' → ')[1]);
  try{
   const p=await profileReader(id),c=document.createElement('canvas');
   c.width=c.height=96;c.setAttribute('aria-label',STARTER_NAMES[id]);
   c.getContext('2d').putImageData(new ImageData(p.rgba,96,96),0,0);target.append(c)
  }catch{}
 }
}
function validBlocked(k,v){
 return k==='blocked'&&typeof v==='string'&&v.length<=5200&&(!v||v.split(',').every(i=>/^\d+$/.test(i)&&STARTER_NAMES[i]));
}
const speciesList=Object.entries(STARTER_NAMES).sort((a,b)=>a[1].localeCompare(b[1]));
for(const [id,name] of speciesList)el('blockNames').append(new Option(name,name));
function blockedList(){return el('blocked').value.split(',').filter(Boolean)}
function renderBlocked(){
 el('bans').replaceChildren();
 for(const id of blockedList()){
  const b=document.createElement('button');b.type='button';b.textContent=STARTER_NAMES[id]+' ×';
  b.onclick=()=>{el('blocked').value=blockedList().filter(i=>i!==id).join(',');renderBlocked();el('blocked').dispatchEvent(new Event('change',{bubbles:true}))};
  el('bans').append(b)
 }
}
el('banAdd').onclick=()=>{
 const hit=speciesList.find(([,n])=>n.toLowerCase()===el('banName').value.trim().toLowerCase());
 if(!hit){el('banHint').textContent='Scegli una specie dall’elenco.';return}
 el('blocked').value=[...new Set([...blockedList(),hit[0]])].join(',');
 el('banName').value='';el('banHint').textContent='';renderBlocked();el('blocked').dispatchEvent(new Event('change',{bubbles:true}));
};
function reflect(){
 el('summaryText').textContent=(blockedList().length?' · Esclusi '+blockedList().map(i=>STARTER_NAMES[i]).join(', '):'');
 el('qrOut').replaceChildren();
}

form.addEventListener('change',reflect);
form.elements.familyTypes.addEventListener('change',()=>{if(form.elements.familyTypes.checked)form.elements.types.checked=true});
form.elements.types.addEventListener('change',()=>{if(!form.elements.types.checked)form.elements.familyTypes.checked=false});
el('seed').addEventListener('input',()=>el('qrOut').replaceChildren());
el('newShare').addEventListener('click',()=>el('qrOut').replaceChildren());
el('qrBtn').onclick=()=>{
 const out=el('qrOut');out.replaceChildren();
 try{
  const options=Object.fromEntries(new FormData(form)),seed=el('seed').value.trim();
  if(!seed){out.textContent='Inserisci un seed.';return}
  for(const k in options)if((options[k]==='0'&&k!=='shiny')||options[k]==='')delete options[k];
  const code=encodeConfig(seed,options);const link=new URL('Randomizer.html',location.href);
  link.hash=code;
  const qr=qrcode(0,'L');qr.addData(link.href);qr.make();
  const img=document.createElement('img');img.src=qr.createDataURL(5,20);img.alt='QR della configurazione';img.style='width:100%;max-width:380px;image-rendering:pixelated';out.append(img);
  const a=document.createElement('a');a.href=img.src;a.download='Boundless-QR.gif';a.textContent='Salva QR';a.className='hub-btn';out.append(a)
 }catch{out.textContent='Configurazione troppo lunga per il QR. Usa Copia codice configurazione.'}
};
const favKey='bb2-favorites-1';
function favorites(){try{return JSON.parse(localStorage.getItem(favKey)||'[]')}catch{return []}}
function renderFavorites(){
 el('favList').replaceChildren();
 favorites().forEach(({name,code},i)=>{
  const b=document.createElement('button'),remove=document.createElement('button');
  b.type=remove.type='button';b.textContent=name;remove.textContent='×';remove.setAttribute('aria-label','Elimina '+name);
  b.onclick=()=>{shareField.value=code;el('loadShare').click();el('favMsg').textContent=shareStatus.textContent};
  remove.onclick=()=>{const f=favorites();f.splice(i,1);localStorage.setItem(favKey,JSON.stringify(f));renderFavorites()};
  el('favList').append(b,remove)
 })
}
el('favAdd').onclick=()=>{try{
 const name=el('favName').value.trim();if(!name)throw Error('Inserisci un nome.');
 buildShareCode();const arr=favorites().filter(f=>f.name!==name);arr.push({name,code:shareField.value});
 localStorage.setItem(favKey,JSON.stringify(arr));renderFavorites();el('favMsg').textContent='Preferito salvato con il seed.'
}catch(e){el('favMsg').textContent=e.message}};
renderFavorites();reflect();


;(()=>{
 const bosses={115:'Komor',116:'Velia',113:'Artemisio',112:'Camelia',117:'Rafan',114:'Anemone',118:'Aristide',119:'Ciprian'};
 const key='rolls',rows={};
 for(const n of [115,116,113,112,117,114,118,119]){
  const d=document.createElement('details'),h=document.createElement('summary');h.textContent=bosses[n];d.append(h);
  rows[n]=Array.from({length:6},(_,i)=>{
   const x=document.createElement('input');x.setAttribute('list','blockNames');x.placeholder='Posto '+(i+1);x.setAttribute('aria-label',h.textContent+' '+x.placeholder);
   x.addEventListener('input',()=>{
    const options={};
    for(const [id,ms] of Object.entries(rows)){
     const picks=ms.map(y=>{
      const a=speciesList.find(p=>p[1].toLowerCase()===y.value.trim().toLowerCase());
      y.setCustomValidity(!y.value.trim()||a?'':'Scegli una specie dalla lista.');return a?+a[0]:0
     });
     if(picks.some(Boolean))options[id]=picks;
    }
    el('leaderData').value=Object.keys(options).length?JSON.stringify(options):'';
   });
   d.append(x);return x
  });el('leaders').append(d)
 }
 window.reflectLeaders=value=>{
  const choices=JSON.parse(value||'{}');
  el('leaderData').value=value||'';
  for(const [id,ms] of Object.entries(rows))ms.forEach((y,i)=>{y.value=STARTER_NAMES[choices[id]?.[i]]||'';y.setCustomValidity('')});
 };
 el('blindMode').checked=Hub.local.read('blindRandom',false);
 el('blindMode').onchange=()=>Hub.local.write('blindRandom',el('blindMode').checked);
 function list(){
  const target=el('runHistory');target.replaceChildren();
  for(const entry of Hub.local.read(key,[])){
   const b=document.createElement('button');b.type='button';b.textContent=new Date(entry.at).toLocaleString('it-IT')+' · '+entry.seed;
   b.onclick=()=>{shareField.value=entry.code;el('loadShare').click();el('dailyText').textContent=shareStatus.textContent};
   target.append(b)
  }
  if(!target.children.length)target.textContent='Nessuna partita generata in questo browser.'
 }
 window.rememberRun=(seed,options)=>{
  const code=encodeConfig(seed,options);Hub.local.write(key,[{at:Date.now(),seed,code},...Hub.local.read(key,[]).filter(x=>x.code!==code)].slice(0,20));list()
 };
 el('forgetRuns').onclick=()=>{if(confirm('Eliminare le configurazioni recenti?')){Hub.local.write(key,[]);list()}};
 list();
})();
;(()=>{
if(location.hash.startsWith('#BB2-')){shareField.value=location.hash.slice(1);el('loadShare').click();el('status').textContent=shareStatus.textContent}
})();
;(()=>{
const field=el('findOption'),out=el('found');
const guides={
 balance:'Con ±10%, una specie da 400 punti base può essere sostituita da una con 360–440 punti. Con filtri stretti diminuiscono le scelte.',
 trainerBalance:'Limita la differenza tra la somma delle statistiche base della specie originale e quella nuova. Una percentuale bassa conserva meglio la difficoltà.',
 wildLegend:'Regola la frequenza dei leggendari tra le sostituzioni. La percentuale non garantisce incontri in ogni zona.',
 shiny:'1/64 è più frequente di 1/512. Ogni incontro è indipendente e non esiste un numero di tentativi garantito.',
 level:'Con +20% un avversario di livello 30 passa al 36. I limiti minimo e massimo si applicano alla fine.',
 wildLevel:'Applica la percentuale ai livelli degli incontri selvatici. Per esempio, +10% porta il livello 20 a 22.',
 bstMin:'Il BST è la somma delle sei statistiche base. Alzando il minimo escludi le specie più deboli.',
 bstMax:'Un tetto basso esclude le specie con statistiche base elevate. Lascia margine se usi altri filtri.',
 bossSize:'Scegli quante posizioni assegnare alle squadre dei boss. Le lotte multiple possono richiedere un numero minimo.',
 ivs:'Gli IV sono valori individuali da 0 a 31. Valori più alti aumentano le statistiche a parità di livello.',
 evs:'Gli EV rappresentano l’allenamento. Aumentarli rafforza gli avversari senza cambiare specie o livello.',
 catchMin:'Alza il valore di cattura delle specie sotto la soglia. Un numero maggiore facilita la cattura senza garantirla.',
 evoLevel:'Sposta casualmente la soglia delle evoluzioni per livello. Con ±5, una soglia di 30 può diventare da 25 a 35.'
};
const rows=[];
for(const x of form.querySelectorAll('input[name],select[name]')){
 if(x.type==='hidden'||x.hidden)continue;
 const l=x.closest('label');if(!l)continue;
 const c=l.cloneNode(true);c.querySelectorAll('small,select,input').forEach(n=>n.remove());
 const title=c.textContent.trim()||x.name;
 let hint=l.querySelector('small')||(l.nextElementSibling?.matches('small,p')?l.nextElementSibling:null);
 const extra=guides[x.name]||(/^starterPick/.test(x.name)?'Scegli la specie da mostrare in questa posizione nella valigetta.':/^gymType/.test(x.name)?'Scegli il tipo della palestra. Le specie impostate manualmente hanno precedenza.':'');
 if(!hint&&extra){hint=document.createElement('small');l.after(hint);hint.textContent=extra}
 if(hint){hint.id ||= 'note-'+x.name;x.setAttribute('aria-describedby',hint.id)}
 rows.push({title,l,x,detail:hint?.textContent||extra})
}
function norm(s){return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')}
field.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();out.querySelector('button')?.click()}};
field.oninput=()=>{
 out.replaceChildren();let v=norm(field.value.trim());if(!v)return;
 const matches=rows.filter(r=>norm(r.title+' '+r.detail).includes(v)).sort((a,b)=>Number(norm(b.title).includes(v))-Number(norm(a.title).includes(v)));
 if(!matches.length)out.textContent='Nessuna opzione trovata. Prova con un altro termine.';
 for(const r of matches.slice(0,10)){
 const b=document.createElement('button');b.type='button';b.textContent=r.title;
 b.onclick=()=>{for(let p=r.l.parentElement;p&&p!==form;p=p.parentElement){if(p.tagName==='DETAILS')p.open=true}
 if(r.l.closest('[hidden]')||r.x.disabled){out.textContent='Opzione dipendente. Attiva prima la relativa modifica principale. Per scegliere gli starter abilita Pokémon iniziali e la selezione manuale.';return}
 field.value='';out.replaceChildren();r.l.classList.add('located');r.l.scrollIntoView({block:'center'});r.x.focus({preventScroll:true});setTimeout(()=>r.l.classList.remove('located'),2600)};
 out.append(b)}
};
})();
