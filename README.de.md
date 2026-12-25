# Dauerbetrieb

Mit Dauerbetrieb arbeitet Claude Code einen Masterplan oder großen Auftrag bis zum Ende ab, ohne Rückfragen und Zwischenberichte. English: [README.md](README.md)

[![Tests](https://github.com/Canni22/dauerbetrieb/actions/workflows/tests.yml/badge.svg)](https://github.com/Canni22/dauerbetrieb/actions/workflows/tests.yml)

![Claude Code ist mit dem ersten Punkt fertig und fragt, ob es weitermachen soll. Das Plugin schickt es zum nächsten offenen Punkt, bis der ganze Plan erledigt ist.](docs/demo-de.gif)

Nach der Installation fragt Claude einmal, ob eingeschaltet werden soll. Bei Ja arbeitet jedes neue Fenster so. Bei Nein ändert sich nichts.

## Installieren

In Claude Code:

```
/plugin install dauerbetrieb --marketplace Canni22/dauerbetrieb
```

Bei älteren Versionen von Claude Code in zwei Schritten:

```
/plugin marketplace add Canni22/dauerbetrieb
/plugin install dauerbetrieb@code-labor
```

Oder du öffnest [claude.ai/plugins](https://claude.ai/plugins), wählst „Add marketplace“ und gibst `Canni22/dauerbetrieb` ein. Mit demselben Konto ist das Plugin dann auch in Claude Code da.

Eine neue Version holst du so: `/plugin` eintippen, zu „Marketplaces“ gehen, `code-labor` wählen, dann „Update marketplace“.

## Befehle

| Befehl | Wirkung |
| - | - |
| `/dauerbetrieb:on` | Für alle Fenster einschalten |
| `/dauerbetrieb:off` | Ausschalten und vorherige Einstellungen zurückholen |
| `/dauerbetrieb:status` | Einstellungen und Fortschritt anzeigen |
| `/dauerbetrieb:start plan.md` | Einen Plan in diesem Fenster abarbeiten. Geht auch, wenn das Plugin aus ist |

Lauf anhalten: `stopp` schreiben. Sofort unterbrechen: Esc drücken.

Du willst hören, wann ein Lauf fertig ist? [Calm Agent Sounds](https://github.com/Canni22/calm-agent-sounds) spielt am Ende einen leisen Ton, und wirklich erst dann.

## Beispiele

1. `/dauerbetrieb:start docs/masterplan.md`
2. „Arbeite alle offenen Punkte in der CLAUDE.md ab, bis alles fertig ist.“
3. „Bau das Einstellungsmenü aus dem Plan, teste es und mach dann mit der Karte weiter.“

## Was sich im eingeschalteten Zustand ändert

Das Plugin ändert `~/.claude/settings.json`, aber erst, nachdem du eingeschaltet hast. Vorher legt es eine Sicherung an, danach prüft es jeden Wert nach.

| Einstellung in `/config` | Wert | Schlüssel |
| - | - | - |
| Idle compaction | off | `idleCompaction` |
| Session recap | off | `awaySummaryEnabled` |
| Question auto-continue timeout | 60s | `askUserQuestionTimeout` |
| Continue automatically at usage limit | on | `autoContinueAtUsageLimit` |
| Push when actions required | off | `inputNeededNotifEnabled` |
| Push when Claude decides | off | `agentPushNotifEnabled` |
| Show tips | off | `spinnerTipsEnabled` |
| Prompt suggestions | off | `promptSuggestionEnabled` |
| Local notifications | off | `preferredNotifChannel` |
| Dialog expiry | 5m, nur wenn vorher never eingestellt war | `dialogExpiry` |

Was du zwischendurch selbst umstellst, bleibt beim Ausschalten so.

**Berechtigungen werden nie geändert.** Das Plugin fasst weder `permissions` noch den Default permission mode oder den Auto-Modus an und beantwortet nie eine Erlaubnisabfrage für dich.

## So läuft ein Dauerlauf

Claude führt in deinem Projekt die Arbeitsliste `DAUERBETRIEB.md`. Punkte sind mit `[ ]` offen, `[x]` fertig und geprüft, `[-]` bewusst nicht gebaut oder `[!]` braucht dich markiert. Auch die Entscheidungen, die Claude selbst trifft, stehen dort.

- Solange Punkte offen sind, schickt das Plugin Claude zum nächsten, wenn es aufhören will.
- Rückfragen sind im Lauf gesperrt. Design- und Technikfragen entscheidet Claude selbst und schreibt sie auf.
- Löschen fremder Dateien, Veröffentlichen, Pushen, Bezahlen, Konten, Zugangsdaten und Berechtigungen bleiben tabu, außer du hast es ausdrücklich verlangt. Solche Punkte bekommen `[!]`.
- Ändert sich die Liste fünfmal hintereinander nicht, hält der Lauf an, statt dein Limit zu verbrauchen.
- Ein Lauf gehört zu einem Fenster. Andere Fenster bleiben frei für normale Fragen.

## Kosten

Lange Läufe verbrauchen viele Tokens. Sie können dein Nutzungslimit aufbrauchen, und bei API-Abrechnung kosten sie echtes Geld. Fang mit einer kurzen Liste an.

## Was läuft und was gespeichert wird

Ein lokales Skript, `scripts/dauerbetrieb.mjs`, gestartet über Hooks: wenn ein Fenster aufgeht, wenn du eine Nachricht oder einen Befehl schickst, nachdem Claude eine Datei schreibt oder eine Frage stellt, und wenn Claude aufhören will. Es hat keinen Netzwerkzugriff und sammelt keine Daten. Zustand, Sicherungen und Laufdaten liegen in `~/.claude/dauerbetrieb/`.

## Voraussetzungen

- Claude Code ab 2.1.290, im Terminal, in VS Code oder im Code-Tab der Desktop-App
- Node.js ab Version 18

Jede Änderung wird unter Windows, macOS und Linux im echten Claude Code getestet, mit vorgegebenen Antworten statt eines Modells. Kontodaten sind nicht beteiligt.

In normalen Claude-Chats gibt es nur die Anleitung von `/dauerbetrieb:start`. Der automatische Teil braucht Claude Code.

## Fassung nur mit Skills

Im Ordner [skills-only](skills-only) liegt eine kleinere Fassung für Anthropics Plugin-Verzeichnis, das Hooks und Skripte nur von verifizierten Organisationen annimmt. Sie enthält `/dauerbetrieb:start` und `/dauerbetrieb:status`, wirkt nur in dem Fenster, in dem du sie startest, und ändert keine Einstellungen. Der Rest dieser Seite beschreibt die volle Fassung.

## Deinstallieren

Zuerst `/dauerbetrieb:off`, damit deine alten Einstellungen zurückkommen, dann das Plugin entfernen. Den Ordner `~/.claude/dauerbetrieb/` kannst du danach löschen.

## Wenn etwas nicht klappt

- **Claude fragt nach der Installation nicht:** neues Fenster öffnen und eine Nachricht schicken. Oder `/dauerbetrieb:on` eingeben.
- **„node“ wurde nicht gefunden:** Node.js installieren und Claude Code neu starten.
- **„settings.json lässt sich nicht lesen“:** In der Datei steckt ein Tippfehler. Das Plugin ändert sie dann nicht. Fehler beheben und noch einmal versuchen.
- **Claude wartet trotzdem auf Erlaubnis:** Das ist der eigene Schutz von Claude Code. In `/config` zeigt „Default permission mode“ den aktuellen Modus; darüber entscheidest du selbst.

## Kontakt

CODE LABOR, contact@code-labor.com
