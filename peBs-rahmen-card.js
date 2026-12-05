/*
 * peBs Rahmen mit Überschrift – v1.0.0
 *
 * Legt eine beliebige Karte in einen Rahmen mit Überschrift und Icon, im selben
 * Stil wie der Kopf der peBs Familienaufgaben-Karte: Icon 24 px in der Primärfarbe,
 * Titel 20 px / halbfett (500), Abstand oben 12 px, links 16 px, Zeilenhöhe 36 px.
 * Die innere Karte verliert ihren eigenen Rahmen, sodass beides wie eine Karte wirkt.
 *
 * Beispiel:
 *   type: custom:pebs-rahmen-card
 *   titel: Familienkalender
 *   icon: mdi:calendar-month-outline
 *   karte:
 *     type: custom:calendar-card-pro
 *     entities:
 *       - calendar.familie
 */
const VERSION = "1.0.0";

const RAHMEN_CSS = `
  :host { display: block; height: 100%; }
  * { box-sizing: border-box; }
  ha-card { height: 100%; display: flex; flex-direction: column; }
  /* Kopf wie .kopf / .titelzeile / .titel der Familienaufgaben-Karte. Unten 0 statt 4 px,
     weil hier keine Zahlen-Chips folgen; die innere Karte bringt ihren eigenen Abstand mit. */
  .kopf { padding: 12px 12px 0 16px; }
  .kopf[hidden] { display: none; }
  .titelzeile { display: flex; align-items: center; gap: 8px; min-height: 36px; }
  .titelzeile > ha-icon { --mdc-icon-size: 24px; color: var(--primary-color); flex: none; }
  .titelzeile > ha-icon[hidden] { display: none; }
  .titel { font-size: 20px; font-weight: 500; flex: 1; min-width: 0;
    overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .inhalt { flex: 1 1 auto; min-height: 0; }
  /* Ohne eigenen Rahmen: Rundungen bleiben unangetastet, manche Karten nutzen sie innen. */
  .inhalt > * { --ha-card-border-width: 0px; --ha-card-box-shadow: none; }
  @media (max-width: 480px) { .titel { font-size: 18px; } }
`;

class PebsRahmenCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._config = null;
    this._hass = null;
    this._karte = null;
    this._karteJson = "";
    this._bauNr = 0;
  }

  static getConfigElement() {
    return document.createElement("pebs-rahmen-card-editor");
  }

  static getStubConfig() {
    return {
      titel: "Überschrift",
      icon: "mdi:card-text-outline",
      karte: { type: "markdown", content: "Hier steht die Karte im Rahmen." },
    };
  }

  setConfig(config) {
    if (!config || !config.karte || typeof config.karte !== "object" || !config.karte.type) {
      throw new Error("Bitte unter „karte:“ die Karte mit ihrem „type:“ angeben, die im Rahmen stehen soll.");
    }
    this._config = config;
    this._aufbauen();
    this._kopfSetzen();
    const json = JSON.stringify(config.karte);
    if (json !== this._karteJson) {
      this._karteJson = json;
      this._karteBauen();
    }
  }

  set hass(hass) {
    this._hass = hass;
    if (this._karte) this._karte.hass = hass;
  }

  get hass() {
    return this._hass;
  }

  set preview(wert) {
    this._preview = wert;
    if (this._karte) this._karte.preview = wert;
  }

  set editMode(wert) {
    this._editMode = wert;
    if (this._karte) this._karte.editMode = wert;
  }

  _aufbauen() {
    if (this._elInhalt) return;
    this.shadowRoot.innerHTML = `
      <style>${RAHMEN_CSS}</style>
      <ha-card>
        <div class="kopf">
          <div class="titelzeile">
            <ha-icon></ha-icon>
            <div class="titel" role="heading" aria-level="2"></div>
          </div>
        </div>
        <div class="inhalt"></div>
      </ha-card>`;
    this._elKopf = this.shadowRoot.querySelector(".kopf");
    this._elIcon = this.shadowRoot.querySelector(".titelzeile > ha-icon");
    this._elTitel = this.shadowRoot.querySelector(".titel");
    this._elInhalt = this.shadowRoot.querySelector(".inhalt");
  }

  _kopfSetzen() {
    const titel = typeof this._config.titel === "string" ? this._config.titel.trim() : "";
    const icon = typeof this._config.icon === "string" ? this._config.icon.trim() : "";
    this._elTitel.textContent = titel;
    if (icon) this._elIcon.setAttribute("icon", icon);
    else this._elIcon.removeAttribute("icon");
    this._elIcon.hidden = !icon;
    this._elKopf.hidden = !titel && !icon;
  }

  async _karteBauen() {
    const nr = ++this._bauNr;
    const helfer = await window.loadCardHelpers();
    if (nr !== this._bauNr) return; // inzwischen kam eine neuere Konfiguration
    const el = helfer.createCardElement(this._config.karte);
    // Eine Karte, deren Code beim Anlegen noch nicht geladen war, meldet sich später so.
    el.addEventListener(
      "ll-rebuild",
      (ev) => {
        ev.stopPropagation();
        if (nr === this._bauNr) this._karteBauen();
      },
      { once: true }
    );
    if (this._hass) el.hass = this._hass;
    if (this._preview !== undefined) el.preview = this._preview;
    if (this._editMode !== undefined) el.editMode = this._editMode;
    this._elInhalt.replaceChildren(el);
    this._karte = el;
  }

  async getCardSize() {
    let groesse = 5;
    if (this._karte && typeof this._karte.getCardSize === "function") {
      try {
        groesse = Number(await this._karte.getCardSize()) || groesse;
      } catch (e) {
        /* Größe der inneren Karte unbekannt – Standard reicht */
      }
    }
    return groesse + 1;
  }

  getGridOptions() {
    let innen = null;
    if (this._karte && typeof this._karte.getGridOptions === "function") {
      try {
        innen = this._karte.getGridOptions();
      } catch (e) {
        innen = null;
      }
    }
    const o = Object.assign({ columns: 12, rows: "auto", min_columns: 3 }, innen || {});
    // Feste Zeilenzahlen der inneren Karte bekommen eine Zeile für den Kopf dazu.
    for (const k of ["rows", "min_rows", "max_rows"]) if (typeof o[k] === "number") o[k] += 1;
    return o;
  }
}

// ------------------------------------------------------------------ Editor
const EDITOR_CSS = `
  :host { display: block; }
  .abschnitt { margin: 24px 0 8px; display: flex; align-items: center; gap: 8px; font-weight: 500; }
  .abschnitt span { flex: 1; }
  .umschalter { border: 1px solid var(--divider-color); background: none; color: var(--primary-color);
    border-radius: 16px; padding: 4px 12px; font: inherit; font-size: 13px; cursor: pointer; }
  .hinweis { color: var(--secondary-text-color); font-size: 13px; }
`;

class PebsRahmenCardEditor extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._config = {};
  }

  set hass(hass) {
    this._hass = hass;
    if (this._form) this._form.hass = hass;
    if (this._kartenEditor) this._kartenEditor.hass = hass;
  }

  set lovelace(lovelace) {
    this._lovelace = lovelace;
    if (this._kartenEditor) this._kartenEditor.lovelace = lovelace;
  }

  setConfig(config) {
    this._config = Object.assign({}, config);
    this._aufbauen();
    this._aktualisieren();
  }

  _aufbauen() {
    if (this._form) return;
    const r = this.shadowRoot;
    r.innerHTML = `
      <style>${EDITOR_CSS}</style>
      <div class="kopfdaten"></div>
      <div class="abschnitt"><span>Karte im Rahmen</span>
        <button class="umschalter" type="button" hidden>Als Code bearbeiten</button></div>
      <div class="karte"><div class="hinweis">Editor wird geladen …</div></div>`;

    const form = document.createElement("ha-form");
    form.schema = [
      { name: "titel", selector: { text: {} } },
      { name: "icon", selector: { icon: {} } },
    ];
    form.computeLabel = (s) => ({ titel: "Überschrift", icon: "Icon" })[s.name] || s.name;
    form.addEventListener("value-changed", (ev) => {
      ev.stopPropagation();
      const wert = (ev.detail && ev.detail.value) || {};
      const neu = Object.assign({}, this._config);
      for (const k of ["titel", "icon"]) {
        if (wert[k]) neu[k] = wert[k];
        else delete neu[k];
      }
      this._config = neu;
      this._melden();
    });
    r.querySelector(".kopfdaten").appendChild(form);
    this._form = form;

    this._umschalter = r.querySelector(".umschalter");
    this._umschalter.addEventListener("click", () => {
      if (this._kartenEditor && typeof this._kartenEditor.toggleMode === "function") {
        this._kartenEditor.toggleMode();
        this._umschalterText();
      }
    });

    const platz = r.querySelector(".karte");
    const einsetzen = () => {
      const ed = document.createElement("hui-card-element-editor");
      ed.addEventListener("config-changed", (ev) => {
        ev.stopPropagation();
        if (!ev.detail || !ev.detail.config) return;
        this._config = Object.assign({}, this._config, { karte: ev.detail.config });
        this._melden();
      });
      // Nicht an den Dialog weiterreichen, sonst schaltet er seinen eigenen Code-Knopf um.
      ed.addEventListener("GUImode-changed", (ev) => {
        ev.stopPropagation();
        this._umschalterText();
      });
      platz.replaceChildren(ed);
      this._kartenEditor = ed;
      this._umschalter.hidden = typeof ed.toggleMode !== "function";
      this._aktualisieren();
    };
    if (customElements.get("hui-card-element-editor")) {
      einsetzen();
    } else {
      const zeit = setTimeout(() => {
        if (!this._kartenEditor) {
          platz.innerHTML =
            '<div class="hinweis">Die Karte im Rahmen lässt sich hier über den Code-Editor des Dialogs bearbeiten (Eintrag „karte:“).</div>';
        }
      }, 4000);
      customElements.whenDefined("hui-card-element-editor").then(() => {
        clearTimeout(zeit);
        einsetzen();
      });
    }
  }

  _umschalterText() {
    if (!this._kartenEditor || !this._umschalter) return;
    this._umschalter.textContent = this._kartenEditor.GUImode === false ? "Visuell bearbeiten" : "Als Code bearbeiten";
  }

  _aktualisieren() {
    if (this._form) {
      this._form.hass = this._hass;
      this._form.data = { titel: this._config.titel || "", icon: this._config.icon || "" };
    }
    if (this._kartenEditor) {
      this._kartenEditor.hass = this._hass;
      this._kartenEditor.lovelace = this._lovelace;
      this._kartenEditor.value = this._config.karte;
    }
  }

  _melden() {
    // Reihenfolge im YAML: type, titel, icon, sonstige Optionen, karte zuletzt.
    const c = this._config;
    const geordnet = { type: c.type };
    if (c.titel) geordnet.titel = c.titel;
    if (c.icon) geordnet.icon = c.icon;
    for (const [k, v] of Object.entries(c)) {
      if (!["type", "titel", "icon", "karte"].includes(k)) geordnet[k] = v;
    }
    geordnet.karte = c.karte;
    this._config = geordnet;
    this.dispatchEvent(new CustomEvent("config-changed", { detail: { config: geordnet }, bubbles: true, composed: true }));
  }
}

if (!customElements.get("pebs-rahmen-card")) customElements.define("pebs-rahmen-card", PebsRahmenCard);
if (!customElements.get("pebs-rahmen-card-editor")) customElements.define("pebs-rahmen-card-editor", PebsRahmenCardEditor);

window.customCards = window.customCards || [];
if (!window.customCards.some((c) => c.type === "pebs-rahmen-card")) {
  window.customCards.push({
    type: "pebs-rahmen-card",
    name: "peBs Rahmen mit Überschrift",
    description: "Legt eine Karte in einen Rahmen mit Überschrift und Icon – im Stil der peBs Familienaufgaben-Karte.",
    preview: false,
  });
}

console.info(
  `%c peBs Rahmen mit Überschrift %c v${VERSION} `,
  "color:#fff;background:#039be5;border-radius:3px 0 0 3px;padding:1px 4px",
  "color:#039be5;background:#e1f5fe;border-radius:0 3px 3px 0;padding:1px 4px"
);
