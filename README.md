
<p align="center">
  <img src="images/banner.png" alt="Card Bolletta" width="100%">
</p>

<p align="center">
  <a href="https://github.com/hacs/integration"><img src="https://img.shields.io/badge/HACS-Default-41BDF5.svg" alt="HACS Badge"></a>
  <a href="https://github.com/elax46/card-bolletta/releases/latest"><img src="https://img.shields.io/github/v/release/elax46/card-bolletta" alt="GitHub release"></a>
  <a href="https://github.com/elax46/card-bolletta/commits/main"><img src="https://img.shields.io/github/last-commit/elax46/card-bolletta" alt="Last Commit"></a>
  <a href="http://creativecommons.org/licenses/by-nc-sa/4.0/"><img src="https://img.shields.io/badge/License-CC%20BY--NC--SA%204.0-lightgrey.svg" alt="License Badge"></a>
</p>

---

<div align="center">
  <img src="images/logo.svg" alt="Card Bolletta ⚡️🇮🇹" width="120">
  <h1>Card Bolletta⚡️🇮🇹</h1>
  
  **La tua bolletta elettrica, finalmente trasparente e in tempo reale.**
</div>

<br>

Una custom card per **Home Assistant** progettata specificamente per il mercato elettrico italiano. Non limitarti a vedere i kWh: trasforma i consumi in costi reali includendo ogni singola voce della bolletta italiana.

### ✨ Perché usarla?
* **Calcolo Reale:** Include Materia Prima, Perdite di Rete, Oneri di Sistema, Accise, IVA e Canone TV.
* **Supporto Multi-Fascia:** Gestione automatica delle fasce orarie **F1, F2 e F3**.
* **Statistiche Avanzate:** Confronta i dati storici e analizza la ripartizione dei costi tra quota fissa e variabile.
* **Design Flessibile:** Nuovo layout **Ultra-Compact** per dashboard minimaliste e una vista dettagliata per i "power user".
* **Fatturazione Mensile o Bimestrale:** Scegli il periodo di fatturazione del tuo contratto: la card adatta automaticamente costi fissi, canone TV e bonus sociale.

---

## 📸 Screenshots

<p align="center">
  <img src="images/card-main.png" width="45%" alt="Vista Principale Standard">
  <img src="images/card-stats.png" width="45%" alt="Statistiche Dettagliate">
</p>

<p align="center">
  <i>A sinistra la vista principale standard, a destra il dettaglio delle statistiche e della ripartizione costi.</i>
</p>

<p align="center">
  <img src="images/card.gif" width="45%" alt="Preview Scheda Statistiche">
</p>

<p align="center">
  <i>Preview della scheda statistiche</i>
</p>


## 🚀 Funzionalità

* **Editor Visuale Integrato (GUI):** Configura tutto facilmente senza toccare una riga di codice.
* **Tariffe Monorarie e a Fasce:** Supporta sia i contratti a prezzo fisso che quelli indicizzati (PUN) inserendo i relativi sensori.
* **Calcolo Completo:** Tiene conto di Spread, Dispacciamento, Costi di Trasporto, Oneri di Sistema, Accise, PCV, Quota Potenza, IVA e Perdite di Rete.
* **Finestra Statistiche:** Un pop-up integrato che mostra il breakdown completo della bolletta (Imposte, Energia, Trasporto, ecc.) e il confronto con il mese precedente.
* **Auto-rilevamento Mese Precedente:** Legge in automatico l'attributo `last_period` dei tuoi Utility Meter per dirti quanto hai speso il mese scorso.
* **Periodo di Fatturazione Configurabile:** Supporta sia contratti con bolletta **Mensile** che **Bimestrale**, raddoppiando in automatico i costi fissi (PCV, quota potenza, quota fissa rete) e adattando canone TV e bonus sociale quando selezioni il bimestrale.
* **Parametri ARERA automatici:** Dispacciamento, Trasporto, Oneri di Sistema, Quota fissa rete e Costo potenza possono essere aggiornati in automatico ogni mese/trimestre, oppure letti da sensori tuoi. Vedi la sezione [Aggiornamento automatico dei parametri ARERA](#-aggiornamento-automatico-dei-parametri-arera).
* **Consumi da Statistiche (anche esterne):** Oltre a un sensore, il consumo può essere letto dalle statistiche a lungo termine di Home Assistant, comprese quelle **esterne** importate da integrazioni come [Contatore Letture](https://github.com/riccardorossi92/HomeAssistant-Contatore) (dati ufficiali del distributore). Vedi [Consumi da statistiche](#-consumi-da-statistiche-esterne).
* **PCV da Sensore:** Oltre al valore fisso, il costo di Commercializzazione (PCV) può essere letto da un sensore (es. un valore annuale) e "spalmato" automaticamente sul numero di mesi indicato, adattandosi poi al periodo di fatturazione scelto.

---

> [!WARNING]  
> Per una stima accurata dei costi in bolletta, è fondamentale utilizzare sensori di consumo affidabili e inserire le voci di costo nel modo più preciso possibile. Si consiglia di sfruttare la funzione **Valore manuale** per la sorgente di consumo, inserendo i dati dell'ultima bolletta così da calibrare al meglio le singole voci di costo.
---

## 🛠️ Prerequisiti: I sensori Utility Meter e PUN

Per sfruttare la card al massimo delle sue potenzialità (specialmente i dati storici e il confronto con il mese scorso), si consiglia di non usare i consumi totali diretti del dispositivo, ma di creare dei sensori mensili, giornalieri, trimestrali ed annuali tramite l'integrazione ufficiale **Utility Meter** (Contatori) di Home Assistant:

* Vai su *Impostazioni -> Dispositivi e Servizi -> Aiutanti -> Crea Aiutante -> Contatore (Utility Meter)*.
* Crea un sensore con ciclo di azzeramento **Mensile** (questo sarà il tuo sensore principale). Se la tua bolletta è **Bimestrale**, crea invece il sensore con ciclo **Bimestrale** e imposta di conseguenza l'opzione "Periodo di Fatturazione" della card.

Nel caso in cui hai un contratto a prezzo variabile, basata sul PUN, ti consiglio di installare l'integrazione [Prezzi PUN del mese](https://github.com/virtualdj/pun_sensor)

---

## 📦 Installazione

### Metodo 1: Tramite Marketplace

[![Open your Home Assistant instance and open a repository inside the Home Assistant Community Store.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=elax46&repository=card-bolletta)


1. Apri **Marketplace** dalle impostazioni di Home Assistant.
2. Clicca su **Aggiungi dal collegamento**.
3. Incolla l'URL di questo repository `https://github.com/elax46/card-bolletta`.
4. Clicca su **Aggiungi** e poi su **Scarica**.
5. Ricarica la pagina del tuo browser.


### Metodo 2: Installazione Manuale

1. Scarica il file `italy-energy-bill-card.js`.
2. Copia il file nella cartella `/config/www/` del tuo Home Assistant (creala se non esiste).
3. Vai in Home Assistant: **Impostazioni** -> **Plance** -> **Risorse** (clicca sui 3 puntini in alto a destra se non lo vedi).
4. Aggiungi una risorsa con URL: `/local/italy-energy-bill-card.js` e tipo di risorsa: **Modulo JavaScript**.
5. Ricarica la pagina.

## Utilizzo

Il modo più semplice per usare la card è tramite l'interfaccia grafica (Editor Visivo):

1. Vai nella tua Dashboard di Home Assistant e clicca su **Modifica plancia**.
2. Clicca su **Aggiungi scheda**.
3. Scorri fino in fondo (o cerca) e seleziona **Custom: Card Bolletta**.
4. Si aprirà l'interfaccia di configurazione:
   * **Periodo di Fatturazione:** Scegli "Mensile" o "Bimestrale" a seconda del tuo contratto. I valori dei costi fissi vanno sempre inseriti "al mese": se scegli Bimestrale la card li raddoppia da sola.
   * **Sezione 1:** Scegli "Sensore (Reale)" e seleziona il tuo sensore Utility Meter (mensile o bimestrale, coerente con il periodo scelto sopra), oppure "Statistica" e seleziona una statistica di energia (es. quella dell'integrazione Contatore Letture).
   * **Sezione 2, 3, 4, 5:** Compila i campi inserendo i dati del tuo contratto luce (PCV, Spread, Oneri, ecc.). Se hai un costo fisso dell'energia, seleziona "Prezzo Fisso". Se hai il PUN, seleziona "Sensore" e cerca la tua entità del PUN. Anche il costo di **Commercializzazione (PCV)** può essere impostato come valore fisso o letto da un sensore (utile se il tuo fornitore espone un sensore con il costo annuale).
   * **Sezione 6 (Opzionale):** Inserisci qui i tuoi Utility Meter Giornalieri, Settimanali, ecc., se vuoi vederli nel pannello delle statistiche.
5. Clicca su **Salva**.

---

## Opzioni avanzate

Se preferisci l'editor di codice o vuoi copiare/incollare configurazioni preimpostate, ecco come funziona la configurazione YAML.

### Esempio di Configurazione Completa

```yaml
type: custom:italy-energy-bill-card
consumo_entity: sensor.monthly_consumption
periodo_fatturazione: mensile
p1_val: 0.09
quota_fissa_mese: 13.96
title: Costo energia
modo_consumo: ent
consumo_val: 321
perdite_rete: 10
spread: 0.0123
canone_tv: 9
tipo_costo: mono
modo_p1: val
trasporto: 0.018
oneri: 0.0229
accise: 0.0206
pcv: 6.1
modo_pcv: val
pcv_spalma_mesi: 12
fissi_rete: 1.91
contatore_kw: "3"
grid_options:
  rows: auto
  columns: 12
layout: standard
layout_compatto: true
bonus_enabled: true
bonus_valore_giorno: 0.51
```

### Tabella dei Parametri YAML

| Variabile | Descrizione | Default / Opzioni |
|---|---|---|
| `title` | Titolo della card | "Costo Energia" |
| `periodo_fatturazione` | Periodo di fatturazione del contratto | `mensile` o `bimestrale` |
| `modo_consumo` | Origine del consumo principale | `ent` (Sensore), `stat` (Statistica) o `val` (Testuale) |
| `consumo_entity` | Entity ID del consumo (mensile o bimestrale, coerente con `periodo_fatturazione`) | es. `sensor.consumo_mese` |
| `consumo_statistic` | statistic_id della statistica di energia (usato se `modo_consumo: stat`). Può essere una statistica esterna o quella di un sensore con somma cumulativa | es. `contatore_letture:it001e12345678_energia` |
| `tipo_costo` | Tipo di tariffazione | `mono` (Monoraria) o `fasce` (F1/F2/F3) |
| `modo_p1`, `p2`, `p3` | Origine del prezzo (F1, F2, F3 o Mono) | `val` (Fisso) o `ent` (Sensore es. PUN) |
| `p1_ent`, `p1_val` | Entity ID o Valore fisso del prezzo | es. `sensor.pun` o `0.15` |
| `spread` | Spread aggiuntivo del fornitore (€/kWh) | 0 |
| `dispacciamento` | Corrispettivi di dispacciamento e approvvigionamento della capacità (€/kWh), conteggiati nella spesa per la materia energia. Vedi [Dispacciamento](#dispacciamento-e-capacità) | 0 |
| `trasporto`, `oneri`, `accise` | Costi variabili per singolo kWh (€/kWh) | 0 |
| `pcv` | Quota fissa Commercializzazione (€/**mese**, usata solo se `modo_pcv` è `val`; va inserita sempre come costo mensile: se `periodo_fatturazione` è `bimestrale` viene raddoppiata in automatico) | 0 |
| `modo_pcv` | Origine del costo di Commercializzazione (PCV) | `val` (Valore Fisso) o `ent` (Sensore) |
| `pcv_entity` | Entity ID del sensore PCV (usato se `modo_pcv: ent`), tipicamente un valore **annuale** | es. `sensor.pcv_annuale` |
| `pcv_spalma_mesi` | Numero di mesi su cui dividere il valore letto da `pcv_entity` per ottenere il costo mensile (poi adattato al periodo di fatturazione) | 12 |
| `fissi_rete` | Quota fissa Rete/Oneri (€/**mese**, raddoppiata in automatico se bimestrale) | 0 |
| `contatore_kw` | Potenza impegnata del contatore in kW. L'editor propone tutti i livelli ARERA (da 0,5 a 6 kW a passi di 0,5; poi 7, 8, 9, 10, 15, 20, 25, 30); in YAML accetta qualsiasi valore | 3 (es. 3.5) |
| `prezzo_kw` | Costo mensile per kW di potenza impegnata (raddoppiato in automatico se bimestrale) | 1.98 |
| `canone_tv` | Costo mensile canone RAI (valutato mese per mese sui mesi coperti dal periodo, dovuto da Gennaio a Ottobre; i bimestri sono quelli di calendario Gen-Feb, Mar-Apr, ...) | 0 (Imposta 9 può variare nel corso degli anni) |
| `iva` | Aliquota IVA applicata (%) | 10 (o 22) |
| `perdite_rete` | Perdite di rete applicate alla mat. prima (%) | 10 |
| `consumo_giornaliero_entity` | (Opzionale) Storico per le statistiche | es. `sensor.consumo_oggi` |
| `modo_dispacciamento`, `modo_trasporto`, `modo_oneri`, `modo_fissi_rete`, `modo_prezzo_kw` | Origine del valore: `val` (fisso), `ent` (sensore) o `auto` (dati ARERA automatici) | `val` |
| `modo_spread`, `modo_accise` | Origine del valore: `val` (fisso) o `ent` (sensore) | `val` |
| `dispacciamento_entity`, `trasporto_entity`, `oneri_entity`, `fissi_rete_entity`, `prezzo_kw_entity`, `spread_entity`, `accise_entity` | Entity ID del sensore (usato se la relativa `modo_*` è `ent`) | es. `sensor.arera_energy_sc1` |
| `oneri_entity2` | (Opzionale) Secondo sensore per gli oneri: viene **sommato** a `oneri_entity` (utile per ASOS + ARIM) | es. `sensor.arera_arim_sc1` |
| `tipo_utenza` | Tipo di abitazione per i valori `auto`: `residente` (residenza anagrafica) o `non_residente` (diversa dalla residenza). Cambia solo la quota fissa rete. | `residente` |
| `arera_url` | (Avanzato) URL alternativo del JSON dei parametri ARERA usato in modalità `auto` | URL di `data/arera.json` di questo repository |
| `bonus_enabled` | (Opzionale) Bonus Sociale | es. `bonus_enabled: true/false` |
| `bonus_valore_giorno` | (Opzionale) Bonus giornaliero applicato per POD | es. `0.40` per il valore specifico fare riferimento alla tabella sul sito [Arera](https://www.arera.it/consumatori/bonus-sociale/bonus-sociale-per-disagio-economico/a-quanto-ammontano) |

---

## 📊 Consumi da statistiche (esterne)

Alcune integrazioni non creano un sensore di consumo, ma scrivono i dati direttamente nelle **statistiche a lungo termine** di Home Assistant (le stesse usate dalla Dashboard Energia). È il caso di [Contatore Letture](https://github.com/riccardorossi92/HomeAssistant-Contatore), che importa le letture ufficiali del distributore (E-Distribuzione, Areti, Unareti, ...) nella statistica esterna `contatore_letture:<pod>_energia`.

Con `modo_consumo: stat` la card legge la statistica e calcola da sola:

* il consumo del **periodo corrente** (mese, oppure bimestre di calendario Gen-Feb, Mar-Apr, ... se `periodo_fatturazione: bimestrale`);
* il consumo del **periodo precedente**, per il confronto nelle statistiche;
* lo **storico** (ultimo giorno disponibile, settimana, trimestre e anno correnti), senza bisogno di altri Utility Meter. Se nella sezione "Sensori Storici" configuri un sensore, per quel periodo ha la precedenza.

```yaml
type: custom:italy-energy-bill-card
modo_consumo: stat
consumo_statistic: contatore_letture:it001e12345678_energia
periodo_fatturazione: mensile
```

Nell'editor visuale scegli **Statistica** come sorgente consumo: il menu elenca tutte le statistiche di energia con somma cumulativa (prima quelle esterne). Funziona anche con le statistiche di un normale sensore (es. `sensor.consumo_totale` con `state_class: total_increasing`).

> [!NOTE]
> I dati dei distributori arrivano in ritardo (di solito 1-2 giorni, fino a un mese per chi pubblica a mese chiuso): la card mostra sotto il totale la data dell'ultimo dato disponibile. Il bonus sociale continua invece a maturare fino al giorno corrente. La statistica viene riletta ogni 15 minuti.

---

## 🔄 Aggiornamento automatico dei parametri ARERA

Dispacciamento, Trasporto, Oneri di Sistema, Quota fissa rete e Costo potenza sono fissati da ARERA (o ne esiste un valore di riferimento ARERA) e cambiano periodicamente: per ciascuno puoi scegliere nell'editor la **sorgente del valore**.

| Modalità | Descrizione |
|---|---|
| **Valore Fisso** (`val`) | Il numero che inserisci a mano (comportamento storico). |
| **Sensore** (`ent`) | Un sensore di Home Assistant, ad esempio quelli dell'integrazione [Bolletta](https://github.com/Sanji78/bolletta). |
| **Automatico (ARERA)** (`auto`) | La card legge i valori da `data/arera.json`, un file di questo repository aggiornato ogni mese da una GitHub Action. Non serve nessun sensore. |

In ogni modalità, se la sorgente non è disponibile (sensore `unavailable`, dati ARERA non raggiungibili) la card usa il **valore di riserva** inserito a mano.

### Uso con i sensori dell'integrazione Bolletta

| Campo della card | Sensore Bolletta | Unità |
|---|---|---|
| Costo Trasporto (`trasporto`) | `sensor.arera_energy_sc1` | €/kWh |
| Oneri di Sistema (`oneri`) | `sensor.arera_asos_sc1` + `sensor.arera_arim_sc1` (da inserire in `oneri_entity` e `oneri_entity2`) | €/kWh |
| Quota Fissa Rete (`fissi_rete`) | `sensor.arera_fix_quota_transport` | €/mese |
| Costo Potenza (`prezzo_kw`) | `sensor.arera_quota_power` | €/kW/mese |

```yaml
modo_trasporto: ent
trasporto_entity: sensor.arera_energy_sc1
modo_oneri: ent
oneri_entity: sensor.arera_asos_sc1
oneri_entity2: sensor.arera_arim_sc1
modo_fissi_rete: ent
fissi_rete_entity: sensor.arera_fix_quota_transport
modo_prezzo_kw: ent
prezzo_kw_entity: sensor.arera_quota_power
```

> [!NOTE]
> La tabella vale per le abitazioni di residenza: per le non residenti `sensor.arera_fix_quota_transport` non include la quota fissa degli oneri (ASOS), quindi la quota fissa rete risulta più bassa di circa 7,9 €/mese. In quel caso usa la modalità **Automatico (ARERA)** con `tipo_utenza: non_residente`.

> [!NOTE]
> Il valore ARERA del trasporto è il totale e comprende le componenti UC3 e UC6. Se nella tua bolletta compaiono come voci separate, confronta il totale prima di usare il valore automatico, per non contarle due volte.

> [!NOTE]
> Le accise e le perdite di rete esposte dall'integrazione (`sensor.portaleofferte_accisa_tax`, `sensor.portaleofferte_nw_loss_percentage`) potrebbero avere unità diverse da quelle della card (€/kWh e %): controlla il valore prima di usarle. Lo **Spread** è un valore del tuo contratto, non è fissato da ARERA: resta da inserire a mano o da un tuo sensore.

### Modalità automatica

Seleziona **Automatico (ARERA)** e, in sezione 3, il tipo di utenza (residente o no). La card scarica `data/arera.json` (con cache nel browser di 12 ore), usa il periodo del mese corrente oppure l'ultimo disponibile, e ricade sul valore di riserva se i dati non ci sono.

I dati provengono dal file Excel ARERA del servizio a tutela graduale per i clienti domestici non vulnerabili, letto dallo script `scripts/update_arera.py`, licenza MIT). La GitHub Action `update-arera.yml` lo esegue il 5 di ogni mese.

### Dispacciamento e capacità

Nelle offerte del mercato libero (soprattutto quelle indicizzate al PUN) il fornitore aggiunge alla materia energia i **corrispettivi di dispacciamento** e di **approvvigionamento della capacità** (capacity market) che Terna addebita per ogni kWh prelevato. In bolletta compaiono di solito nella *spesa per la materia energia* con diciture come "dispacciamento", "corrispettivo a copertura dei costi di dispacciamento e approvvigionamento della capacità" o con il richiamo agli articoli della regolazione ARERA. Non fanno parte del PUN, quindi un sensore PUN non li comprende.

In modalità **Automatico (ARERA)** la card usa la componente **CDISPD** del servizio a tutele graduali, pubblicata ogni mese da ARERA nello stesso file degli altri parametri. È un valore di riferimento: il tuo fornitore applica i corrispettivi Terna effettivi, che possono differire di poco (per esempio perché li calcola sull'energia comprese le perdite di rete). Il valore cambia molto da un mese all'altro: nel 2026 è andato da circa 0,015 €/kWh in autunno a circa 0,038 €/kWh a luglio.

```yaml
modo_dispacciamento: auto
dispacciamento: 0.015   # valore di riserva
```

> [!WARNING]
> Se il tuo contratto ha un prezzo "tutto compreso" o se hai già incluso il dispacciamento nello **Spread**, lascia `dispacciamento` a 0 (modalità Valore Fisso, il default) per non contarlo due volte.

**Tipo di utenza.** Per le abitazioni diverse dalla residenza anagrafica la quota fissa rete include anche la quota fissa degli oneri di sistema (ASOS), che i residenti non pagano: a ottobre 2026 sono circa 9,84 €/mese contro 1,92 €/mese. Trasporto, oneri in €/kWh, dispacciamento e costo potenza sono uguali per le due categorie.

### Risoluzione problemi

**"Dati ARERA non raggiungibili".** La card sta usando il valore di riserva. Controlla che il file sia raggiungibile aprendo nel browser:
`https://raw.githubusercontent.com/elax46/card-bolletta/main/data/arera.json`
Se usi `arera_url`, deve essere un indirizzo `raw.githubusercontent.com` (non la pagina `github.com/.../blob/...`).

**I valori non si aggiornano.** I dati sono memorizzati nel browser per 12 ore. Per forzare l'aggiornamento apri la console del browser (F12), esegui:

```js
localStorage.removeItem('card-bolletta:arera:v1')
```

e ricarica la pagina con Ctrl+F5.

**Controllare il periodo in uso.** Nell'editor, sotto ogni parametro automatico, compare il valore attuale con il periodo di riferimento (es. `2026-10`). Se il mese corrente non è ancora nei dati, la card usa l'ultimo periodo disponibile.

---

## 💡 Nota sul Calcolo Dinamico (Bonus Sociale e Totale)

La card è progettata per essere **dinamica** e riflettere la spesa reale accumulata fino al momento esatto in cui la consulti. 

A differenza di una bolletta statica, la card aggiorna il calcolo del **Bonus Sociale ARERA** in modalità "pro-rata" (giorno per giorno). Questo evita di vedere un totale falsato all'inizio del mese e permette di monitorare l'andamento della spesa in tempo reale.


### Esempio di calcolo
Se la card mostra un valore che sembra non corrispondere alla semplice sottrazione del bonus mensile intero, è perché sta ragionando sulla maturazione giornaliera:

> **Situazione ipotetica:**
> - **Giorno attuale:** 12 del mese X (quindi 12 giorni di bonus maturati).
> - **Sconto maturato:** $0,51€ \times 12 \text{ giorni} = \mathbf{6,12€}$

Questa logica garantisce che il risparmio cresca proporzionalmente insieme ai tuoi consumi durante tutto l'arco del mese.

> **Nota per la fatturazione Bimestrale:** se imposti `periodo_fatturazione: bimestrale`, la maturazione del bonus (e il confronto con il periodo precedente) viene calcolata sui giorni dell'intero bimestre di calendario (Gen-Feb, Mar-Apr, ...), non sul singolo mese.

> **Nota sul PCV da Sensore:** se `modo_pcv: ent`, il valore letto da `pcv_entity` viene prima diviso per `pcv_spalma_mesi` (per ottenere il costo mensile equivalente) e poi moltiplicato per 2 se `periodo_fatturazione` è `bimestrale`, esattamente come avviene per il PCV inserito manualmente.

## 💻 Sviluppo

Vuoi contribuire al progetto, modificare la grafica o cambiare i calcoli matematici? Ecco come impostare l'ambiente di sviluppo per testare le modifiche in tempo reale (HMR) bypassando i problemi di cache di Home Assistant.

### 1. Prerequisiti
* Installare [Node.js](https://nodejs.org/) e [Vite](https://vite.dev/) sul proprio computer.
* Avere un editor di codice (es. Visual Studio Code).

### 2. Avviare lo Sviluppo in Tempo Reale
1. Nel terminale avvia il server locale di Vite:
   ```bash
   npm run dev
   ```
   *Vite partirà all'indirizzo `http://localhost:3000` (o l'IP del tuo computer sulla rete locale).*

2. Vai nel tuo Home Assistant: *Impostazioni -> Plance -> Risorse*.
3. Aggiungi (o modifica se già presente) la risorsa della card inserendo l'URL del dev server di Vite. Assicurati di usare l'IP di rete del tuo computer se HA gira su un'altra macchina (es. un Raspberry Pi).
   * **URL:** `http://[INDIRIZZO_IP_DEL_TUO_PC]:3000/italy-energy-bill-card.js`
   * **Tipo:** Modulo JavaScript

Ora, ogni volta che modificherai il file `.js` e salverai, Vite re-compilerà istantaneamente il codice e Home Assistant aggiornerà la card sulla plancia senza dover svuotare manualmente la cache ogni volta!

### 3. Build
Una volta completata la fase di sviluppo puoi esegui il comando di build (`npm run build`). Questo genererà la cartella `dist/` con il file `italy-energy-bill-card.js` pronto per essere caricato sulla tua istanza HA