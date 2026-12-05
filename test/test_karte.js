// Simulierter Ablauf der Karte mit Attrappen für Browser und Home Assistant.
// Nachgebildet ist nur, was die Karte nutzt; ob das echte Home Assistant genau so aussieht, prüft
// dieser Test nicht. Aufruf: node test/test_karte.js peBs-rahmen-card.js
const fs = require("fs");
const vm = require("vm");
const assert = require("assert");

const kartenPfad = process.argv[2] || "peBs-rahmen-card.js";

// --- Mini-DOM ----------------------------------------------------------------
class Knoten {
  constructor() {
    this.childNodes = [];
    this.parentNode = null;
    this._lauscher = {};
  }
  get children() {
    return this.childNodes.filter((k) => k instanceof Element);
  }
  appendChild(k) {
    if (k.parentNode) k.parentNode.removeChild(k);
    k.parentNode = this;
    this.childNodes.push(k);
    return k;
  }
  removeChild(k) {
    this.childNodes = this.childNodes.filter((c) => c !== k);
    k.parentNode = null;
    return k;
  }
  replaceChildren(...neu) {
    for (const c of this.childNodes) c.parentNode = null;
    this.childNodes = [];
    for (const k of neu) this.appendChild(k);
  }
  set innerHTML(html) {
    this.replaceChildren();
    zerlegen(String(html), this);
  }
  get textContent() {
    return this.childNodes.map((c) => c.textContent).join("");
  }
  set textContent(t) {
    this.replaceChildren();
    if (t !== "" && t != null) this.appendChild(new Text(String(t)));
  }
  querySelector(sel) {
    return alleTreffer(this, sel)[0] || null;
  }
  querySelectorAll(sel) {
    return alleTreffer(this, sel);
  }
  addEventListener(typ, fn, opt) {
    (this._lauscher[typ] ||= []).push({ fn, once: !!(opt && opt.once) });
  }
  removeEventListener(typ, fn) {
    this._lauscher[typ] = (this._lauscher[typ] || []).filter((l) => l.fn !== fn);
  }
  dispatchEvent(ev) {
    if (!ev.target) ev.target = this;
    for (let k = this; k; k = k.parentNode || (k.host && ev.composed ? k.host : null)) {
      for (const l of [...(k._lauscher[ev.type] || [])]) {
        if (l.once) k.removeEventListener(ev.type, l.fn);
        l.fn.call(k, ev);
      }
      if (ev._gestoppt || !ev.bubbles) break;
    }
    return true;
  }
}
class Text extends Knoten {
  constructor(t) {
    super();
    this.data = t;
  }
  get textContent() {
    return this.data;
  }
}
class Element extends Knoten {
  constructor(tag) {
    super();
    this.localName = String(tag).toLowerCase();
    this.attribute = new Map();
    this.shadowRoot = null;
    const werte = new Map();
    this.style = {
      setProperty: (n, w) => werte.set(n, String(w)),
      removeProperty: (n) => werte.delete(n),
      getPropertyValue: (n) => werte.get(n) || "",
      get namen() {
        return [...werte.keys()];
      },
    };
  }
  setAttribute(n, w) {
    this.attribute.set(n, String(w));
  }
  getAttribute(n) {
    return this.attribute.has(n) ? this.attribute.get(n) : null;
  }
  hasAttribute(n) {
    return this.attribute.has(n);
  }
  removeAttribute(n) {
    this.attribute.delete(n);
  }
  get classList() {
    const s = new Set((this.getAttribute("class") || "").split(/\s+/).filter(Boolean));
    return { contains: (c) => s.has(c) };
  }
  get hidden() {
    return this.hasAttribute("hidden");
  }
  set hidden(w) {
    if (w) this.setAttribute("hidden", "");
    else this.removeAttribute("hidden");
  }
  attachShadow() {
    this.shadowRoot = new Knoten();
    this.shadowRoot.host = this;
    return this.shadowRoot;
  }
  click() {
    this.dispatchEvent(new CustomEvent("click", { bubbles: true }));
  }
}

function zerlegen(html, wurzel) {
  const stapel = [wurzel];
  const muster = /<style>([\s\S]*?)<\/style>|<!--[\s\S]*?-->|<\/([a-zA-Z][\w-]*)\s*>|<([a-zA-Z][\w-]*)([^>]*)>|([^<]+)/g;
  let t;
  while ((t = muster.exec(html))) {
    const oben = stapel[stapel.length - 1];
    if (t[1] !== undefined) {
      const st = document.createElement("style");
      st.appendChild(new Text(t[1]));
      oben.appendChild(st);
    } else if (t[2]) {
      if (stapel.length > 1) stapel.pop();
    } else if (t[3]) {
      const el = document.createElement(t[3]);
      for (const a of t[4].matchAll(/([^\s=]+)(?:="([^"]*)")?/g)) el.setAttribute(a[1], a[2] ?? "");
      oben.appendChild(el);
      stapel.push(el);
    } else if (t[5] && t[5].trim()) {
      oben.appendChild(new Text(t[5]));
    }
  }
}

function passt(el, teil) {
  if (teil === "*") return true;
  const m = teil.match(/^([a-zA-Z][\w-]*)?((?:\.[\w-]+)*)$/);
  if (!m) throw new Error(`Selektor in der Attrappe nicht nachgebildet: ${teil}`);
  if (m[1] && el.localName !== m[1].toLowerCase()) return false;
  return (m[2] || "").split(".").filter(Boolean).every((k) => el.classList.contains(k));
}

function alleTreffer(wurzel, sel) {
  const teile = sel.split(">").map((s) => s.trim());
  const alle = [];
  (function lauf(n) {
    for (const k of n.children) {
      alle.push(k);
      lauf(k);
    }
  })(wurzel);
  return alle.filter((el) => {
    if (!passt(el, teile[teile.length - 1])) return false;
    let akt = el;
    for (let i = teile.length - 2; i >= 0; i--) {
      akt = akt.parentNode;
      if (!(akt instanceof Element) || !passt(akt, teile[i])) return false;
    }
    return true;
  });
}

// --- Globale Attrappen ---------------------------------------------------------
const register = new Map();
const warten = new Map();
let naechsterTag = null;

global.window = global;
global.HTMLElement = class extends Element {
  constructor() {
    super(naechsterTag || "x-unbekannt");
  }
};
global.customElements = {
  define(name, klasse) {
    register.set(name, klasse);
    (warten.get(name) || []).forEach((f) => f());
  },
  get(name) {
    return register.get(name);
  },
  whenDefined(name) {
    if (register.has(name)) return Promise.resolve();
    return new Promise((f) => warten.set(name, [...(warten.get(name) || []), f]));
  },
};
global.document = {
  createElement(tag) {
    const klasse = register.get(String(tag).toLowerCase());
    if (!klasse) return new Element(tag);
    naechsterTag = tag;
    try {
      return new klasse();
    } finally {
      naechsterTag = null;
    }
  },
};
global.CustomEvent = class {
  constructor(type, init = {}) {
    this.type = type;
    this.detail = init.detail;
    this.bubbles = !!init.bubbles;
    this.composed = !!init.composed;
  }
  stopPropagation() {
    this._gestoppt = true;
  }
};
const infos = [];
global.console = { ...console, info: (...a) => infos.push(a.join(" ")) };

// Innere Karte, wie sie Home Assistant über createCardElement liefern würde
let gebaut = 0;
customElements.define(
  "test-karte",
  class extends HTMLElement {
    setConfig(c) {
      this.config = c;
      this.nr = ++gebaut;
    }
    set hass(h) {
      this._hass = h;
    }
    get hass() {
      return this._hass;
    }
    getCardSize() {
      return 7;
    }
    getGridOptions() {
      return this.config.feste_zeilen ? { columns: "full", rows: 6, min_rows: 4 } : { columns: "full", rows: "auto" };
    }
  }
);
global.loadCardHelpers = async () => ({
  createCardElement(cfg) {
    const el = document.createElement(cfg.type.replace(/^custom:/, ""));
    if (typeof el.setConfig === "function") el.setConfig(cfg);
    return el;
  },
});

// Editor-Bausteine von Home Assistant
customElements.define("ha-form", class extends HTMLElement {});
customElements.define(
  "hui-card-element-editor",
  class extends HTMLElement {
    constructor() {
      super();
      this.GUImode = true;
    }
    toggleMode() {
      this.GUImode = !this.GUImode;
      this.dispatchEvent(new CustomEvent("GUImode-changed", { bubbles: true, composed: true, detail: { guiMode: this.GUImode } }));
    }
  }
);

vm.runInThisContext(fs.readFileSync(kartenPfad, "utf8"), { filename: kartenPfad });

const ruhe = () => new Promise((f) => setImmediate(f));

// --- Abläufe -------------------------------------------------------------------
(async () => {
  const VERSION = fs.readFileSync(kartenPfad, "utf8").match(/const VERSION = "([^"]+)"/)[1];
  assert(infos.some((z) => z.includes(VERSION)), "Versionsmeldung in der Konsole fehlt");
  assert(window.customCards.some((c) => c.type === "pebs-rahmen-card" && c.name === "peBs Rahmen mit Überschrift"));

  const Karte = customElements.get("pebs-rahmen-card");
  assert(Karte, "pebs-rahmen-card ist nicht registriert");

  // Ohne Karte: verständlicher Fehler
  assert.throws(() => document.createElement("pebs-rahmen-card").setConfig({ titel: "x" }), /karte/);

  // Kopf und innere Karte
  const k = document.createElement("pebs-rahmen-card");
  const hass = { states: {} };
  k.hass = hass;
  k.setConfig({ type: "custom:pebs-rahmen-card", titel: " Familienkalender ", icon: "mdi:calendar-month-outline", karte: { type: "custom:test-karte" } });
  const r = k.shadowRoot;
  assert.strictEqual(r.querySelector(".titel").textContent, "Familienkalender");
  assert.strictEqual(r.querySelector(".titelzeile > ha-icon").getAttribute("icon"), "mdi:calendar-month-outline");
  assert(!r.querySelector(".kopf").hidden && !r.querySelector(".titelzeile > ha-icon").hidden);
  const stil = r.querySelector("style").textContent;
  for (const regel of [
    ".kopf { padding: 12px 12px 0 16px; }",
    "--mdc-icon-size: var(--pebs-rahmen-icon, 24px); color: var(--primary-color)",
    "font-size: var(--pebs-rahmen-titel, 20px); font-weight: var(--pebs-rahmen-staerke, 500)",
    "--ha-card-border-width: 0px; --ha-card-box-shadow: none;",
    "@media (max-width: 480px) { .titel { font-size: var(--pebs-rahmen-titel-schmal, 18px); } }",
  ]) {
    assert(stil.includes(regel), `Stilregel fehlt: ${regel}`);
  }
  assert(!/--ha-card-border-radius/.test(stil), "Rundungen der inneren Karte dürfen nicht angefasst werden");
  const kopfStil = r.querySelector(".kopf").style;
  assert.deepStrictEqual(kopfStil.namen, [], "ohne Angaben gelten die Standardwerte aus dem CSS");

  // Schriftgröße und -stärke
  const k3 = document.createElement("pebs-rahmen-card");
  const stil3 = () => k3.shadowRoot.querySelector(".kopf").style;
  k3.setConfig({ titel: "T", titel_groesse: 24, titel_staerke: "fett", karte: { type: "custom:test-karte" } });
  assert.strictEqual(stil3().getPropertyValue("--pebs-rahmen-titel"), "24px");
  assert.strictEqual(stil3().getPropertyValue("--pebs-rahmen-titel-schmal"), "21.6px");
  assert.strictEqual(stil3().getPropertyValue("--pebs-rahmen-icon"), "29px");
  assert.strictEqual(stil3().getPropertyValue("--pebs-rahmen-staerke"), "700");
  k3.setConfig({ titel: "T", titel_groesse: "18px", titel_staerke: "550", karte: { type: "custom:test-karte" } });
  assert.strictEqual(stil3().getPropertyValue("--pebs-rahmen-titel"), "18px");
  assert.strictEqual(stil3().getPropertyValue("--pebs-rahmen-staerke"), "600");
  k3.setConfig({ titel: "T", titel_groesse: 20, titel_staerke: 500, karte: { type: "custom:test-karte" } });
  assert.deepStrictEqual(stil3().namen, [], "Standardwerte setzen keine Variablen");
  k3.setConfig({ titel: "T", titel_groesse: "riesig", titel_staerke: 1000, karte: { type: "custom:test-karte" } });
  assert.deepStrictEqual(stil3().namen, [], "ungültige Werte fallen auf den Standard zurück");
  await ruhe();
  const innen = r.querySelector(".inhalt").children[0];
  assert(innen && innen.localName === "test-karte", "innere Karte fehlt");
  assert.strictEqual(innen.hass, hass);
  const hass2 = { states: { a: 1 } };
  k.hass = hass2;
  assert.strictEqual(innen.hass, hass2, "hass wird nicht durchgereicht");
  k.preview = true;
  k.editMode = true;
  assert(innen.preview === true && innen.editMode === true);

  // Größe und Raster
  assert.strictEqual(await k.getCardSize(), 8);
  assert.deepStrictEqual(k.getGridOptions(), { columns: "full", rows: "auto", min_columns: 3 });

  // Nur Überschrift geändert: dieselbe innere Karte
  k.setConfig({ type: "custom:pebs-rahmen-card", titel: "Neu", karte: { type: "custom:test-karte" } });
  await ruhe();
  assert.strictEqual(r.querySelector(".inhalt").children[0], innen, "innere Karte unnötig neu gebaut");
  assert(r.querySelector(".titelzeile > ha-icon").hidden, "Icon müsste ohne icon verborgen sein");
  assert.strictEqual(r.querySelector(".titelzeile > ha-icon").getAttribute("icon"), null);

  // Innere Karte geändert: neu gebaut, feste Zeilen bekommen eine Zeile dazu
  k.setConfig({ type: "custom:pebs-rahmen-card", karte: { type: "custom:test-karte", feste_zeilen: true } });
  await ruhe();
  const innen2 = r.querySelector(".inhalt").children[0];
  assert(innen2 !== innen && innen2.hass === hass2 && innen2.preview === true);
  assert(r.querySelector(".kopf").hidden, "ohne titel und icon kein Kopf");
  assert.deepStrictEqual(k.getGridOptions(), { columns: "full", rows: 7, min_columns: 3, min_rows: 5 });

  // ll-rebuild baut neu und läuft nicht weiter nach oben
  let nachOben = false;
  k.addEventListener("ll-rebuild", () => (nachOben = true));
  innen2.dispatchEvent(new CustomEvent("ll-rebuild", { bubbles: true, composed: true }));
  await ruhe();
  assert(r.querySelector(".inhalt").children[0] !== innen2, "ll-rebuild hat nicht neu gebaut");
  assert(!nachOben, "ll-rebuild läuft bis zum Dashboard durch");

  // Stub für die Kartenauswahl
  const stub = Karte.getStubConfig();
  assert(stub.karte && stub.karte.type && stub.titel);

  // --- Editor
  const ed = Karte.getConfigElement();
  assert.strictEqual(ed.localName, "pebs-rahmen-card-editor");
  const meldungen = [];
  let guiNachAussen = false;
  ed.addEventListener("config-changed", (ev) => meldungen.push(JSON.parse(JSON.stringify(ev.detail.config))));
  ed.addEventListener("GUImode-changed", () => (guiNachAussen = true));
  ed.hass = hass;
  ed.lovelace = { config: {} };
  ed.setConfig({ type: "custom:pebs-rahmen-card", titel: "A", icon: "mdi:x", grid_options: { columns: 12 }, karte: { type: "custom:test-karte" } });
  const form = ed.shadowRoot.querySelector("ha-form");
  const innenEd = ed.shadowRoot.querySelector("hui-card-element-editor");
  const namen = (schema) => schema.flatMap((s) => (s.schema ? namen(s.schema) : [s.name]));
  assert.deepStrictEqual(form.data, { titel: "A", icon: "mdi:x", titel_groesse: 20, titel_staerke: "500" });
  assert.deepStrictEqual(namen(form.schema), ["titel", "icon", "titel_groesse", "titel_staerke"]);
  assert.strictEqual(form.computeLabel({ name: "titel" }), "Überschrift");
  assert.strictEqual(form.computeLabel({ name: "titel_groesse" }), "Schriftgröße");
  assert.strictEqual(form.computeLabel({ name: "titel_staerke" }), "Schriftstärke");
  assert.deepStrictEqual(innenEd.value, { type: "custom:test-karte" });
  assert(innenEd.hass === hass && innenEd.lovelace && form.hass === hass);

  form.dispatchEvent(new CustomEvent("value-changed", { bubbles: true, composed: true, detail: { value: { titel: "B", icon: "" } } }));
  assert.deepStrictEqual(meldungen.pop(), { type: "custom:pebs-rahmen-card", titel: "B", grid_options: { columns: 12 }, karte: { type: "custom:test-karte" } });

  innenEd.dispatchEvent(new CustomEvent("config-changed", { bubbles: true, composed: true, detail: { config: { type: "custom:test-karte", tage: 7 } } }));
  const letzte = meldungen.pop();
  assert.deepStrictEqual(Object.keys(letzte), ["type", "titel", "grid_options", "karte"], "Reihenfolge im YAML");
  assert.deepStrictEqual(letzte.karte, { type: "custom:test-karte", tage: 7 });

  // Schriftgröße und -stärke im Editor: eigene Werte ins YAML, Standardwerte nicht
  const wertAendern = (value) => form.dispatchEvent(new CustomEvent("value-changed", { bubbles: true, composed: true, detail: { value } }));
  wertAendern({ titel: "B", icon: "", titel_groesse: 26, titel_staerke: "700" });
  const mitSchrift = meldungen.pop();
  assert.deepStrictEqual(Object.keys(mitSchrift), ["type", "titel", "titel_groesse", "titel_staerke", "grid_options", "karte"]);
  assert(mitSchrift.titel_groesse === 26 && mitSchrift.titel_staerke === 700, "Zahlen statt Text im YAML");
  wertAendern({ titel: "B", icon: "", titel_groesse: 20, titel_staerke: "500" });
  const ohneSchrift = meldungen.pop();
  assert(!("titel_groesse" in ohneSchrift) && !("titel_staerke" in ohneSchrift), "Standardwerte gehören nicht ins YAML");
  ed.setConfig({ type: "custom:pebs-rahmen-card", titel_staerke: 600, karte: { type: "custom:test-karte" } });
  const auswahl = form.schema.find((s) => s.type === "grid").schema.find((s) => s.name === "titel_staerke").selector.select.options;
  assert(auswahl.some((o) => o.value === "600") && form.data.titel_staerke === "600", "Stärke aus dem YAML fehlt in der Auswahl");

  const knopf = ed.shadowRoot.querySelector(".umschalter");
  assert(!knopf.hidden);
  knopf.click();
  assert.strictEqual(knopf.textContent, "Visuell bearbeiten");
  assert(!guiNachAussen, "GUImode-changed der inneren Karte erreicht den Dialog");
  knopf.click();
  assert.strictEqual(knopf.textContent, "Als Code bearbeiten");

  console.log(`Alle Abläufe in Ordnung (Version ${VERSION}).`);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
