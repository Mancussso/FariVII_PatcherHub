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
 el('modeLink').textContent='Ho già la ROM italiana →';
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
 const worker=new Worker('../../ios-worker.js?v=1'),estimate=Hub.clock();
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
const lvl=form.elements.level,slider=el('difficulty');
slider.max=lvl.options.length-1;
function reflect(){
 slider.value=lvl.selectedIndex;
 el('difficultyValue').textContent=lvl.selectedOptions[0]?.textContent||'';
 el('summaryText').textContent=el('configSummary').textContent+(blockedList().length?' · Esclusi '+blockedList().map(i=>STARTER_NAMES[i]).join(', '):'');
 el('qrOut').replaceChildren();
}
slider.oninput=()=>{lvl.selectedIndex=+slider.value;lvl.dispatchEvent(new Event('change',{bubbles:true}))};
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


el('nzApply').onclick=()=>{
 const key='diary-'+Hub.games[0],d=Hub.local.read(key,{rows:[]});
 d.single=el('nzSingle').checked;d.dupes=el('nzDupes').checked;d.perma=el('nzPerma').checked;
 el('preset').value='nuzlocke';el('applyPreset').click();
 el('nzMsg').textContent=Hub.local.write(key,d)?'Preset attivo e regole salvate nel diario.':'Preset attivo. Memoria locale non disponibile.';
};
for(const [id,k] of [['nzSingle','single'],['nzDupes','dupes'],['nzPerma','perma']])el(id).checked=Hub.local.read('diary-'+Hub.games[0],{})[k]??true;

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
 const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Rome',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
 function preset(id,text){
  el('preset').value=id;applySettings(PRESETS[id]);el('preset').dispatchEvent(new Event('change',{bubbles:true}));el('dailyText').textContent=text;
 }
 el('dayRun').onclick=()=>{el('seed').value='FariVII-'+today;preset('balanced','Sfida del '+today+' · Balanced Adventure · '+el('seed').value)};
 el('bossRun').onclick=()=>preset('bossrush','Boss competitivi · sei Pokémon e livelli aumentati.');
 el('chaosRun').onclick=()=>preset('chaos','Caos attivo. Controlla il riepilogo prima di procedere.');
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
const params=new URLSearchParams(location.search),daily=params.get('daily');
if(daily){el('dayRun').click();if(/^\d{4}-\d{2}-\d{2}$/.test(daily)){el('seed').value='FariVII-'+daily;el('dailyText').textContent='Balanced Adventure · '+el('seed').value}}
if(params.has('pair')){el('dayRun').click();const x=document.querySelector('[name=pairRun]');x.checked=true;x.dispatchEvent(new Event('change',{bubbles:true}));el('dailyText').textContent='Soul Link · A + B'}
if(location.hash.startsWith('#BB2-')){shareField.value=location.hash.slice(1);el('loadShare').click();el('status').textContent=shareStatus.textContent}
})();