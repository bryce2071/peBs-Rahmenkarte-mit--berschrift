# Hinweise für Claude

## Versionsnummern und Releases

- Jede Änderung an `peBs-rahmen-card.js` bekommt eine neue Versionsnummer `x.y.z`: Fehlerbehebung → z, neue Funktion → y, große Umstellung → x.
- Die Nummer steht hier:
  - `peBs-rahmen-card.js` (`VERSION`)
- Nach dem Push auf `main` legt die Action „Release“ (`.github/workflows/release.yml`) Tag und GitHub-Release mit dieser Nummer an (ohne „v“, z. B. `1.4.0`). Die Commit-Texte seit dem letzten Release werden zu den Release-Notes, die Home Assistant im Update-Dialog zeigt – deshalb als Betreff „x.y.z: Was ist neu“ und darunter kurz auf Deutsch, was sich ändert.
- Ohne neue Nummer gibt es kein Release, und der Marketplace in Home Assistant bietet kein Update an; die Action schlägt dann fehl. Tags und Releases nicht von Hand anlegen oder verschieben.
- In Home Assistant installieren: warten, bis GitHub das Release in der Liste zeigt (`gh api repos/bryce2071/peBs-Rahmenkarte-mit--berschrift/releases --jq '.[0].tag_name'` ergibt `x.y.z`, ohne gültiges `gh` geht auch `git ls-remote --tags https://github.com/bryce2071/peBs-Rahmenkarte-mit--berschrift`; das dauert manchmal einige Minuten, vorher sieht es der Marketplace nicht), dann im Marketplace `update_information` und `download` für dieses Repo, danach die App bzw. den Browser neu laden.

## Wie die Karte arbeitet

- Der Kopf ist eine Kopie von `.kopf` / `.titelzeile` / `.titel` aus der Familienaufgaben-Karte (`custom_components/familienaufgaben/frontend/familienaufgaben-karte.js` im Repo `peBs-ha_familytasks`): Polster 12 px oben, 16 px links, Zeile mindestens 36 px hoch (dort bestimmt der 36-px-Zahnradknopf die Höhe), Icon 24 px in `--primary-color`, Lücke 8 px, Titel 20 px / 500, bis 480 px Breite 18 px. Unten 0 statt 4 px, weil hier keine Zahlen-Chips folgen. Ändert sich der Kopf dort, hier nachziehen.
- Die innere Karte entsteht über `window.loadCardHelpers().createCardElement(karte)`. Neu gebaut wird sie nur, wenn sich `karte` ändert, nicht bei Überschrift oder Icon. `hass`, `preview` und `editMode` reicht die Karte durch, `ll-rebuild` baut neu.
- Den Rahmen der inneren Karte nehmen `--ha-card-border-width: 0px` und `--ha-card-box-shadow: none` weg. `--ha-card-border-radius` bleibt bewusst unangetastet: Calendar Card Pro rundet damit ihre Termine.
- `getGridOptions` übernimmt die Werte der inneren Karte und gibt festen Zeilenzahlen eine Zeile für den Kopf dazu.
- Der Editor nutzt `ha-form` (Überschrift, Icon) und für die innere Karte Home Assistants internes `hui-card-element-editor` (wie der Stapel- und der Bedingungs-Editor). Fehlt dieses Element, zeigt er nach 4 s einen Hinweis auf den Code-Editor. `GUImode-changed` der inneren Karte wird abgefangen, sonst schaltet der Dialog seinen eigenen Code-Knopf um.
- `test/test_karte.js` spielt Kopf, innere Karte, Rasteroptionen und Editor mit Attrappen durch: `node test/test_karte.js peBs-rahmen-card.js` (läuft auch in der Action „Prüfen“).
