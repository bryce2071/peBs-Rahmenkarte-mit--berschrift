# Rahmen mit Überschrift

Legt eine beliebige Karte in einen Rahmen mit Überschrift und Icon, im selben Stil wie der Kopf der
peBs Familienaufgaben-Karte: Icon 24 px in der Primärfarbe, Titel 20 px halbfett, gleiche Abstände. Die
innere Karte verliert ihren eigenen Rahmen, sodass beides wie eine Karte aussieht. So bekommen auch Karten
ohne Icon- oder Schriftoptionen, z. B. Calendar Card Pro, denselben Kopf wie die Familienaufgaben.

*English: Wraps any card in a frame with a title and an icon, styled like the header of the peBs family
tasks card. The inner card loses its own border, so both look like one card. German user interface.*

## Installation

1. **Einstellungen → Marketplace → Über Link hinzufügen** und
   `https://github.com/bryce2071/peBs-Rahmenkarte-mit--berschrift` eintragen (Typ *Dashboard*), dann
   **peBs Rahmen mit Überschrift** herunterladen. Die Ressource trägt der Marketplace selbst ein.
2. Browser bzw. App einmal neu laden. Danach steht „peBs Rahmen mit Überschrift“ in der Kartenauswahl.

## Einrichten

Im Karten-Editor stehen oben **Überschrift** und **Icon**, darunter der Editor der Karte im Rahmen. Mit
**Als Code bearbeiten** wechselt er für die innere Karte in den Code-Editor. Eine schon vorhandene Karte
setzt du im Code-Editor des Dialogs unter `karte:` ein.

## Beispiel

```yaml
type: custom:pebs-rahmen-card
titel: Familienkalender
icon: mdi:calendar-month-outline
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
| `karte` | die Karte im Rahmen, mit ihrem `type:` |

Ohne `titel` und `icon` zeigt die Karte keinen Kopf, nur den gemeinsamen Rahmen.

## Hinweise

- Den eigenen Titel der inneren Karte weglassen, sonst stehen zwei Überschriften untereinander.
- Auf schmalen Bildschirmen (bis 480 px) ist die Überschrift wie bei den Familienaufgaben 18 px groß.
- Die innere Karte verliert nur Rahmenlinie und Schatten. Die Rundungen bleiben, weil manche Karten sie
  innen nutzen, z. B. Calendar Card Pro für ihre Termine.
- Wer die Datei vorher von Hand eingebunden hatte (`/local/peBs-rahmen-card/peBs-rahmen-card.js`),
  entfernt diese Ressource (**Einstellungen → Dashboards → ⋮ → Ressourcen**), sonst lädt der Browser die
  ältere Fassung.

## Lizenz

MIT
