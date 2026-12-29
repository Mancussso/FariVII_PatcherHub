(()=>{
 const data=[
 ['Quale ROM devo scegliere?','Usa il file .nds originale per il patcher e la versione italiana per il Randomizer. Con Patch + Randomizer seleziona Black 2 originale. Puoi controllare il CRC32 nella pagina Strumenti.'],
 ['Come uso un iPhone o un iPad?','Estrai lo ZIP in File e apri il patcher iOS in Safari. Tieni la pagina aperta, lascia circa 2 GB liberi e tocca Scarica alla fine della verifica.'],
 ['Come recupero un salvataggio?','Fai una copia del file .sav, .dsv o .srm. Mantieni la stessa estensione e assegna alla copia il nome della nuova ROM. Conserva il vecchio file fino a quando hai controllato la partita.'],
 ['Posso giocare offline?','Apri il Centro aggiornamenti online e salva la patch nel browser che userai. Senza connessione usa Applica patch dal Centro aggiornamenti. Cancellare i dati del browser elimina anche le copie locali.'],
 ['Perché il mio seed dà un risultato diverso?','Servono la stessa ROM di partenza, le stesse impostazioni e la stessa versione del Randomizer. Per condividere tutto usa il QR o il codice della configurazione.'],
 ['Come evito gli spoiler?','Nel Randomizer seleziona Anti-spoiler. In Avventura puoi rivelare una zona o una specie alla volta.'],
 ['Come funziona Soul Link?','Genera le due ROM e assegna una copia diversa a ogni giocatore. Registra le coppie nel diario e condividilo tramite Esporta. Nessuna sincronizzazione automatica tra emulatori.'],
 ['Come ricevo gli aggiornamenti?','Apri Novità e attiva le notifiche. La Hub controlla le versioni quando viene aperta o torna in primo piano. Non invia messaggi quando è chiusa.'],
 ['Come installo la Hub?','Su iPhone scegli Condividi e Aggiungi alla schermata Home. Su PC e Android cerca Installa app nel browser.']
 ];
 const list=document.getElementById('questions'),q=document.getElementById('query');
 function show(){list.replaceChildren();for(const [title,answer] of data)if((title+' '+answer).toLowerCase().includes(q.value.toLowerCase().trim())){
 const d=document.createElement('details'),s=document.createElement('summary'),p=document.createElement('p');s.textContent=title;p.textContent=answer;d.open=!!q.value;d.append(s,p);list.append(d)
 }document.getElementById('found').textContent=list.children.length+' risposte'}
 q.oninput=show;show()
})();