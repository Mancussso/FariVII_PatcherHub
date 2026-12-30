(()=>{
 const data=[
 ['Quale ROM devo scegliere?','Usa il file .nds originale per il patcher e Boundless Black 2 ITA o EN per il Randomizer. Con Patch + Randomizer seleziona Black 2 originale.'],
 ['Come uso un iPhone o un iPad?','Apri Applica patch in Safari e seleziona il file .nds o .zip. Tieni la pagina aperta, lascia circa 2 GB liberi e tocca Scarica alla fine della verifica.'],
 ['Come conservo la ROM originale?','Dopo il controllo premi Salva ROM originale. Alla prossima visita nello stesso browser ritrovi la copia per quel gioco. Scarica separatamente la ROM italiana. Se cancelli i dati del sito perdi la copia locale.'],
 ['Come recupero un salvataggio?','Fai una copia del file .sav, .dsv o .srm. Mantieni la stessa estensione e assegna alla copia il nome della nuova ROM. Conserva il vecchio file fino a quando hai controllato la partita.'],
 ['Posso giocare offline?','Apri il Centro aggiornamenti online e salva la patch nel browser che userai. Senza connessione usa Applica patch dal Centro aggiornamenti. Cancellare i dati del browser elimina anche le copie locali.'],
 ['Perché il mio seed dà un risultato diverso?','Servono la stessa ROM di partenza, le stesse impostazioni e la stessa versione del Randomizer. Per condividere tutto usa il QR o il codice della configurazione.'],
 ['Come evito gli spoiler?','Nel Randomizer seleziona Anti-spoiler.'],
 ['Come funziona Soul Link?','Genera le due ROM e assegna una copia diversa a ogni giocatore. Nessuna sincronizzazione automatica tra emulatori.'],
 ['Come ricevo gli aggiornamenti?','Apri Novità e attiva le notifiche. La Hub controlla le versioni quando viene aperta o torna in primo piano. Non invia messaggi quando è chiusa.'],
 ['Come installo la Hub?','Su iPhone scegli Condividi e Aggiungi alla schermata Home. Su PC e Android cerca Installa app nel browser.']
 ];
 const list=document.getElementById('questions'),q=document.getElementById('query');
 function show(){list.replaceChildren();for(const [title,answer] of data)if((title+' '+answer).toLowerCase().includes(q.value.toLowerCase().trim())){
 const d=document.createElement('details'),s=document.createElement('summary'),p=document.createElement('p');s.textContent=title;p.textContent=answer;d.open=!!q.value;d.append(s,p);list.append(d)
 }document.getElementById('found').textContent=list.children.length+' risposte'}
 q.oninput=show;show()
})();
