(()=>{
 const root=new URL('./',document.currentScript.src),url=p=>new URL(p,root).href;
 const games=['boundless-black-2','heartfelt-gold','platinum-reforged'];
 const names=['Boundless Black 2','Heartfelt Gold','Platinum Reforged'];
 const path=location.pathname.slice(root.pathname.length),random=games[0]+'/Randomizer/Randomizer.html';
 const local={read(k,d){try{return JSON.parse(localStorage.getItem('fv3.'+k))??d}catch{return d}},write(k,v){try{localStorage.setItem('fv3.'+k,JSON.stringify(v));return true}catch{return false}}};
 const nav=document.createElement('nav');nav.className='hub-dock';nav.setAttribute('aria-label','Sezioni della Hub');
 const links=[['index.html','Home','M3 11 12 3 21 11V21H15V14H9V21H3Z'],[random,'Randomizer','M3 6H6C11 6 13 18 18 18H21M18 15L21 18 18 21M3 18H6Q8 18 10 15M14 9Q16 6 18 6H21M18 3L21 6 18 9'],['aggiornamenti.html','Novità','M4 10Q4 4 12 4T20 10V15L22 18H2L4 15ZM10 21H14']];
 nav.innerHTML=links.map(([p,t,d])=>'<a href="'+url(p)+'" '+((path||'index.html')===p?'aria-current="page"':'')+'><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>'+t+'</a>').join('');
 document.body.prepend(nav);
const bar=document.createElement('nav');bar.className='fivebar';bar.setAttribute('aria-label','Preferenze e collegamenti');
bar.innerHTML='<a href="'+url('assistenza.html')+'">FAQ e bug</a><button type="button" id="daylight"></button><select id="styleGame" aria-label="Tema grafico"><option value="auto">Tema auto</option><option value="ice">Boundless</option><option value="gold">Heartfelt</option><option value="violet">Platinum</option></select><button id="switchLang" type="button"></button>';
nav.before(bar);
const light=bar.querySelector('#daylight'),styleGame=bar.querySelector('#styleGame'),language=bar.querySelector('#switchLang');
let isLight=local.read('light',false);styleGame.value=local.read('tone','auto');
function paint(){
 document.documentElement.toggleAttribute('data-light',isLight);
 document.documentElement.dataset.tone=styleGame.value==='auto'?(['ice','gold','violet'][games.indexOf(path.split('/')[0])]||'default'):styleGame.value;
 light.textContent=isLight?'☾ Scuro':'☀ Chiaro';
}
light.onclick=()=>{isLight=!isLight;local.write('light',isLight);paint()};
styleGame.onchange=()=>{local.write('tone',styleGame.value);paint()};paint();
if(new URLSearchParams(location.search).get('lang')==='en')local.write('lang','en');const english=local.read('lang','it')==='en';
language.textContent=english?'IT':'EN';language.title=english?'Italiano':'English';
language.onclick=()=>{if(confirm(english?'Reload in Italian? Reselect any files after switching.':'Ricaricare in inglese? Dovrai selezionare di nuovo i file.')){local.write('lang',english?'it':'en');location.reload()}};
if(english){
 document.documentElement.lang='en';
 const t=document.createElement('script');t.src=url('english.js');document.head.append(t);
}
const region=games.find(g=>path.startsWith(g+'/'));
const bases=['Pokémon Black 2','Pokémon HeartGold','Pokémon Platinum'];
const vault=[23668,19594,19596];
function baseLink(i){
 const a=document.createElement('a');
 a.href='https://vimm.net/vault/'+vault[i];a.target='_blank';a.rel='noopener noreferrer';
 a.textContent=bases[i]+' ↗';a.title='Gioco base su Vimm’s Lair';return a
}
const baseNav=document.createElement('nav');baseNav.className='base-games';baseNav.setAttribute('aria-label','Giochi base su Vimm’s Lair');
baseNav.append(region?'Gioco base · ':'Giochi base · ');
for(const [i,g] of games.entries())if(!region||g===region)baseNav.append(baseLink(i));
const holder=document.getElementById('baseGame');
if(holder)holder.append(baseNav);
else if(region){const head=document.querySelector('main header.hero,main header,main .hubbar');if(head)head.after(baseNav);else nav.after(baseNav)}
else{const host=document.querySelector('main');if(host)(host.querySelector('footer')||host).append(baseNav);else nav.after(baseNav)}
function track(el){
 if(!el||!(el instanceof HTMLAnchorElement)||!region||!el.download||!el.href.startsWith('blob:'))return;
 const category=/\.(?:bps|xdelta)$/i.test(el.download)?'patch':/\.nds$/i.test(el.download)?'rom':null;
 if(!category)return;
 const counts=local.read('downloads',{});const k=region+'-'+category;counts[k]=(counts[k]||0)+1;local.write('downloads',counts);
}
document.addEventListener('click',e=>track(e.target.closest?.('a[download]')),true);
const stats=document.getElementById('downloadStats');
if(stats){
 for(const [i,g] of games.entries()){
 const counts=local.read('downloads',{}),row=document.createElement('p');
 row.textContent=names[i]+' · '+(counts[g+'-rom']||0)+' ROM · '+(counts[g+'-patch']||0)+' patch';stats.append(row)
 }
 fetch('https://api.github.com/repos/Mancussso/FariVII_PatcherHub/releases?per_page=100').then(r=>r.json()).then(data=>{
 if(!Array.isArray(data))return;const files=data.flatMap(x=>x.assets||[]).filter(f=>/\.(bps|xdelta)$/i.test(f.name));
 if(files.length)document.getElementById('releaseStats').textContent='Download degli allegati patch nelle ultime 100 release pubbliche di GitHub · '+files.reduce((s,f)=>s+f.download_count,0);
 }).catch(()=>{});
}
const notify=document.getElementById('alerts'),feedback=document.getElementById('alertState');
if(notify){
 const draw=()=>{notify.textContent=local.read('alerts',false)?'Disattiva notifiche':'Attiva notifiche'};
 draw();notify.onclick=async()=>{
 if(local.read('alerts',false)){local.write('alerts',false);feedback.textContent='Notifiche disattivate.';draw();return}
 try{
 if(!('Notification' in window)||!('serviceWorker' in navigator))throw Error();
 const ok=await Notification.requestPermission()==='granted';
 local.write('alerts',ok);feedback.textContent=ok?'Avvisi attivi quando apri o riattivi la Hub.':'Permesso non concesso. Gli avvisi sul sito restano visibili.';draw()
 }catch{feedback.textContent='Notifiche non disponibili qui. Su iPhone prova dalla Hub installata.'}
 };
}

 let install;
 addEventListener('beforeinstallprompt',e=>{if(document.getElementById('installHub')){e.preventDefault();install=e}});
 document.getElementById('installHub')?.addEventListener('click',async()=>{if(install){await install.prompt();install=null}else document.getElementById('installHelp').open=true});
 if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register(url('sw.js'),{scope:root.pathname}).catch(()=>{});
 function clock(){
  let phase='',start=0,previous=0;
  return (label,p)=>{
   const now=performance.now();
   if(label!==phase||p<previous){start=now;phase=label}
   previous=p;
   const eta=Math.ceil((now-start)*(100-p)/p/1000);
   return p>=3&&p<100&&eta>1&&isFinite(eta)?' · circa '+(eta>90?Math.ceil(eta/60)+' min':eta+' s')+' per questa fase':'';
  }
 }
 window.Hub={games,names,url,local,clock,random};
 async function checkUpdates(){
  const data=await fetch(url('patch-index.json'),{cache:'no-store'}).then(r=>r.json());
  const seen=local.read('seen',{}),changed=[];
  games.forEach((g,i)=>{
   const item=Object.values(data[g]||{})[0];if(!item?.sha)return;
   if(seen[g]&&seen[g]!==item.sha)changed.push(names[i]);
   if(!seen[g]||path==='aggiornamenti.html')seen[g]=item.sha;
  });
  local.write('seen',seen);
  if(changed.length){
   const code=changed.map(name=>Object.values(data[games[names.indexOf(name)]])[0].sha).join('.');
   if(local.read('alerts',false)&&local.read('alertCode','')!==code&&window.Notification?.permission==='granted'){
    navigator.serviceWorker.ready.then(sw=>sw.showNotification('FariVII · Nuova patch',{body:changed.join(', '),tag:'hub-patch',icon:url('icon-192.png')})).then(()=>local.write('alertCode',code)).catch(()=>{});
   }
   document.querySelector('.hub-update')?.remove();
   const note=document.createElement('a');note.className='hub-update';note.style.cssText='position:relative;inset:auto;padding:12px;color:#99f2cd;font:600 15px system-ui';note.href=url('aggiornamenti.html');note.textContent='Nuova patch disponibile · '+changed.join(', ')+' →';nav.after(note)
  }
 }
 checkUpdates().catch(()=>{});document.addEventListener("visibilitychange",()=>{if(!document.hidden)checkUpdates().catch(()=>{})});
})();
