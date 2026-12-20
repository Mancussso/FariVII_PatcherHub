let installPrompt;
const installButton=document.getElementById('pwaInstall');
const installHelp=document.getElementById('pwaHelp');
const displayMode=matchMedia('(display-mode: standalone)');
function standalone(){return displayMode.matches||navigator.standalone===true;}
function refreshInstall(){installButton.hidden=standalone();if(standalone())installHelp.hidden=true;}
refreshInstall();
if(displayMode.addEventListener)displayMode.addEventListener('change',refreshInstall);
window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();installPrompt=event;});
window.addEventListener('appinstalled',()=>{installButton.hidden=true;installHelp.hidden=true;installPrompt=null;});
async function instructions(){
 const ua=navigator.userAgent;
 const ios=/iPhone|iPad|iPod/i.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 const android=/Android/i.test(ua);
 const mac=/Macintosh|Mac OS X/i.test(ua)&&!ios&&!android;
 const edge=/Edg(?:A|iOS)?\//i.test(ua);
 const opera=/OPR\/|Opera|OPiOS/i.test(ua);
 const samsung=/SamsungBrowser/i.test(ua);
 const firefox=/Firefox|FxiOS/i.test(ua);
 const chrome=/Chrome|CriOS|Chromium/i.test(ua);
 const safari=/Safari/i.test(ua)&&!chrome&&!edge&&!opera&&!firefox&&!samsung;
 let brave=false;try{brave=!!(navigator.brave&&await navigator.brave.isBrave());}catch{}
 if(ios)return safari?'In Safari, premi Condividi → Aggiungi alla schermata Home → Aggiungi. Se compare Apri come app web, attivalo.':'Apri il menu Condividi e cerca Aggiungi alla schermata Home. Se non disponibile, apri questa pagina in Safari e usa Condividi → Aggiungi alla schermata Home.';
 if(android){if(samsung)return 'Apri il menu di Samsung Internet → Aggiungi pagina a → Schermata Home, oppure usa il simbolo di installazione se presente.';if(firefox)return 'Apri il menu di Firefox → Installa oppure Aggiungi alla schermata principale, se disponibile.';return 'Apri il menu di '+(edge?'Edge':opera?'Opera':brave?'Brave':chrome?'Chrome':'del browser')+' e cerca Installa app oppure Aggiungi alla schermata Home. Se non disponibile, prova Chrome.';}
 if(mac&&safari)return 'In Safari su macOS Sonoma o successivo, scegli File → Aggiungi al Dock (oppure Condividi → Aggiungi al Dock).';
 if(edge)return 'Apri il menu di Edge → App → Installa questo sito come app, oppure usa l’icona di installazione nella barra degli indirizzi.';
 if(chrome||brave||opera)return 'Cerca l’icona di installazione nella barra degli indirizzi oppure nel menu del browser (Installa pagina come app). Se non disponibile, prova Chrome o Edge.';
 if(firefox)return 'Cerca un’opzione per installare il sito come app nella barra degli indirizzi o nel menu di Firefox. Se non disponibile nella tua versione, usa Chrome o Edge.';
 return 'Cerca Installa app o Aggiungi alla schermata Home nel menu del browser. Se non disponibile, usa Chrome o Edge, oppure Safari su dispositivi Apple.';
}
installButton.addEventListener('click',async()=>{if(installPrompt){const prompt=installPrompt;installPrompt=null;try{await prompt.prompt();const choice=await prompt.userChoice;if(choice.outcome==='accepted'){installHelp.hidden=true;return;}return;}catch{}}if(!installHelp.hidden){installHelp.hidden=true;return;}document.getElementById('pwaInstructions').textContent=await instructions();installHelp.hidden=false;});
if('serviceWorker' in navigator)navigator.serviceWorker.register(new URL('sw.js',document.currentScript.src)).catch(console.warn);
