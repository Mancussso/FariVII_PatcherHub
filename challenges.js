(()=>{
 const $=id=>document.getElementById(id),local=Hub.local;
 const date=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Rome',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
 $('today').textContent='Balanced Adventure · FariVII-'+date;
 $('invite').onclick=async()=>{const link=Hub.url(Hub.random+'?daily='+date);try{await navigator.clipboard.writeText(link);$('copied').textContent='Invito copiato.'}catch{$('copied').textContent=link}};
 let pairs=local.read('pairs',[]);
 const states=['Attivi','Box','KO','Persi'];
 function draw(){
  $('pairs').replaceChildren();$('pairInfo').textContent=pairs.length+' coppie · '+pairs.filter(x=>x.state==='KO').length+' KO';
  pairs.forEach((v,i)=>{
   const card=document.createElement('div');card.className='member';
   const label=document.createElement('b');label.textContent=v.zone+' · '+v.a+' ↔ '+v.b;
   const sel=document.createElement('select');sel.setAttribute('aria-label',v.zone);
   states.forEach(x=>sel.add(new Option(x,x)));sel.value=v.state;
   sel.onchange=()=>{v.state=sel.value;draw()};
   const del=document.createElement('button');del.textContent='Rimuovi';del.onclick=()=>{if(confirm('Rimuovere la coppia?')){pairs.splice(i,1);draw()}};
   card.append(label,sel,del);$('pairs').append(card)
  });
  if(!local.write('pairs',pairs))$('pairInfo').textContent='Memoria non disponibile. Esporta il diario.'
 }
 $('pairForm').onsubmit=e=>{
  e.preventDefault();const zone=$('where').value.trim(),a=$('leftMon').value.trim(),b=$('rightMon').value.trim();
  if(!zone||!a||!b)return;
  if(pairs.some(x=>x.zone.toLowerCase()===zone.toLowerCase())){$('pairInfo').textContent='Zona già registrata.';return}
  pairs.unshift({zone,a,b,state:'Attivi'});e.target.reset();draw()
 };
 $('exportPairs').onclick=()=>{const link=document.createElement('a');link.download='Soul-Link.json';link.href=URL.createObjectURL(new Blob([JSON.stringify(pairs)],{type:'application/json'}));link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000)};
 $('importPairs').onclick=()=>$('readPairs').click();
 $('readPairs').onchange=async e=>{try{const f=e.target.files[0];if(!f||f.size>300000)throw Error();const v=JSON.parse(await f.text());if(!Array.isArray(v)||v.length>1000||!v.every(x=>states.includes(x.state)&&['a','b','zone'].every(k=>typeof x[k]==='string'&&x[k].length<=64)))throw Error();if(confirm('Sostituire il diario Soul Link di questo dispositivo?')){pairs=v;draw()}}catch{$('pairInfo').textContent='Diario non valido.'}finally{e.target.value=''}};
 draw();
 for(const x of local.read('rolls',[])){
  const a=document.createElement('a');a.textContent=new Date(x.at).toLocaleString('it-IT')+' · '+x.seed;a.href=Hub.url(Hub.random+'#'+x.code);a.className='hub-btn';$('runs').append(a)
 }
 if(!$('runs').children.length)$('runs').textContent='Nessuna partita generata in questo browser.'
})();