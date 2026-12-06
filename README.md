# Rahmen mit Überschrift

Legt eine beliebige Karte in einen Rahmen mit Überschrift und Icon. Ohne weitere Angaben sieht der Kopf
aus wie bei der peBs Familienaufgaben-Karte: Icon 24 px in der Primärfarbe, Titel 20 px in mittlerer
Schriftstärke (500), gleiche Abstände. Schriftgröße und Schriftstärke der Überschrift lassen sich
einstellen. Die innere Karte verliert ihren eigenen Rahmen, sodass beides wie eine Karte aussieht. So
bekommen auch Karten ohne Icon- oder Schriftoptionen, z. B. Calendar Card Pro, denselben Kopf wie die
Familienaufgaben.

*English: Wraps any card in a frame with a title and an icon, styled like the header of the peBs family
tasks card by default; font size and weight of the title can be set. The inner card loses its own
border, so both look like one card. German user interface.*

## Installation

1. **Einstellungen → Marketplace → Über Link hinzufügen** und
   `https://github.com/bryce2071/peBs-Rahmenkarte-mit--berschrift` eintragen (Typ *Dashboard*), dann
   **peBs Rahmen mit Überschrift** herunterladen. Die Ressource trägt der Marketplace selbst ein.
2. Browser bzw. App einmal neu laden. Danach steht „peBs Rahmen mit Überschrift“ in der Kartenauswahl.

## Einrichten

Im Karten-Editor stehen oben **Überschrift**, **Icon**, **Schriftgröße** und **Schriftstärke**, darunter
der Editor der Karte im Rahmen. Mit **Als Code bearbeiten** wechselt er für die innere Karte in den
Code-Editor. Eine schon vorhandene Karte setzt du im Code-Editor des Dialogs unter `karte:` ein.

## Beispiel

```yaml
type: custom:pebs-rahmen-card
titel: Familienkalender
icon: mdi:calendar-month-outline
titel_groesse: 22   # optional, Standard 20
titel_staerke: 700  # optional, Standard 500
grid_options:
  columns: 12
karte:
  type: custom:calendar-card-pro
  entities:
    - calendar.familie
  days_to_show: 14
```

## YAML-Felder

| Feld | Bedeutung |
|---|---|
| `titel` | Überschrift (optional) |
| `icon` | Icon vor der Überschrift, z. B. `mdi:calendar-month-outline` (optional) |
| `titel_groesse` | Schriftgröße der Überschrift in px, 8 bis 72 (optional, Standard 20). Das Icon wächst mit: 1,2-mal so groß wie die Schrift |
| `titel_staerke` | Schriftstärke 100 bis 900 oder `leicht`, `normal`, `mittel`, `halbfett`, `fett` (optional, Standard 500 = mittel) |
| `karte` | die Karte im Rahmen, mit ihrem `type:` |

Ohne `titel` und `icon` zeigt die Karte keinen Kopf, nur den gemeinsamen Rahmen. Standardwerte schreibt der
Editor nicht ins YAML.

## Hinweise

- Den eigenen Titel der inneren Karte weglassen, sonst stehen zwei Überschriften untereinander.
- Auf schmalen Bildschirmen (bis 480 px) wird die Überschrift um ein Zehntel kleiner, aus 20 px werden wie
  bei den Familienaufgaben 18 px.
- Die Auswahl im Editor bietet Leicht (300), Normal (400), Mittel (500) und Fett (700). Andere Stärken gehen
  per YAML; ob 600 sichtbar anders aussieht als 700, hängt davon ab, welche Schnitte die Schrift hat.
- Die innere Karte verliert nur Rahmenlinie und Schatten. Die Rundungen bleiben, weil manche Karten sie
  innen nutzen, z. B. Calendar Card Pro für ihre Termine.
- Wer die Datei vorher von Hand eingebunden hatte (`/local/peBs-rahmen-card/peBs-rahmen-card.js`),
  entfernt diese Ressource (**Einstellungen → Dashboards → ⋮ → Ressourcen**), sonst lädt der Browser die
  ältere Fassung.

## Lizenz

MIT

## Haftungsausschluss

Privates Hobbyprojekt – kostenlos und ohne Gewähr. Die Nutzung erfolgt auf eigene Gefahr; prüfe Ergebnisse und
Einstellungen selbst, bevor du dich darauf verlässt.

*Private hobby project, provided free of charge and without any warranty – use at your own risk.*
