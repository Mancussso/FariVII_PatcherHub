# Boundless Black 2 Randomizer

1. Apri Randomizer.html nel browser e scegli la ROM .nds già tradotta.
2. Attiva le modifiche che vuoi. Lascia spento tutto ciò che vuoi mantenere uguale.
3. Premi «Crea la ROM modificata» e poi «Scarica la ROM (.nds)».
4. Apri il nuovo file nell’emulatore. Conserva la ROM originale e una copia del salvataggio.

## Quali Pokémon puoi incontrare?

- Pokémon selvatici cambia le specie che trovi esplorando una zona.
- Completamente casuale permette di trovare anche Pokémon molto forti fin dall’inizio.
- Bilanciata confronta la somma delle sei statistiche di base. Con ±10% un Pokémon da 300 punti viene sostituito da uno tra 270 e 330 punti. Se manca un’alternativa, può rimanere la stessa specie. In questa modalità i leggendari sono sempre esclusi dalle sostituzioni.
- Incontri fissi cambia alcuni Pokémon che trovi in un luogo preciso. Alcuni eventi della storia restano uguali.
- Escludi i leggendari impedisce che il gioco scelga leggendari, misteriosi e Ultracreature tra le nuove specie. Per esempio, se attivi anche Incontri fissi, al posto di un leggendario in una grotta puoi trovare un Pokémon comune. Il filtro da solo non modifica la ROM.

## Squadre degli allenatori

Attiva “Squadre degli allenatori” e scegli la forza degli avversari. Questa scelta è indipendente dai Pokémon selvatici.

- Completamente casuale mescola le squadre senza limiti di forza. Puoi attivare “Escludi i leggendari” a parte.
- Bilanciata confronta il totale delle sei statistiche di base di ogni Pokémon con quello del suo sostituto. Con ±5%, ±10%, ±15% e ±20%, un totale di 300 punti permette rispettivamente 285–315, 270–330, 255–345 e 240–360 punti. Il filtro esclude leggendari, misteriosi e Ultracreature noti.

Il numero di Pokémon e i livelli di ciascuna squadra restano invariati, salvo il modificatore dei livelli. Se la sola alternativa valida ha mosse ma non ha uno strumento, il nuovo Pokémon mantiene lo strumento del Pokémon sostituito. Le statistiche di base non misurano il vantaggio di tipo, le mosse o le abilità.

## Allenatori · opzioni avanzate

Le dieci opzioni sono raccolte in tre menu. Puoi usarle anche lasciando disattivata la voce “Squadre degli allenatori”. Per esempio, per cambiare solo le palestre scegli “Capipalestra” nel primo menu.

### Palestre, Lega e rivale

- **Tipo casuale.** Scegli Capipalestra, Superquattro o entrambi. Ogni avversario usa una squadra che condivide un tipo e lo mantiene nelle rivincite riconosciute. I Pokémon possono avere anche un secondo tipo.
- **Campionessa casuale.** Cambia tutta la squadra di Iris senza limiti di potenza.
- **Starter del rivale.** Nelle lotte che prevedono uno starter, il rivale mantiene la stessa linea evolutiva. Segue le tappe della storia. Se usi anche gli starter casuali, il rivale riceve una delle nuove scelte. Se la specie non può più evolversi, rimane com’è.

### Regole delle squadre

- Scegli da 1 a 6 Pokémon. Nelle lotte in doppio il minimo è 2, in quelle in triplo e a rotazione è 3. I nuovi membri prendono il livello di un Pokémon della squadra originale.
- Puoi vietare i doppioni, distribuire strumenti casuali e stabilire da quale livello gli allenatori usano solo forme finali. Lo starter del rivale segue la storia anche se hai scelto una soglia più bassa.
- Per lasciare i leggendari solo ai Capipalestra, alla Lega e al rivale, attiva il filtro per le squadre normali e lascia spento “Escludi i leggendari”. Il bilanciamento per statistiche esclude comunque i leggendari dalle sostituzioni bilanciate.
- Tipi delle palestre e della Lega, Campionessa casuale, starter del rivale e forme finali hanno priorità sulla percentuale di bilanciamento. Il filtro dei doppioni distingue le specie, quindi due forme della stessa specie contano come doppione.

### IV ed EV

- **IV** da 0 a 31 per ciascuna delle sei statistiche. Il valore viene applicato alle squadre tramite il parametro di difficoltà e alle tabelle speciali degli allenatori.
- **EV** da 0 a 85 per ciascuna statistica, fino a 510 punti totali. Questa impostazione riguarda soltanto le 57 squadre per cui Boundless 1.1.0 prevede una tabella dedicata.
- Lascia “Originali” per non imporre un valore fisso. Quando cambi la dimensione delle squadre o aggiungi strumenti, il programma ricostruisce l’archivio degli allenatori in una zona libera della copia della ROM. Se non trova spazio sufficiente interrompe la generazione.

Per verificare le dieci regole sulla versione 1.1.0, dalla cartella estratta puoi eseguire anche questo test con Node.js.

    node tests/advanced.cjs "ITA.nds" "DEFINITIVE_RADIANT.nds"


## Come ripetere una partita

Salva le impostazioni e ricarica il file JSON con la stessa ROM e la stessa versione del randomizzatore. Il file contiene le tue scelte e il codice della partita, senza la ROM. I vecchi file con la modalità B possono dare incontri diversi.

## Per chi aggiorna il sito

Nella cartella boundless-black-2 trovi la pagina e il codice JavaScript. Per verificare una nuova ROM esegui questi comandi con Node.js dalla cartella estratta.

    node tests/randomizer.cjs "ITA.nds" "DEFINITIVE_RADIANT.nds"
    node tests/checkbst.cjs "ITA.nds" "DEFINITIVE_RADIANT.nds"

    node tests/trainers.cjs "ITA.nds" "DEFINITIVE_RADIANT.nds"

Il terzo test verifica le squadre, i livelli e le soglie degli allenatori. Il primo test è specifico per la versione 1.1.0. Il secondo controlla le soglie di potenza. Prova anche le nuove versioni in emulatore prima di distribuirle.




## Avvio in emulatore

Apri la ROM dal menu iniziale. I salvataggi rapidi di altre ROM possono conservare la vecchia posizione delle squadre e causare un errore in lotta. Per continuare una partita usa una copia del salvataggio normale (.sav). Per la prima prova è consigliata una nuova partita.

## Novità · Beta 4 e Beta 5

Questa versione aggiunge cinque gruppi di funzioni. Le impostazioni precedenti
restano disponibili: lasciando disattivate le novità si usa il motore originale.

### Starter avanzati

La modalità predefinita a partire dalla Beta 5 include tutte le **1.025 specie** presenti
nel Pokédex di Boundless, da Bulbasaur a Pecharunt. Si possono ottenere
anche evoluzioni, leggendari, misteriosi e Ultracreature. Le forme alternative,
gli slot tecnici e le uova non sono specie separate e non compaiono nella lista.
I nomi provengono dal Pokédex interno della ROM Definitive testata.
Le liste originale e Beta 4 restano selezionabili per riprodurre le precedenti
sequenze di starter con lo stesso seed. I vecchi JSON v2 vengono convertiti
alla lista precedente; il formato nuovo è v3.

- **Escludi leggendari dagli starter:** usa il filtro dei leggendari, misteriosi e Ultracreature noti.
- **Solo Pokémon base:** richiede una specie senza pre-evoluzione nella ROM.
- **Solo linee a tre stadi:** richiede almeno due evoluzioni successive dalla forma base.
- **Starter bilanciati:** il BST più alto è al massimo il 115% del più basso.
- **Scegli manualmente:** scegli tre specie diverse. Devono rispettare i filtri
  selezionati e appartenere alla lista attiva. Per un leggendario, usa la lista
  completa e non attivare i filtri che lo escludono.

### Selvatici · sostituzione globale 1:1 e progressione

Con «Sostituzione globale 1:1», ogni specie originale viene associata a una
sola specie sostitutiva in tutti i percorsi, stagioni e metodi d'incontro.
Le forme della stessa specie condividono la sostituzione, che usa la forma base.
Non è una permutazione biunivoca: specie diverse possono avere lo stesso sostituto.
I livelli restano invariati a meno che tu non scelga un modificatore. Se scegli
anche il bilanciamento, la fascia BST deve valere per tutte le forme originali.

Con «Evoluzioni progressive», gli incontri sotto il livello 20 privilegiano
forme base che possono evolversi; dal 20 al 39 si privilegiano forme base e
intermedie; dal 40 forme finali (incluse specie senza evoluzioni). Si usa il
livello minimo dell'incontro. Con la modalità globale si usa il livello minimo
di tutti gli incontri della specie originale. Il filtro BST ha priorità: se
nessun sostituto soddisfa anche la progressione, viene mantenuto il BST e
l'eccezione compare nel riepilogo. La progressione non cambia le evoluzioni
effettive dei Pokémon.

### Squadre competitive

Funziona anche senza randomizzare le specie. Genera mosse disponibili nel
learnset della specie/forma al livello corrente, dando priorità a potenza,
precisione, STAB, statistiche offensive e copertura di tipi diversi. Assegna
strumenti già osservati nelle squadre della ROM e sceglie uno slot abilità
disponibile, privilegiando alcune sinergie note. Se sono attive statistiche,
abilità o mosse apprese casuali, usa i dati risultanti. La modalità competitiva
ha priorità sugli strumenti casuali. Non è un simulatore competitivo completo:
non ottimizza EV, strategie di squadra, mosse tutor/MT o tutte le abilità.
Puoi impostare gli IV e gli EV con i controlli già presenti.

### Preset

Scegli e applica Classic Randomizer, Balanced Adventure, Nuzlocke Challenge,
Competitive Challenge oppure Absolute Chaos. Il preset sostituisce le opzioni
precedenti ma non cambia il file ROM o il seed. Puoi poi modificarlo a piacere.
I preset sono salvabili in JSON come le altre configurazioni. Nuzlocke Challenge
non impone regole di morte permanente o cattura: quelle si seguono manualmente.

### Test Beta 5

Oltre ai quattro test esistenti, esegui:
 
    node tests/beta4.cjs "DEFINITIVE_RADIANT.nds"
    node tests/starter-list.cjs "DEFINITIVE_RADIANT.nds"
    node tests/ui.cjs

Test automatici eseguiti sulla Definitive Radiant allegata (CRC32 B989C9D1).
Verificano struttura, opzioni e risultati del motore. Non sostituiscono una
partita di prova in emulatore, in particolare la scelta degli starter e le
lotte con squadre competitive. Nessun file ROM o patch è incluso nello ZIP.

## Novità · Beta 6

Le opzioni precedenti restano disponibili. Le novità sono disattivate quando
apri il randomizer senza applicare un preset.

### Selvatici
- «Tutto il Pokédex» estende la scelta a tutte le 1.025 specie.
- «Forme alternative selvatiche» aggiunge le forme già osservate negli incontri
  originali della ROM. Non include tutte le forme temporanee, né aggiunge la
  selezione delle forme agli starter: lo script della valigetta usa soltanto
  l'ID specie.
- «Incontri tematici» privilegia il tipo originale a terra e Acqua in Surf e
  pesca. Se si combina con BST/progressione/Challenge, questi vincoli hanno
  priorità e il riepilogo segnala eventuali temi non rispettati.
- «Quota leggendari» sceglie la categoria rara/non rara con la probabilità
  impostata per ogni associazione. Non è una quota esatta; con 1:1 la
  frequenza osservata può differire. È incompatibile con BST, esclusione dei
  leggendari e Challenge. Il 100% impone solo specie rare note.
- Il tasso di cattura minimo modifica il valore interno (45–255), non la
  percentuale effettiva di cattura.

### Allenatori e boss
- Livelli dei boss separati, dimensione squadra separata e ultimo Pokémon
  scelto per BST massimo. Il modificatore boss sostituisce quello generale.
- Squadre progressive: almeno 2 Pokémon sotto Lv 16, 3 sotto Lv 30, 4 sotto
  Lv 45, 5 sotto Lv 60, 6 dal Lv 60; non riduce le squadre originali e rispetta
  il minimo della modalità di lotta.
- Tipo manuale per ciascuno degli otto Capipalestra (classi riconosciute nella
  ROM); prevale sul tema casuale per la relativa classe.
- «Solo boss competitivi» applica la scelta di mosse, abilità e strumenti
  competitivi soltanto ai Capipalestra, Superquattro e Campionessa, non al rivale.
- Le squadre speciali continuano a usare i propri dati IV/EV; in caso di
  riordinamento dell'ace vengono riordinati anche i relativi slot ausiliari.

### Evoluzioni, mosse e profili
- Evoluzioni complete: modifica gli archi standard mantenendo i metodi, la
  posizione nella catena evolutiva e la curva di crescita del Pokémon di
  origine. L'ordine topologico impedisce nuovi cicli fra specie. Le evoluzioni
  con ID forma codificato restano originali. Se non ci sono alternative valide,
  conserva l'originale e segnala l'eccezione. «BST crescente» privilegia
  evoluzioni con più punti base rispetto all'origine, prima di altre eventuali
  modifiche alle statistiche. Ha priorità sulle sole evoluzioni finali.
- Randomizza separatamente potenza, precisione, PP e tipo delle mosse offensive
  ordinarie; conserva mosse senza danno, danno variabile e precisione speciale
  quando si modificano i rispettivi campi.
- Mossa offensiva e STAB agli starter: introduce una mossa di potenza 20–60
  appresa entro il livello 5, coerente con i tipi risultanti se si attiva STAB.
- Modificatore delle statistiche base (da −25% a +50%, minimo 1 e massimo 255),
  esclusione delle abilità penalizzanti note (Pigrone, Lentoinizio, Sconforto)
  e curva di esperienza uniforme. Sono modifiche adatte a una nuova partita.

### Modalità Challenge
- **Legendary Challenge:** le specie rare note sono le sole consentite per
  starter, incontri selvatici randomizzati e squadre.
- **Monotype Challenge:** scegli un tipo; le specie devono possederlo.
- **Little Cup:** specie base evolvibili, senza leggendari.
- **Boss Rush Challenge:** sei Pokémon per boss, livelli +25%, tipo tematico,
  ace per ultimo e squadre competitive solo per boss.
- Le prime tre modalità non cambiano gli incontri fissi legati alla storia e
  non si combinano con forme finali forzate, temi palestra o starter coerente
  del rivale. Monotype non si combina con tipi casuali. Legendary non si
  combina con filtri anti-leggendari o BST bilanciato.

### Interfaccia e anteprime
- Ricerca per nome nelle scelte manuali; anteprima delle specie selezionate con
  sprite, tipi, BST e abilità di base, letti dalla ROM locale una volta scelta.
  Le anteprime mostrano i dati di partenza, non quelli dopo la randomizzazione.
- Verifica locale di intestazione, dimensione e archivi profilo/sprite prima
  della generazione; validazioni più estese durante la generazione.
- Riepilogo delle opzioni, un preset personalizzato salvabile nel browser
  (se la memoria locale è disponibile) e salvataggio JSON illimitato tramite
  importazione/esportazione. Il JSON v4 accetta anche le configurazioni v2/v3.
- Gli sprite sono letti direttamente dal file locale, non inclusi nello ZIP.

### Limitazioni
La selezione delle forme alternative come starter e gli allenatori shiny
dedicati non sono inclusi: non abbiamo una codifica dei relativi script/flag
verificata. Nessun aggiornamento GitHub è stato effettuato. I test strutturali
non sostituiscono le verifiche di una partita in emulatore.

Test aggiuntivi:

    node tests/beta6.cjs "DEFINITIVE_RADIANT.nds"
    node tests/preview.cjs "DEFINITIVE_RADIANT.nds"

## Novità · Beta 7 (modifiche semplici)

Le nuove impostazioni sono disattivate all'apertura. La selezione delle specie
e le funzioni esistenti della Beta 6 restano disponibili.

- **Filtri per generazione e BST:** scegli una generazione da 1 a 9 e, se
  desiderato, un BST minimo/massimo (100–800, intervalli di 10). Si applicano
  agli starter e ai selvatici/allenatori che hai scelto di randomizzare. Il BST
  si riferisce ai dati originali della specie, prima delle modifiche alle
  statistiche. Le generazioni moderne seguono la specie, non la forma
  regionale. La scelta del rivale coerente e le forme finali forzate per livello
  sono incompatibili con i filtri. Se si combina anche il bilanciamento per
  singolo incontro, potrebbe non esistere alcun sostituto: ampliare la fascia.
  Riferimento per le generazioni del Pokédex nazionale:
  https://pokemondb.net/pokedex/national (gli ID interni sono ricavati dai nomi
  del Pokédex della ROM fornita, che non è in ordine nazionale dalle specie moderne).
- **Limiti livello:** minimi e massimi indipendenti per selvatici e allenatori,
  applicati dopo i modificatori percentuali, incluso il modificatore boss. Se
  lasciati disattivati, non alterano i livelli originali.
- **Variazione livello evoluzione:** ±5 o ±10 livelli, deterministica con il
  seed, da 2 a 100. Solo evoluzioni con un livello specifico (metodo 4);
  le altre condizioni e le specie di destinazione non cambiano. Se attivi
  anche evoluzioni senza scambio, varia il livello delle evoluzioni convertite.
- **MT per tutti:** abilita tutte le 95 MT senza toccare le MN. Ha priorità
  sulla randomizzazione della compatibilità MT.
- **Strumenti senza doppioni:** assegna uno strumento distinto a ogni membro
  della squadra, attingendo a strumenti già osservati nella ROM se necessario.
  Ha priorità sugli altri criteri di assegnazione.
- **Abilità nascoste:** imposta il terzo slot abilità quando è già disponibile
  nel profilo della specie/forma. Non modifica specie senza tale slot; non
  si combina con la randomizzazione delle abilità.
- **Quattro nuovi preset**: Shiny Challenge (1/512, nessuna ulteriore
  randomizzazione), Fully Evolved Challenge (sole specie senza evoluzioni
  successive, incluse specie a stadio unico), Low BST Challenge (BST massimo
  400), Regional Challenge (Generazione 9, modificabile dal filtro).
- **Validazione preliminare**: segnala le combinazioni incompatibili
  immediatamente nel riepilogo, prima di leggere la ROM intera. Le verifiche
  della struttura interna restano attive durante la generazione.
- **Piccola ottimizzazione**: memorizza le liste dei candidati selvatici
  per la stessa fascia BST, senza modificare la sequenza casuale.

Il formato delle impostazioni passa a v5 e accetta i JSON v2, v3 e v4.
Sono escluse volutamente le modifiche più invasive (nuovi flag shiny negli
allenatori, forme starter, generazione BPS, Web Worker, curve evolutive/types
coerenti e modifiche ai gruppi uovo o al sesso). Le modifiche qui incluse
usano campi e strutture già identificati. Tutto resta locale.

Test aggiuntivo:

    node tests/beta7.cjs "DEFINITIVE_RADIANT.nds"
