import { LitElement, html, css } from 'lit';
import { AreraStore, AUTO_PARAMS, DEFAULT_ARERA_URL, getAutoValue } from './arera-data.js';
import { fetchStatisticSummary, listEnergyStatistics, STAT_REFRESH_MS, periodBounds } from './statistics.js';

// Livelli di potenza impegnata per i clienti domestici (ARERA):
// da 0,5 a 6 kW a passi di 0,5 kW, da 6 a 10 kW a passi di 1 kW, poi 15, 20, 25 e 30 kW.
const POTENZE_KW = [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6, 7, 8, 9, 10, 15, 20, 25, 30];

// --- EDITOR DELLA CARD (GUI) ---
class ItalyEnergyBillCardEditor extends LitElement {
  static get properties() {
    return {
      hass: { type: Object },
      _config: { type: Object }
    };
  }

  setConfig(config) { this._config = config; }

  _valueChanged(ev) {
    if (!this._config || !this.hass) return;
    const target = ev.target;
    const configValue = target.configValue;
    if (!configValue) return;

    let value = (ev.detail && ev.detail.value !== undefined) ? ev.detail.value : target.value;
    
    if (target.tagName === 'HA-SWITCH') {
      value = target.checked;
    } else if (target.type === 'number') { 
      value = value !== '' ? parseFloat(value) : 0; 
    }

    const newConfig = { ...this._config };
    newConfig[configValue] = value;
    this._config = newConfig;
    this.requestUpdate();

    const event = new CustomEvent("config-changed", {
      detail: { config: newConfig }, bubbles: true, composed: true
    });
    this.dispatchEvent(event);
  }

  render() {
    if (!this.hass || !this._config) return html``;
    const tipo = this._config.tipo_costo || 'mono';
    const modoConsumo = this._config.modo_consumo || 'ent';
    const periodoFatturazione = this._config.periodo_fatturazione || 'mensile';
    const modoPcv = this._config.modo_pcv || 'val';

    return html`
      <div class="card-config">
        <div class="row" style="align-items: center; justify-content: space-between; margin-bottom: 15px;">
          <div class="label" style="margin:0;">Modalità Compatta</div>
          <ha-switch .checked="${this._config.layout_compatto}" .configValue="${"layout_compatto"}" @change="${this._valueChanged}"></ha-switch>
        </div>

        <div class="label">Titolo Card</div>
        <input type="text" .value="${this._config.title || ''}" .configValue="${"title"}" @input="${this._valueChanged}" class="styled-input">

        <div class="label">Periodo di Fatturazione</div>
        <select .value="${periodoFatturazione}" .configValue="${"periodo_fatturazione"}" @change="${this._valueChanged}" class="styled-select" style="margin-bottom: 10px;">
          <option value="mensile">Mensile</option>
          <option value="bimestrale">Bimestrale</option>
        </select>

        <div class="section">1. Consumo Principale (${periodoFatturazione === 'bimestrale' ? 'Bimestrale' : 'Mensile'})</div>
        <div class="label">Sorgente Consumo</div>
        <select .value="${modoConsumo}" .configValue="${"modo_consumo"}" @change="${this._valueChanged}" class="styled-select small" style="margin-bottom: 10px;">
          <option value="ent">Sensore (Reale)</option>
          <option value="stat">Statistica (es. Contatore Letture)</option>
          <option value="val">Valore Manuale (Test)</option>
        </select>

        ${modoConsumo === 'stat' ? this._renderStatisticEditor(periodoFatturazione) : modoConsumo === 'ent' ? html`
          <ha-entity-picker label="Sensore Consumo ${periodoFatturazione === 'bimestrale' ? 'Bimestrale' : 'Mensile'} (kWh)" .hass="${this.hass}" .value="${this._config.consumo_entity}" .configValue=${"consumo_entity"} @value-changed="${this._valueChanged}"></ha-entity-picker>
          ${periodoFatturazione === 'bimestrale' ? html`<div class="hint" style="font-size:0.75rem; color: var(--secondary-text-color); margin: -6px 0 10px;">Suggerimento: usa un sensore Utility Meter con ciclo di azzeramento Bimestrale per allineare i dati storici.</div>` : ''}
        ` : html`
          <div class="label">Consumo Fittizio (kWh)</div>
          <input type="number" step="0.1" .value="${this._config.consumo_val !== undefined ? this._config.consumo_val : 0}" .configValue="${"consumo_val"}" @input="${this._valueChanged}" class="styled-input">
        `}

        <div class="section">2. Materia Prima</div>
        <div class="label">Tipo Tariffa</div>
        <select .value="${tipo}" .configValue="${"tipo_costo"}" @change="${this._valueChanged}" class="styled-select" style="margin-bottom: 10px;">
          <option value="mono">Monoraria</option>
          <option value="fasce">A Fasce (F1, F2, F3)</option>
        </select>

        ${tipo === 'mono' ? this._renderPriceEditor(1, 'Prezzo Materia Prima (€/kWh)') : html`
          ${this._renderPriceEditor(1, 'Fascia F1 (€/kWh)')}
          ${this._renderPriceEditor(2, 'Fascia F2 (€/kWh)')}
          ${this._renderPriceEditor(3, 'Fascia F3 (€/kWh)')}
        `}

        <div class="section">3. Costi Variabili Extra (€/kWh)</div>
        ${this._renderParamEditor('spread', 'Spread Energia', { unit: '€/kWh', step: 0.0001 })}
        ${this._renderParamEditor('dispacciamento', 'Dispacciamento e Capacità', { unit: '€/kWh', step: 0.0001, auto: true, hint: 'Corrispettivi di dispacciamento e approvvigionamento della capacità (in bolletta nella spesa per la materia energia). Il valore automatico è la componente CDISPD ARERA. Lascia 0 se il tuo fornitore li include già nel prezzo o nello spread.' })}
        ${this._renderParamEditor('trasporto', 'Costo Trasporto', { unit: '€/kWh', step: 0.0001, auto: true })}
        ${this._renderParamEditor('oneri', 'Oneri di Sistema (ASOS + ARIM)', { unit: '€/kWh', step: 0.0001, auto: true, second: 'ARIM' })}
        ${this._renderParamEditor('accise', 'Accise', { unit: '€/kWh', step: 0.0001 })}
        ${this._renderAutoSettings()}

        <div class="section">4. Costi Fissi Mensili (€/mese)</div>
        ${periodoFatturazione === 'bimestrale' ? html`<div class="hint" style="font-size:0.75rem; color: var(--secondary-text-color); margin: -5px 0 10px;">Inserisci i valori come costo <b>al mese</b>: la card li raddoppia automaticamente per il bimestre.</div>` : ''}

        <div class="price-box">
          <div class="label" style="margin-bottom: 5px;">Commercializzazione (PCV)</div>
          <select .value="${modoPcv}" .configValue="${"modo_pcv"}" @change="${this._valueChanged}" class="styled-select small">
            <option value="val">Valore Fisso (€/mese)</option><option value="ent">Sensore (es. PCV Annuale)</option>
          </select>
          ${modoPcv === 'ent' ? html`
            <ha-entity-picker style="margin-top: 5px;" label="Sensore PCV" .hass="${this.hass}" .value="${this._config.pcv_entity}" .configValue=${"pcv_entity"} @value-changed="${this._valueChanged}"></ha-entity-picker>
            <div class="label" style="margin-top: 5px;">Spalma il costo del sensore su quanti mesi?</div>
            <input type="number" step="1" min="1" .value="${this._config.pcv_spalma_mesi !== undefined ? this._config.pcv_spalma_mesi : 12}" .configValue="${"pcv_spalma_mesi"}" @input="${this._valueChanged}" class="styled-input small">
            <div class="hint" style="font-size:0.75rem; color: var(--secondary-text-color); margin-top: 5px;">Il valore letto dal sensore viene diviso per i mesi indicati (di norma 12, dato che il PCV è tipicamente un costo annuale) per ottenere il costo mensile, poi adattato al periodo di fatturazione scelto sopra.</div>
          ` : html`<input type="number" step="0.01" .value="${this._config.pcv !== undefined ? this._config.pcv : 0}" .configValue="${"pcv"}" @input="${this._valueChanged}" class="styled-input small" style="margin-top: 5px;">`}
        </div>

        ${this._renderParamEditor('fissi_rete', 'Quota Fissa Rete/Oneri', { unit: '€/mese', step: 0.01, auto: true })}
        <div class="label">Potenza Contatore (kW)</div>
        <select .configValue="${"contatore_kw"}" @change="${this._valueChanged}" class="styled-select" style="margin-bottom: 10px;">
          ${this._opzioniPotenza().map((kw) => html`<option value="${kw}" ?selected="${kw === (parseFloat(this._config.contatore_kw) || 3)}">${String(kw).replace('.', ',')} kW</option>`)}
        </select>
        ${this._renderParamEditor('prezzo_kw', 'Costo Potenza', { unit: '€/kW/mese', step: 0.01, auto: true, fallback: 1.98 })}
        <div class="row" style="margin-top: 10px;">
          <div style="flex:1;"><div class="label">Canone TV/mese (Gen-Ott)</div><input type="number" step="0.01" .value="${this._config.canone_tv !== undefined ? this._config.canone_tv : 0}" .configValue="${"canone_tv"}" @input="${this._valueChanged}" class="styled-input"></div>
          <div style="flex:1;"></div>
        </div>

        <div class="section">5. Imposte e Perdite</div>
        <div class="row">
          <div style="flex:1;">
            <div class="label">IVA (%)</div>
            <select .value="${this._config.iva || 10}" .configValue="${"iva"}" @change="${this._valueChanged}" class="styled-select">
              <option value="10">IVA 10% (Domestico)</option><option value="22">IVA 22% (Altri Usi)</option>
            </select>
          </div>
          <div style="flex:1;"><div class="label">Perdite Rete (%)</div><input type="number" .value="${this._config.perdite_rete !== undefined ? this._config.perdite_rete : 10}" .configValue="${"perdite_rete"}" @input="${this._valueChanged}" class="styled-input"></div>
        </div>

        <div class="section">6. Bonus Sociale ARERA</div>
        <div class="row" style="align-items: center; justify-content: space-between; margin-bottom: 10px;">
          <div class="label" style="margin:0;">Abilita Bonus</div>
          <ha-switch .checked="${this._config.bonus_enabled}" .configValue="${"bonus_enabled"}" @change="${this._valueChanged}"></ha-switch>
        </div>
        ${this._config.bonus_enabled ? html`
          <div class="label">Valore Giornaliero Sconto (€/giorno)</div>
          <input type="number" step="0.0001" .value="${this._config.bonus_valore_giorno !== undefined ? this._config.bonus_valore_giorno : 0}" .configValue="${"bonus_valore_giorno"}" @input="${this._valueChanged}" class="styled-input">
        ` : ''}

        <div class="section">7. Sensori Storici (Opzionali)</div>
        <ha-entity-picker label="Consumo Giornaliero" .hass="${this.hass}" .value="${this._config.consumo_giornaliero_entity}" .configValue=${"consumo_giornaliero_entity"} @value-changed="${this._valueChanged}"></ha-entity-picker>
        <ha-entity-picker label="Consumo Settimanale" .hass="${this.hass}" .value="${this._config.consumo_settimanale_entity}" .configValue=${"consumo_settimanale_entity"} @value-changed="${this._valueChanged}"></ha-entity-picker>
        <ha-entity-picker label="Consumo Trimestrale" .hass="${this.hass}" .value="${this._config.consumo_trimestrale_entity}" .configValue=${"consumo_trimestrale_entity"} @value-changed="${this._valueChanged}"></ha-entity-picker>
        <ha-entity-picker label="Consumo Annuale" .hass="${this.hass}" .value="${this._config.consumo_annuale_entity}" .configValue=${"consumo_annuale_entity"} @value-changed="${this._valueChanged}"></ha-entity-picker>

      </div>
    `;
  }

  _loadStatistics() {
    if (this._statList || this._statListLoading) return;
    this._statListLoading = true;
    listEnergyStatistics(this.hass)
      .then((list) => { this._statList = list; this._statListError = false; })
      .catch(() => { this._statList = []; this._statListError = true; })
      .finally(() => { this._statListLoading = false; this.requestUpdate(); });
  }

  // Sorgente consumo da statistica a lungo termine (esterna o di un sensore)
  _renderStatisticEditor(periodoFatturazione) {
    this._loadStatistics();
    const current = this._config.consumo_statistic || '';
    const list = this._statList || [];
    const known = list.some((s) => s.statistic_id === current);
    const periodo = periodoFatturazione === 'bimestrale' ? 'del bimestre (Gen-Feb, Mar-Apr, ...)' : 'del mese';
    return html`
      <div class="label">Statistica di consumo (kWh, somma cumulativa)</div>
      ${this._statListError ? html`
        <input type="text" placeholder="contatore_letture:it001e00000000_energia" .value="${current}" .configValue="${"consumo_statistic"}" @input="${this._valueChanged}" class="styled-input small">
        <div class="hint">Impossibile leggere l'elenco delle statistiche: inserisci a mano lo statistic_id.</div>
      ` : html`
        <select .configValue="${"consumo_statistic"}" @change="${this._valueChanged}" class="styled-select small">
          <option value="" ?selected="${!current}">${this._statList ? '-- Seleziona una statistica --' : 'Caricamento...'}</option>
          ${current && !known ? html`<option value="${current}" selected>${current}</option>` : ''}
          ${list.map((s) => html`<option value="${s.statistic_id}" ?selected="${s.statistic_id === current}">${s.name ? `${s.name} (${s.statistic_id})` : s.statistic_id}</option>`)}
        </select>
      `}
      <div class="hint">
        La card calcola il consumo ${periodo} dalla statistica, insieme al periodo precedente e allo storico.
        Le statistiche esterne (es. <code>contatore_letture:&lt;pod&gt;_energia</code>) arrivano spesso con 1-2 giorni di ritardo:
        la card mostra la data dell'ultimo dato disponibile.
      </div>
    `;
  }

  // Livelli ARERA + l'eventuale valore personalizzato già presente nella configurazione (es. da YAML).
  _opzioniPotenza() {
    const corrente = parseFloat(this._config.contatore_kw);
    const lista = POTENZE_KW.slice();
    if (!isNaN(corrente) && corrente > 0 && !lista.includes(corrente)) {
      lista.push(corrente);
      lista.sort((a, b) => a - b);
    }
    return lista;
  }

  _anyAuto() {
    return Object.keys(AUTO_PARAMS).some((n) => this._config['modo_' + n] === 'auto');
  }

  _ensureAreraData() {
    const url = this._config.arera_url || DEFAULT_ARERA_URL;
    if (AreraStore.isFresh(url) || this._areraLoading) return;
    this._areraLoading = true;
    AreraStore.load(url).then(() => { this._areraLoading = false; this.requestUpdate(); })
      .catch(() => { this._areraLoading = false; });
  }

  _renderAutoSettings() {
    if (!this._anyAuto()) return '';
    this._ensureAreraData();
    const tipo = this._config.tipo_utenza || 'residente';
    return html`
      <div class="price-box">
        <div class="label" style="margin-bottom: 5px;">Tipo di utenza (per i valori automatici ARERA)</div>
        <select .configValue="${"tipo_utenza"}" @change="${this._valueChanged}" class="styled-select small">
          <option value="residente" ?selected="${tipo === 'residente'}">Abitazione di residenza anagrafica</option>
          <option value="non_residente" ?selected="${tipo === 'non_residente'}">Abitazione diversa dalla residenza</option>
        </select>
        <div class="label" style="margin: 8px 0 5px;">URL dati ARERA (avanzato, opzionale)</div>
        <input type="text" placeholder="${DEFAULT_ARERA_URL}" .value="${this._config.arera_url || ''}" .configValue="${"arera_url"}" @input="${this._valueChanged}" class="styled-input small">
      </div>
    `;
  }

  // Editor generico per un parametro con modalità: valore fisso / sensore / automatico (ARERA)
  _renderParamEditor(name, label, opts = {}) {
    const modo = this._config['modo_' + name] || 'val';
    const manual = this._config[name] !== undefined ? this._config[name] : 0;
    let body;
    if (modo === 'ent') {
      body = html`
        <ha-entity-picker style="margin-top: 5px;" label="${opts.second ? 'Sensore ASOS' : 'Sensore'}" .hass="${this.hass}" .value="${this._config[name + '_entity']}" .configValue=${name + '_entity'} @value-changed="${this._valueChanged}"></ha-entity-picker>
        ${opts.second ? html`<ha-entity-picker label="Sensore ${opts.second} (opzionale, viene sommato al primo)" .hass="${this.hass}" .value="${this._config[name + '_entity2']}" .configValue=${name + '_entity2'} @value-changed="${this._valueChanged}"></ha-entity-picker>` : ''}
        <div class="hint">Il sensore deve essere in ${opts.unit}. Se non è disponibile si usa il valore fisso qui sotto.</div>
        <div class="label" style="margin-top: 5px;">Valore di riserva (${opts.unit})</div>
        <input type="number" step="${opts.step || 0.01}" .value="${manual}" .configValue="${name}" @input="${this._valueChanged}" class="styled-input small">
      `;
    } else if (modo === 'auto') {
      this._ensureAreraData();
      const found = getAutoValue(this._config, name);
      body = html`
        <div class="hint" style="margin-top: 5px;">
          ${found
            ? html`Valore attuale: <b>${found.value.toFixed(6)} ${opts.unit}</b> (periodo ${found.period}).`
            : (AreraStore.failed ? 'Dati ARERA non raggiungibili al momento.' : 'Dati ARERA non ancora disponibili.')}
          Se non è disponibile si usa il valore di riserva qui sotto.
        </div>
        <div class="label" style="margin-top: 5px;">Valore di riserva (${opts.unit})</div>
        <input type="number" step="${opts.step || 0.01}" .value="${manual}" .configValue="${name}" @input="${this._valueChanged}" class="styled-input small">
      `;
    } else {
      body = html`<input type="number" step="${opts.step || 0.01}" .value="${manual}" .configValue="${name}" @input="${this._valueChanged}" class="styled-input small" style="margin-top: 5px;">`;
    }
    return html`
      <div class="price-box">
        <div class="label" style="margin-bottom: 5px;">${label} (${opts.unit})</div>
        ${opts.hint ? html`<div class="hint" style="margin-top: 0;">${opts.hint}</div>` : ''}
        <select .configValue="${'modo_' + name}" @change="${this._valueChanged}" class="styled-select small">
          <option value="val" ?selected="${modo === 'val'}">Valore Fisso</option>
          <option value="ent" ?selected="${modo === 'ent'}">Sensore (es. integrazione Bolletta)</option>
          ${opts.auto ? html`<option value="auto" ?selected="${modo === 'auto'}">Automatico (ARERA)</option>` : ''}
        </select>
        ${body}
      </div>
    `;
  }

  _renderPriceEditor(idx, label) {
    const modo = this._config['modo_p' + idx] || 'val';
    return html`
      <div class="price-box">
        <div class="label" style="margin-bottom: 5px;">${label}</div>
        <select .value="${modo}" .configValue="${'modo_p' + idx}" @change="${this._valueChanged}" class="styled-select small">
          <option value="val">Prezzo Fisso</option><option value="ent">Sensore (es. PUN)</option>
        </select>
        ${modo === 'ent' ? html`<ha-entity-picker .hass="${this.hass}" .value="${this._config['p' + idx + '_ent']}" .configValue=${'p' + idx + '_ent'} @value-changed="${this._valueChanged}"></ha-entity-picker>` : html`<input type="number" step="0.0001" .value="${this._config['p' + idx + '_val'] !== undefined ? this._config['p' + idx + '_val'] : 0}" .configValue="${'p' + idx + '_val'}" @input="${this._valueChanged}" class="styled-input small" style="margin-top: 5px;">`}
      </div>
    `;
  }

  static get styles() {
    return css`
      .card-config { padding: 10px; }
      .section { margin: 20px 0 10px; font-weight: bold; color: var(--primary-color); border-bottom: 1px solid var(--divider-color); text-transform: uppercase; font-size: 0.8rem; }
      .price-box { background: var(--secondary-background-color); padding: 10px; border-radius: 8px; margin-bottom: 10px; border: 1px solid var(--divider-color); }
      .row { display: flex; gap: 10px; }
      .label { font-size: 0.8rem; color: var(--secondary-text-color); margin-bottom: 5px; font-weight: bold; }
      .styled-select, .styled-input { width: 100%; padding: 8px; box-sizing: border-box; background: var(--card-background-color); color: var(--primary-text-color); border: 1px solid var(--divider-color); border-radius: 4px; font-family: inherit; }
      .styled-input:focus { outline: none; border-color: var(--primary-color); }
      .small { font-size: 0.8rem; padding: 6px; }
      ha-entity-picker { margin-bottom: 10px; display: block; }
      .hint { font-size: 0.75rem; color: var(--secondary-text-color); margin: 4px 0 6px; }
    `;
  }
}
customElements.define('italy-energy-bill-card-editor', ItalyEnergyBillCardEditor);

// --- CARD PRINCIPALE ---
class ItalyEnergyBillCard extends LitElement {
  static get properties() {
    return { 
      hass: { type: Object }, 
      config: { type: Object },
      _showStats: { state: true },
      _stat: { state: true },
      _statError: { state: true }
    };
  }

  constructor() {
    super();
    this._showStats = false;
  }

  static getConfigElement() { return document.createElement("italy-energy-bill-card-editor"); }


  static getStubConfig() {
    return {
      title: "Costo Energia",
      tipo_costo: "mono",
      modo_consumo: "val",
      consumo_val: 150,
      p1_val: 0.10,
      spread: 0.015,
      pcv: 6.0,
      contatore_kw: 3,
      iva: 10,
      layout_compatto: false
    };
  }

  setConfig(config) {
    this.config = { title: "Costo Energia", tipo_costo: "mono", periodo_fatturazione: "mensile", modo_pcv: "val", pcv_spalma_mesi: 12, iva: 10, perdite_rete: 10, canone_tv: 0, contatore_kw: 3, prezzo_kw: 1.98, layout_compatto: false, bonus_enabled: false, bonus_valore_giorno: 0, tipo_utenza: "residente", ...config };
  }

  _toggleStats() {
    this._showStats = !this._showStats;
  }

  _getPrice(index) {
    const modo = this.config['modo_p' + index] || 'val';
    if (modo === 'ent') {
      const ent = this.config['p' + index + '_ent'];
      return (ent && this.hass.states[ent]) ? parseFloat(this.hass.states[ent].state) || 0 : 0;
    }
    return parseFloat(this.config['p' + index + '_val']) || 0;
  }

  _getPcvMensile() {
    const modo = this.config.modo_pcv || 'val';
    if (modo === 'ent') {
      const ent = this.config.pcv_entity;
      const pcvSensore = (ent && this.hass.states[ent]) ? parseFloat(this.hass.states[ent].state) || 0 : 0;
      const spalmaMesi = parseFloat(this.config.pcv_spalma_mesi) || 12;
      return spalmaMesi > 0 ? (pcvSensore / spalmaMesi) : 0;
    }
    return parseFloat(this.config.pcv) || 0;
  }

  _entityNumber(entityId) {
    const st = entityId ? this.hass.states[entityId] : null;
    if (!st) return null;
    const v = parseFloat(st.state);
    return isNaN(v) ? null : v;
  }

  _ensureAreraData() {
    const url = this.config.arera_url || DEFAULT_ARERA_URL;
    if (AreraStore.isFresh(url) || this._areraLoading) return;
    this._areraLoading = true;
    AreraStore.load(url).then(() => { this._areraLoading = false; this.requestUpdate(); })
      .catch(() => { this._areraLoading = false; });
  }

  // Valore di un parametro: sensore (`ent`), dati ARERA (`auto`) o valore fisso (`val`).
  // Se la fonte non è disponibile si ricade sul valore fisso inserito.
  _getParam(name) {
    const manual = parseFloat(this.config[name]) || 0;
    const modo = this.config['modo_' + name] || 'val';
    if (modo === 'ent') {
      const ids = [this.config[name + '_entity']];
      if (name === 'oneri') ids.push(this.config.oneri_entity2);
      const configured = ids.filter((id) => id);
      if (!configured.length) return manual;
      const values = configured.map((id) => this._entityNumber(id));
      return values.some((v) => v === null) ? manual : values.reduce((a, b) => a + b, 0);
    }
    if (modo === 'auto') {
      const found = getAutoValue(this.config, name);
      return found ? found.value : manual;
    }
    return manual;
  }

  // Carica (e rinfresca periodicamente) i consumi dalla statistica configurata.
  _ensureStatistic() {
    const id = this.config.consumo_statistic;
    const bimestrale = this.config.periodo_fatturazione === 'bimestrale';
    const key = `${id}|${bimestrale}`;
    if (!id) { this._stat = null; this._statError = null; this._statKey = null; return; }
    const fresh = this._statKey === key && (Date.now() - (this._statFetchedAt || 0)) < STAT_REFRESH_MS;
    if (fresh || this._statLoading === key) return;
    if (this._statKey !== key) { this._stat = null; this._statError = null; }
    this._statLoading = key;
    this._statKey = key;
    this._statFetchedAt = Date.now();
    fetchStatisticSummary(this.hass, id, bimestrale)
      .then((summary) => {
        if (this._statKey !== key) return;
        this._stat = summary;
        this._statError = summary.found ? null : 'Nessun dato trovato per la statistica';
      })
      .catch((err) => {
        if (this._statKey !== key) return;
        this._statError = (err && err.message) || 'Errore nella lettura della statistica';
      })
      .finally(() => { if (this._statLoading === key) this._statLoading = null; });
  }

  _statStatusText() {
    if (this._statError) return this._statError;
    if (!this._stat) return this.config.consumo_statistic ? 'Caricamento statistica...' : 'Nessuna statistica selezionata';
    const last = this._stat.lastDay;
    return last ? `Dati disponibili fino al ${last.date.toLocaleDateString('it-IT', { day: '2-digit', month: '2-digit', year: 'numeric' })}` : '';
  }

  _getHistoricalValue(entityId) {
    if (!entityId || !this.hass.states[entityId]) return '--';
    const val = parseFloat(this.hass.states[entityId].state);
    return isNaN(val) ? '--' : val.toFixed(1);
  }

  render() {
    if (!this.hass || !this.config) return html``;

    let consumo = 0;
    let consumoMesePrecedente = null;
    const mainEnt = this.hass.states[this.config.consumo_entity];
    
    const daStatistica = this.config.modo_consumo === 'stat';
    if (this.config.modo_consumo === 'val') {
      consumo = parseFloat(this.config.consumo_val) || 0;
    } else if (daStatistica) {
      this._ensureStatistic();
      if (this._stat) {
        consumo = this._stat.current || 0;
        consumoMesePrecedente = this._stat.previous;
      }
    } else {
      if (mainEnt) {
        consumo = parseFloat(mainEnt.state) || 0;
        if (mainEnt.attributes && mainEnt.attributes.last_period !== undefined) {
          consumoMesePrecedente = parseFloat(mainEnt.attributes.last_period);
        }
      }
    }

    const isBimestrale = this.config.periodo_fatturazione === 'bimestrale';
    const moltiplicatorePeriodo = isBimestrale ? 2 : 1;

    const bonusAbilitato = this.config.bonus_enabled || false;
    const bonusGiorno = parseFloat(this.config.bonus_valore_giorno) || 0;
    const oggi = new Date();
    // Periodo corrente e precedente (il bimestre è quello di calendario: Gen-Feb, Mar-Apr, ...)
    const { curStart, prevStart } = periodBounds(oggi, isBimestrale);
    const inizioOggi = new Date(oggi.getFullYear(), oggi.getMonth(), oggi.getDate());
    // Math.round assorbe l'ora in più o in meno dei cambi ora legale
    const giorniMaturatiPeriodo = Math.round((inizioOggi - curStart) / 86400000) + 1;
    const scontoBonusMaturato = bonusAbilitato ? (bonusGiorno * giorniMaturatiPeriodo) : 0;

    // Con la sorgente "statistica" lo storico viene ricavato dalla statistica stessa,
    // a meno che non sia stato configurato esplicitamente un sensore per quel periodo.
    const statStorico = daStatistica && this._stat && this._stat.found ? this._stat : null;
    const hasHistoricalSensors = 
      statStorico ||
      this.config.consumo_giornaliero_entity || 
      this.config.consumo_settimanale_entity || 
      this.config.consumo_trimestrale_entity || 
      this.config.consumo_annuale_entity;

    const storico = (entityId, statValue) => {
      if (entityId || !statStorico) return this._getHistoricalValue(entityId);
      return (statValue === null || statValue === undefined) ? '--' : statValue.toFixed(1);
    };
    const giornoDaStatistica = statStorico && !this.config.consumo_giornaliero_entity;
    const consGiornaliero = storico(this.config.consumo_giornaliero_entity, statStorico && statStorico.lastDay ? statStorico.lastDay.value : null);
    const consSettimanale = storico(this.config.consumo_settimanale_entity, statStorico && statStorico.week);
    const consTrimestrale = storico(this.config.consumo_trimestrale_entity, statStorico && statStorico.quarter);
    const consAnnuale = storico(this.config.consumo_annuale_entity, statStorico && statStorico.year);
    const labelGiorno = giornoDaStatistica && statStorico.lastDay
      ? statStorico.lastDay.date.toLocaleDateString('it-IT', { day: '2-digit', month: '2-digit' })
      : 'Oggi';

    const isFasce = this.config.tipo_costo === 'fasce';
    const p1 = this._getPrice(1);
    const p2 = isFasce ? this._getPrice(2) : p1;
    const p3 = isFasce ? this._getPrice(3) : p1;
    let prezzoMP = isFasce ? (p1 + p2 + p3) / 3 : p1; 

    if (Object.keys(AUTO_PARAMS).some((n) => this.config['modo_' + n] === 'auto')) this._ensureAreraData();
    const spread = this._getParam('spread');
    const trasporto = this._getParam('trasporto');
    const oneri = this._getParam('oneri');
    const accise = this._getParam('accise');
    const dispacciamento = this._getParam('dispacciamento');
    const totaleVariabiliExtra = spread + dispacciamento + trasporto + oneri + accise;

    const pcvMensile = this._getPcvMensile();
    const kw = parseFloat(this.config.contatore_kw) || 3;
    const prezzoKw = this._getParam('prezzo_kw') || 1.98;
    const quotaPotenzaMensile = kw * prezzoKw;
    const fissiReteMensile = this._getParam('fissi_rete');
    // I costi fissi sono inseriti/calcolati "al mese": si moltiplicano x2 se la fatturazione è bimestrale
    const pcv = pcvMensile * moltiplicatorePeriodo;
    const quotaPotenza = quotaPotenzaMensile * moltiplicatorePeriodo;
    const fissiRete = fissiReteMensile * moltiplicatorePeriodo;
    const totaleFissi = pcv + quotaPotenza + fissiRete;

    // Canone TV dovuto da Gennaio a Ottobre: si somma sui mesi del periodo a cui si riferisce il consumo
    const canoneMensile = (mese) => (mese >= 0 && mese <= 9) ? (parseFloat(this.config.canone_tv) || 0) : 0;
    const canonePeriodo = (inizio) => canoneMensile(inizio.getMonth())
      + (isBimestrale ? canoneMensile(inizio.getMonth() + 1) : 0);
    const canoneTV = canonePeriodo(curStart);
    const canoneScorso = canonePeriodo(prevStart);

    const calcolaImponibileTotale = (kwh) => {
      const MP = kwh * prezzoMP;
      const perdite_rete = MP * (parseFloat(this.config.perdite_rete) / 100);
      const extra = kwh * totaleVariabiliExtra; 
      return MP + perdite_rete + extra + totaleFissi;
    };

    const giorniPeriodoScorso = Math.round((curStart - prevStart) / 86400000);
    const bonusMesePrecedente = bonusAbilitato ? (bonusGiorno * giorniPeriodoScorso) : 0;

    let costoMesePrecedente = '--';
    if (consumoMesePrecedente !== null && !isNaN(consumoMesePrecedente)) {
      const imponibileScorso = calcolaImponibileTotale(consumoMesePrecedente);
      let totaleScorsoLordo = (imponibileScorso * (1 + parseFloat(this.config.iva) / 100) + canoneScorso);
      let totaleScorsoNetto = totaleScorsoLordo - bonusMesePrecedente;
      
      costoMesePrecedente = Math.max(0, totaleScorsoNetto).toFixed(2) + ' €';
    }

    // Periodo corrente: quote fisse e canone maturano giorno per giorno, come il bonus
    const fineStimata = new Date(curStart.getFullYear(), curStart.getMonth() + moltiplicatorePeriodo, 1);
    const giorniPeriodo = Math.round((fineStimata - curStart) / 86400000);
    const quotaMaturata = giorniMaturatiPeriodo / giorniPeriodo;
    const pcvMaturato = pcv * quotaMaturata;
    const quotaPotenzaMaturata = quotaPotenza * quotaMaturata;
    const fissiReteMaturati = fissiRete * quotaMaturata;
    const fissiMaturati = pcvMaturato + quotaPotenzaMaturata + fissiReteMaturati;
    const canoneMaturato = canoneTV * quotaMaturata;

    const costoMP = consumo * prezzoMP;
    const costoMPPerdite = costoMP * (parseFloat(this.config.perdite_rete) / 100);
    const spesaEnergia = costoMP + costoMPPerdite + (consumo * (spread + dispacciamento)) + pcvMaturato;
    const spesaTrasporto = (consumo * trasporto) + quotaPotenzaMaturata + fissiReteMaturati;
    const spesaImposte = (consumo * accise) + (consumo * oneri);
    const imponibileAttuale = spesaEnergia + spesaTrasporto + spesaImposte;
    const quotaIva = imponibileAttuale * (parseFloat(this.config.iva) / 100);
    
    const totaleCorrenteOriginale = imponibileAttuale + quotaIva + canoneMaturato;
    const totaleCorrente = totaleCorrenteOriginale - scontoBonusMaturato;
    const costoMedioKwh = consumo > 0 ? ((imponibileAttuale + quotaIva) / consumo) : 0;

    const stimaCostoStorico = (valKwh) => {
      if (valKwh === '--' || isNaN(valKwh)) return '-- €';
      return (parseFloat(valKwh) * costoMedioKwh).toFixed(2) + ' €';
    };

    const percEnergia = imponibileAttuale > 0 ? (spesaEnergia / imponibileAttuale * 100) : 0;
    const percTrasporto = imponibileAttuale > 0 ? (spesaTrasporto / imponibileAttuale * 100) : 0;
    const percImposte = imponibileAttuale > 0 ? (spesaImposte / imponibileAttuale * 100) : 0;

    return html`
      <ha-card class="${this.config.layout_compatto ? 'compact-card' : ''}">
        ${this.config.layout_compatto ? html`
          <div class="compact-view" @click="${this._toggleStats}">
            <ha-icon icon="mdi:lightning-bolt" class="icon-main icon-animated"></ha-icon>
            <div class="compact-info">
              <span class="compact-title">${this.config.title}</span>
              <span class="compact-total">${totaleCorrente.toFixed(2)}€</span>
            </div>
            <div class="badge-compact">${prezzoMP.toFixed(4)} €/kWh</div>
          </div>
        ` : html`
          <div class="header">
            <div class="icon-title">
              <ha-icon icon="mdi:lightning-bolt" class="icon-main icon-animated"></ha-icon>
              <span>${this.config.title}</span>
            </div>
            <div style="display:flex; align-items:center; gap:10px;">
              <div class="badge">${prezzoMP.toFixed(4)} €/kWh</div>
              <ha-icon icon="mdi:chart-box" class="stats-btn" @click="${this._toggleStats}" title="Vedi Statistiche"></ha-icon>
            </div>
          </div>

          <div class="card-content">
            <div class="main-cost">
              <span class="currency">€</span>
              <span class="value">${totaleCorrente.toFixed(2)}</span>
            </div>
            <div class="month-label">Costi maturati ${isBimestrale ? 'nel bimestre' : 'nel mese'} (IVA ${this.config.iva}% ${canoneTV > 0 ? '+ Canone' : ''})</div>
            ${daStatistica ? html`<div class="month-label stat-status ${this._statError ? 'error' : ''}">${this._statStatusText()}</div>` : ''}
            
            <div class="divider"></div>

            ${isFasce ? html`
              <div class="info-grid">
                <div class="info-block"><div class="info-label"><span class="dot f1"></span>F1</div><div class="info-value">${p1.toFixed(4)}<span class="unit">€</span></div></div>
                <div class="info-block"><div class="info-label"><span class="dot f2"></span>F2</div><div class="info-value">${p2.toFixed(4)}<span class="unit">€</span></div></div>
                <div class="info-block"><div class="info-label"><span class="dot f3"></span>F3</div><div class="info-value">${p3.toFixed(4)}<span class="unit">€</span></div></div>
              </div>
            ` : html`
              <div class="info-grid">
                <div class="info-block"><div class="info-label">Consumo</div><div class="info-value">${consumo.toFixed(1)} <span class="unit">kWh</span></div></div>
                <div class="info-block"><div class="info-label">Tariffa</div><div class="info-value">Monoraria</div></div>
              </div>
            `}

            <div class="footer">
              <div class="footer-item"><ha-icon icon="mdi:cash-lock" class="icon-fissi"></ha-icon><span class="footer-text">Fissi: ${fissiMaturati.toFixed(2)}€</span></div>
              <div class="footer-item"><ha-icon icon="mdi:chart-line" class="icon-spread"></ha-icon><span class="footer-text">Extra: +${totaleVariabiliExtra.toFixed(4)}</span></div>
            </div>

            ${bonusAbilitato ? html`
            <div class="footer" style="border-top: none; padding-top: 5px; margin-top: 5px;">
              <div class="footer-item" style="width: 100%; justify-content: center;">
                <ha-icon icon="mdi:hand-heart" style="color: #4caf50;"></ha-icon>
                <span class="footer-text" style="color: #4caf50; font-weight: bold;">Bonus ARERA: -${scontoBonusMaturato.toFixed(2)}€</span>
              </div>
            </div>
            ` : ''}
          </div>
        `}

        ${this._showStats ? html`
          <div class="stats-modal">
            <div class="stats-modal-content">
                <div class="stats-header">
                  <span>Statistiche e Storico</span>
                  <ha-icon icon="mdi:close" @click="${this._toggleStats}" class="close-btn"></ha-icon>
                </div>
                ${daStatistica ? html`<div class="month-label stat-status ${this._statError ? 'error' : ''}" style="margin: -5px 0 15px;">${this._statStatusText()}</div>` : ''}
                
                <div class="stats-section">
                <div class="stats-title"><ha-icon icon="mdi:history" class="section-icon"></ha-icon> Confronto ${isBimestrale ? 'Bimestri' : 'Mesi'}</div>
                <div class="stats-grid grid-2">
                    <div class="stats-col">
                        <span>${isBimestrale ? 'Bimestre' : 'Mese'} Scorso</span>
                        <b style="font-size: 1.1rem; color: var(--secondary-text-color);">${costoMesePrecedente}</b>
                        <span style="margin-top: 2px;">(${consumoMesePrecedente !== null && !isNaN(consumoMesePrecedente) ? Number(consumoMesePrecedente).toFixed(1) + ' kWh' : '--'})</span>
                    </div>
                    <div class="stats-col highlight">
                        <span>${isBimestrale ? 'Bimestre' : 'Mese'} Corrente</span>
                        <b style="font-size: 1.1rem;">${totaleCorrente.toFixed(2)} €</b>
                        <span style="margin-top: 2px; color: rgba(255,255,255,0.8);">(${consumo.toFixed(1)} kWh)</span>
                    </div>
                </div>
                </div>

                ${hasHistoricalSensors ? html`
                  <div class="stats-section">
                  <div class="stats-title"><ha-icon icon="mdi:calendar-clock" class="section-icon"></ha-icon> Storico Consumi e Stime</div>
                  <div class="stats-grid grid-4">
                      <div class="stats-col"><span>${labelGiorno}</span><b>${stimaCostoStorico(consGiornaliero)}</b><span class="small-unit">${consGiornaliero} kWh</span></div>
                      <div class="stats-col"><span>Settimana</span><b>${stimaCostoStorico(consSettimanale)}</b><span class="small-unit">${consSettimanale} kWh</span></div>
                      <div class="stats-col"><span>Trimestre</span><b>${stimaCostoStorico(consTrimestrale)}</b><span class="small-unit">${consTrimestrale} kWh</span></div>
                      <div class="stats-col"><span>Anno</span><b>${stimaCostoStorico(consAnnuale)}</b><span class="small-unit">${consAnnuale} kWh</span></div>
                  </div>
                  </div>
                ` : ''}

                <div class="stats-section">
                <div class="stats-title"><ha-icon icon="mdi:chart-pie" class="section-icon"></ha-icon> Ripartizione Percentuale Imponibile</div>
                <div class="stats-bars-container">
                    <div class="stats-bar-item">
                        <div class="stats-bar-label">⚡️ Spesa Energia <span class="perc">${percEnergia.toFixed(0)}%</span></div>
                        <div class="progress-bar-container"><div class="progress-bar progress-bar-animated f1-bar" style="width: ${percEnergia.toFixed(1)}%"></div></div>
                    </div>
                    <div class="stats-bar-item">
                        <div class="stats-bar-label">🚛 Trasporto e Fissi Rete <span class="perc">${percTrasporto.toFixed(0)}%</span></div>
                        <div class="progress-bar-container"><div class="progress-bar progress-bar-animated f2-bar" style="width: ${percTrasporto.toFixed(1)}%"></div></div>
                    </div>
                    <div class="stats-bar-item">
                        <div class="stats-bar-label">🏛 Imposte e Oneri <span class="perc">${percImposte.toFixed(0)}%</span></div>
                        <div class="progress-bar-container"><div class="progress-bar progress-bar-animated f3-bar" style="width: ${percImposte.toFixed(1)}%"></div></div>
                    </div>
                </div>
                </div>

                <div class="stats-section">
                <div class="stats-title"><ha-icon icon="mdi:calculator" class="section-icon"></ha-icon> Dettaglio Sconti e Indici</div>
                <div class="stats-grid grid-4">
                    <div class="stats-col"><span>Spread</span><b>${spread.toFixed(4)} €</b></div>
                    <div class="stats-col"><span>Commerc.</span><b>${pcv.toFixed(1)} €</b></div>
                    <div class="stats-col"><span>Mat. Prima</span><b>${prezzoMP.toFixed(3)} €</b></div>
                    <div class="stats-col highlight"><span>Costo kwh</span><b>${costoMedioKwh.toFixed(3)} €</b></div>
                </div>
                ${bonusAbilitato ? html`
                  <div class="stats-grid grid-1" style="margin-top: 10px;">
                    <div class="stats-col" style="border: 1px solid #4caf50; padding: 10px; align-items: center;">
                      <span style="margin:0; font-size: 0.7rem;">Sconto Bonus ARERA (maturato finora)</span>
                      <b style="color: #4caf50; font-size: 1.1rem;">-${scontoBonusMaturato.toFixed(2)} €</b>
                    </div>
                  </div>
                ` : ''}
                </div>

                <div class="disclaimer-stats" style="font-size: 0.7rem; color: var(--secondary-text-color); text-align: center; margin-top: 15px; font-style: italic; border-top: 1px solid var(--divider-color); padding-top: 10px;">
                  ${daStatistica
                    ? `I consumi provengono dalla statistica ${this.config.consumo_statistic || ''}: lo storico mostra l'ultimo giorno disponibile, la settimana, il trimestre e l'anno correnti.`
                    : 'I dati storici si basano sui sensori "Utility Meter" di Home Assistant.'} Le stime dei periodi (Giorno/Settimana/Ecc.) sono calcolate in base al costo medio al kWh del periodo in corso.
                </div>
            </div>
          </div>
        ` : ''}
      </ha-card>
    `;
  }

  static get styles() {
    return css`
      ha-card { padding: 16px; border-radius: 12px; position: relative; overflow: hidden; }
      .compact-card { padding: 8px 12px !important; }
      
      .header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; }
      .icon-title { display: flex; align-items: center; gap: 8px; font-size: 1.1rem; font-weight: 600; }
      .badge { padding: 4px 12px; border-radius: 20px; font-size: 0.8rem; background: var(--primary-color); color: white; font-weight: bold; }
      .badge-compact { padding: 4px 8px; border-radius: 20px; font-size: 0.75rem; background: var(--primary-color); color: white; font-weight: bold; }
      
      @keyframes pulse { 0% { transform: scale(1); opacity: 1; } 50% { transform: scale(1.08); opacity: 0.8; } 100% { transform: scale(1); opacity: 1; } }
      .icon-main { color: #FFD700; width: 24px; height: 24px; } 
      .icon-animated { animation: pulse 2s infinite ease-in-out; }
      .stats-btn { cursor: pointer; color: var(--secondary-text-color); transition: all 0.2s ease; }
      .stats-btn:hover { color: var(--primary-color); transform: translateY(-2px); }
      
      .icon-fissi { color: #4CAF50 !important; } 
      .icon-spread { color: #2196F3 !important; }
      
      .main-cost { display: flex; justify-content: center; align-items: flex-start; margin-top: 10px; }
      .currency { font-size: 1.5rem; margin-top: 10px; margin-right: 4px; color: inherit !important; }
      .value { font-size: 4rem; font-weight: 800; line-height: 1; color: inherit !important; }
      
      .month-label { text-align: center; color: var(--secondary-text-color); font-size: 0.8rem; margin-top: 5px; }
      .stat-status { font-size: 0.7rem; font-style: italic; }
      .stat-status.error { color: var(--error-color, #db4437); font-style: normal; }
      .divider { height: 1px; background: var(--divider-color); margin: 20px 0; opacity: 0.4; }
      .info-grid { display: flex; justify-content: space-around; }
      .info-block { text-align: center; }
      .info-label { font-size: 0.7rem; text-transform: uppercase; font-weight: bold; margin-bottom: 4px; color: var(--secondary-text-color); display: flex; align-items: center; justify-content: center; }
      .dot { width: 10px; height: 10px; display: inline-block; margin-right: 5px; border-radius: 2px; }
      .f1 { background-color: #fdd835; } .f2 { background-color: #ff9800; } .f3 { background-color: #4caf50; }
      .info-value { font-size: 1.1rem; font-weight: 600; }
      .footer { display: flex; justify-content: space-around; border-top: 1px solid var(--divider-color); padding-top: 15px; margin-top: 15px; }
      .footer-item { display: flex; align-items: center; gap: 6px; }
      .footer-text { font-size: 0.8rem; color: var(--secondary-text-color); }

      .compact-view { display: flex; align-items: center; gap: 12px; cursor: pointer; color: inherit !important; min-height: 40px; }
      .compact-info { flex: 1; display: flex; align-items: baseline; gap: 8px; }
      .compact-title { font-size: 0.95rem; font-weight: 500; color: inherit !important; white-space: nowrap; }
      .compact-total { font-size: 1.1rem; font-weight: bold; color: inherit !important; }

      .stats-modal {
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0.5); 
        backdrop-filter: blur(2px);
        z-index: 1000;
        display: flex;
        justify-content: center;
        align-items: center;
        animation: fadeIn 0.3s ease-out;
      }

      .stats-modal-content {
        background: var(--ha-card-background, var(--card-background-color, white));
        width: 95%;
        max-width: 500px;
        padding: 20px;
        border-radius: var(--ha-card-border-radius, 12px);
        max-height: 90vh;
        overflow-y: auto;
        box-shadow: var(--ha-card-box-shadow, 0 8px 16px rgba(0,0,0,0.2));
        position: relative;
        /* Animazione di apertura stile Home Assistant (slide up + fade) */
        animation: slideUp 0.4s cubic-bezier(0.25, 0.8, 0.25, 1);
      }

      @keyframes fadeIn {
        from { opacity: 0; }
        to { opacity: 1; }
      }

      @keyframes slideUp {
        from {
          transform: translateY(100px);
          opacity: 0;
        }
        to {
          transform: translateY(0);
          opacity: 1;
        }
      }

      .stats-header { 
        display: flex; 
        align-items: center; 
        justify-content: space-between; 
        font-size: 1.2rem; 
        font-weight: 400; 
        margin-bottom: 15px; 
        border-bottom: 1px solid var(--divider-color); 
        padding-bottom: 10px; 
      }
      
      .close-btn { cursor: pointer; color: var(--secondary-text-color); }
      .stats-section { margin-bottom: 25px; }
      .section-icon { color: var(--primary-color); margin-right: 5px; }
      .stats-title { font-size: 0.85rem; font-weight: bold; display: flex; align-items: center; color: var(--primary-text-color); margin-bottom: 12px; text-transform: uppercase; }
      .stats-grid { display: grid; gap: 8px; }
      .grid-1 { grid-template-columns: 1fr; }
      .grid-4 { grid-template-columns: repeat(4, 1fr); }
      .grid-2 { grid-template-columns: repeat(2, 1fr); } 
      .stats-col { display: flex; flex-direction: column; align-items: center; text-align: center; background: var(--secondary-background-color); padding: 10px 4px; border-radius: 8px; }
      .stats-col span { font-size: 0.6rem; text-transform: uppercase; color: var(--secondary-text-color); margin-bottom: 4px; }
      .stats-col b { font-size: 0.85rem; }
      .small-unit { font-size: 0.65rem; color: var(--secondary-text-color); margin-top: 2px; }
      .stats-col.highlight { background: var(--primary-color); color: white; }
      .stats-col.highlight span { color: rgba(255,255,255,0.8); }
      .stats-bars-container { display: flex; flex-direction: column; gap: 18px; }
      .stats-bar-label { font-size: 0.75rem; color: var(--primary-text-color); display: flex; justify-content: space-between; margin-bottom: 6px; font-weight: 600; }
      .progress-bar-container { width: 100%; height: 8px; background-color: var(--secondary-background-color); border-radius: 4px; overflow: hidden; }
      .progress-bar { height: 100%; border-radius: 4px; transition: width 1s ease-in-out; }
      .f1-bar { background-color: #fdd835; } .f2-bar { background-color: #ff9800; } .f3-bar { background-color: #4caf50; }
    `;
  }
}

customElements.define('italy-energy-bill-card', ItalyEnergyBillCard);

window.customCards = window.customCards || [];
window.customCards.push({
  type: "italy-energy-bill-card",
  name: "Card Bolletta",
  description: "Card per il calcolo dinamico del costo dell'energia elettrica in Italia.",
  preview: true
});