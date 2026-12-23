/**
 * Every text the plugin shows or hands to Claude, in German and English.
 * This file is the place to change the working rules.
 */

const de = {
  running: 'läuft',
  paused: 'pausiert',
  done: 'fertig',
  waiting: 'wartet auf dich',

  limits:
    'Grenzen, sie gelten immer: Ohne ausdrücklichen Auftrag nichts löschen, was du nicht selbst angelegt hast; nichts veröffentlichen, pushen, deployen oder versenden; ' +
    'nichts kaufen oder bezahlen; keine Konten, Zugangsdaten, Berechtigungen oder Sicherheitseinstellungen anfassen; nicht außerhalb des Projektordners arbeiten. ' +
    'Solche Punkte markierst du mit [!] und nimmst den nächsten. Eine unbeantwortete oder abgelaufene Frage ist keine Zustimmung. ' +
    'Lehnt Claude Code etwas ab, versuche es nicht auf einem anderen Weg.',

  rules: (limits) => `Der Nutzer hat den Dauerbetrieb eingeschaltet (Plugin „Dauerbetrieb“). Für Arbeitsaufträge gilt in diesem Fenster:

1. Keine Rückfragen, keine Zwischenberichte, keine Bitte um Feedback. Fehlt eine Angabe, nimm die sinnvollste Annahme, halte sie fest und arbeite weiter.
2. Offene Design-, Balancing- und Technikfragen entscheidest du selbst nach Best Practice und notierst sie in einer Zeile.
3. Warte nie auf manuelle Tests. Prüfe mit automatischen Tests, Builds, Logs und eigenen Skripten. Fehler sofort analysieren, beheben, neu bauen, neu prüfen.
4. Ist ein Punkt fertig, nimm ohne Pause den nächsten offenen Punkt aus dem Masterplan oder der CLAUDE.md.
5. Dateien anlegen, Code ändern, refaktorieren und Projektbefehle ausführen: ohne Rückbestätigung.

${limits}

Bei einem Masterplan oder einem Auftrag mit mehreren Schritten lade zuerst den Skill „dauerbetrieb:start“ und führe die Arbeitsliste DAUERBETRIEB.md. Reine Fragen beantwortest du ganz normal, ohne Liste. Sagt der Nutzer „stopp“ oder „Pause“, hörst du sofort auf. Antworte in der Sprache des Nutzers.`,

  ask: (n) => `Das Plugin „Dauerbetrieb“ ist installiert, aber der Nutzer hat noch nicht entschieden, ob es laufen soll. Stell ihm deshalb vor allem anderen genau eine Frage mit AskUserQuestion:

- header: „Dauerbetrieb“
- question: „Soll Claude ab jetzt im Dauerbetrieb arbeiten? Aufträge laufen dann in jedem Fenster ohne Rückfragen und Zwischenberichte bis zum Ende durch.“
- Antwort 1: label „Einschalten“, description „Stellt ${n} Einstellungen um, mit Sicherung. Lange Läufe können dein Nutzungslimit aufbrauchen, bei API-Abrechnung kosten sie Geld.“
- Antwort 2: label „Aus lassen“, description „Es ändert sich nichts. Später einschalten mit /dauerbetrieb:on.“

Schreibt der Nutzer kein Deutsch, übersetze die Texte und nenne die Antworten genau „Turn on“ und „Leave off“; der header bleibt gleich. Das Plugin liest die Antwort selbst aus der Karte. Schalte nichts selbst ein. Bleibt die Frage unbeantwortet, bleibt der Dauerbetrieb aus. Steht dir AskUserQuestion nicht zur Verfügung, weise in einem Satz auf /dauerbetrieb:on hin. Danach bearbeitest du die Nachricht des Nutzers wie gewohnt.`,

  askNotice: 'Dauerbetrieb ist installiert und noch aus. Claude fragt gleich, ob er eingeschaltet werden soll.',

  result: 'Ergebnis von Dauerbetrieb (schon ausgeführt):',
  onOk: (n) => `Dauerbetrieb ist an. Alle ${n} Einstellungen sind gesetzt und nachgeprüft.`,
  onPartly: (names) => `Dauerbetrieb ist an, aber diese Werte wurden nicht übernommen: ${names}.`,
  onFailed: (file, why) => `Nicht eingeschaltet: ${file} lässt sich nicht lesen (${why}). Es wurde nichts geändert.`,
  backup: (file) => `Sicherung der alten Einstellungen: ${file}`,
  noBackup: 'Es gab vorher keine settings.json.',
  onEnd: 'Neue Fenster übernehmen alles automatisch. Wieder ausschalten: /dauerbetrieb:off.',

  offNothing: 'Dauerbetrieb ist aus. An den Einstellungen wurde nichts geändert. Einschalten: /dauerbetrieb:on.',
  offRestored: 'Dauerbetrieb ist aus. Deine vorherigen Einstellungen sind wiederhergestellt.',
  offKept: (names) => `Unverändert gelassen, weil du sie inzwischen selbst umgestellt hast: ${names}.`,
  offUnreadable: (file, why, dir) => `Dauerbetrieb ist aus, aber ${file} lässt sich nicht lesen (${why}). Die alten Werte liegen in ${dir}.`,
  offEnd: 'Laufende Fenster hören nach dem aktuellen Schritt auf. Wieder einschalten: /dauerbetrieb:on.',
  offDontAsk: 'Frag nicht noch einmal danach.',
  staysOff: 'Dauerbetrieb bleibt vorerst aus. Einschalten kann ihn der Nutzer mit /dauerbetrieb:on.',

  permsDefault: 'Berechtigungen ändert das Plugin nicht. Der Default permission mode steht auf Standard, in aktuellen Versionen ist das Auto.',
  permsAuto: 'Berechtigungen ändert das Plugin nicht. Der Default permission mode steht auf auto.',
  permsOther: (mode) => `Berechtigungen ändert das Plugin nicht. Der Default permission mode steht auf ${mode}. Fragt Claude Code dir zu oft nach Erlaubnis, stell ihn in /config selbst auf Auto.`,
  permsPlan: 'Use auto mode during plan steht auf off. Auch das stellst du bei Bedarf in /config selbst um.',

  isOn: (since) => `Dauerbetrieb ist an, seit ${new Date(since).toLocaleString('de-DE')}.`,
  isOff: 'Dauerbetrieb ist aus.',
  undecided: 'Dauerbetrieb ist noch nicht entschieden und damit aus.',
  unreadable: (file, why) => `Achtung: ${file} lässt sich nicht lesen (${why}).`,
  unset: 'Standard',
  target: (v) => ` (im Dauerbetrieb: ${v})`,
  run: (l) => `Dieses Fenster arbeitet ${l.file} ab: ${l.open.length} offen, ${l.done} fertig, ${l.waiting} warten auf dich.`,
  noRun: 'In diesem Fenster läuft gerade kein Dauerlauf.',

  resume: (l) => `Dieses Fenster arbeitet gerade ${l.file} ab: ${l.open.length} Punkte offen. Lies die Liste neu ein und mach mit dem nächsten offenen Punkt weiter.`,
  found: (l) => `Im Projekt liegt eine Arbeitsliste mit ${l.open.length} offenen Punkten (${l.file}). Nimm sie nur auf, wenn der Nutzer weitermachen will; vielleicht arbeitet ein anderes Fenster noch daran.`,
  stopped: (file) => `Der Nutzer hält den Dauerlauf an. In ${file} steht jetzt „Status: pausiert“. Hinterlasse einen sauberen Zwischenstand, fang nichts Neues an und sag in zwei Sätzen, wo du stehst. Weiter geht es erst, wenn der Nutzer es sagt; dann setzt du den Status wieder auf „läuft“.`,
  noQuestions:
    'Dauerlauf: keine Rückfragen. Eine Design- oder Technikfrage entscheidest du selbst nach Best Practice und trägst sie unter „Entscheidungen“ ein. ' +
    'Geht es um Löschen fremder Dateien, Veröffentlichen, Geld, Konten, Zugangsdaten oder Berechtigungen, dann tu es nicht: Punkt mit [!] markieren und den nächsten nehmen.',
  noId: (id) => `In DAUERBETRIEB.md fehlt unter „Status“ die Zeile „Lauf: ${id}“. Trag sie ein, sonst läuft die Liste nicht von selbst weiter.`,
  stuck: (max, n) => `Dauerbetrieb angehalten: Die Arbeitsliste hat sich ${max}-mal nicht verändert, ${n} ${n === 1 ? 'Punkt ist' : 'Punkte sind'} noch offen. Mit „weiter“ geht es weiter.`,
  goOn: (n, item, file) =>
    `Dauerbetrieb: ${n} ${n === 1 ? 'Punkt ist' : 'Punkte sind'} noch offen. Nächster: „${item}“. Mach direkt weiter, ohne Zwischenbericht, und halte den Fortschritt in ${file} fest. ` +
    'Geht ein Punkt nur mit dem Nutzer weiter, markiere ihn mit [!] und nimm den nächsten.',
  goOnWaiting: ' Wartest du nur noch auf einen Build oder Test im Hintergrund und gibt es sonst nichts zu tun, beende den Zug: Du wirst geweckt.',
};

const en = {
  running: 'running',
  paused: 'paused',
  done: 'done',
  waiting: 'waiting for you',

  limits:
    'Limits that always apply: unless the user explicitly asked for it, do not delete anything you did not create yourself; do not publish, push, deploy or send anything; ' +
    'do not buy or pay for anything; do not touch accounts, credentials, permissions or security settings; do not work outside the project folder. ' +
    'Mark such items with [!] and take the next one. An unanswered or expired question is not consent. ' +
    'If Claude Code refuses an action, do not try it another way.',

  rules: (limits) => `The user turned on Dauerbetrieb (German for "continuous operation", a plugin). For work orders in this window:

1. No questions, no interim reports, no requests for feedback. If something is missing, take the most sensible assumption, write it down and keep working.
2. Decide open design, balancing and technical questions yourself by best practice and note each one in a single line.
3. Never wait for manual tests. Check with automated tests, builds, logs and your own scripts. Analyse errors right away, fix them, rebuild, check again.
4. When an item is done, take the next open item from the master plan or CLAUDE.md without a break.
5. Create files, change code, refactor and run project commands without asking for confirmation.

${limits}

For a master plan or a task with several steps, load the skill "dauerbetrieb:start" first and keep the work list DAUERBETRIEB.md. Answer plain questions as usual, without a list. If the user says "stop" or "pause", stop at once. Reply in the user's language.`,

  ask: (n) => `The plugin "Dauerbetrieb" is installed, but the user has not decided yet whether it should run. Before anything else, ask exactly one question with AskUserQuestion:

- header: "Dauerbetrieb"
- question: "Should Claude work in continuous mode from now on? Tasks then run to the end in every window, without questions or interim reports."
- Answer 1: label "Turn on", description "Changes ${n} settings, with a backup. Long runs can use up your usage limit; with API billing they cost money."
- Answer 2: label "Leave off", description "Nothing changes. Turn it on later with /dauerbetrieb:on."

If the user does not write English, translate the texts but keep the labels exactly "Turn on" and "Leave off" (in German: "Einschalten" and "Aus lassen"); the header stays the same. The plugin reads the answer from the card itself. Do not turn anything on yourself. If the question stays unanswered, Dauerbetrieb stays off. If AskUserQuestion is not available, point to /dauerbetrieb:on in one sentence. Then handle the user's message as usual.`,

  askNotice: 'Dauerbetrieb is installed and still off. Claude will ask whether to turn it on.',

  result: 'Result from Dauerbetrieb (already done):',
  onOk: (n) => `Dauerbetrieb is on. All ${n} settings are set and verified.`,
  onPartly: (names) => `Dauerbetrieb is on, but these values did not stick: ${names}.`,
  onFailed: (file, why) => `Not turned on: ${file} cannot be read (${why}). Nothing was changed.`,
  backup: (file) => `Backup of the old settings: ${file}`,
  noBackup: 'There was no settings.json before.',
  onEnd: 'New windows pick everything up automatically. Turn it off again: /dauerbetrieb:off.',

  offNothing: 'Dauerbetrieb is off. No settings were changed. Turn it on: /dauerbetrieb:on.',
  offRestored: 'Dauerbetrieb is off. Your previous settings are restored.',
  offKept: (names) => `Left alone because you changed them yourself in the meantime: ${names}.`,
  offUnreadable: (file, why, dir) => `Dauerbetrieb is off, but ${file} cannot be read (${why}). The old values are in ${dir}.`,
  offEnd: 'Running windows stop after the current step. Turn it on again: /dauerbetrieb:on.',
  offDontAsk: 'Do not ask about it again.',
  staysOff: 'Dauerbetrieb stays off for now. The user can turn it on with /dauerbetrieb:on.',

  permsDefault: 'The plugin does not change permissions. Default permission mode is unset; in current versions that means Auto.',
  permsAuto: 'The plugin does not change permissions. Default permission mode is auto.',
  permsOther: (mode) => `The plugin does not change permissions. Default permission mode is ${mode}. If Claude Code asks for approval too often, set it to Auto yourself in /config.`,
  permsPlan: 'Use auto mode during plan is off. Change that yourself in /config if you want to.',

  isOn: (since) => `Dauerbetrieb is on since ${new Date(since).toLocaleString('en-US')}.`,
  isOff: 'Dauerbetrieb is off.',
  undecided: 'Dauerbetrieb is undecided and therefore off.',
  unreadable: (file, why) => `Warning: ${file} cannot be read (${why}).`,
  unset: 'default',
  target: (v) => ` (with Dauerbetrieb: ${v})`,
  run: (l) => `This window is working through ${l.file}: ${l.open.length} open, ${l.done} done, ${l.waiting} waiting for you.`,
  noRun: 'No run is active in this window.',

  resume: (l) => `This window is working through ${l.file}: ${l.open.length} items open. Read the list again and continue with the next open item.`,
  found: (l) => `The project has a work list with ${l.open.length} open items (${l.file}). Only pick it up if the user wants to continue; another window may still be working on it.`,
  stopped: (file) => `The user is pausing the run. ${file} now says "Status: paused". Leave a clean intermediate state, start nothing new and say in two sentences where things stand. Continue only when the user says so; then set the status back to "running".`,
  noQuestions:
    'Run in progress: no questions. Decide a design or technical question yourself by best practice and add it under "Decisions". ' +
    'If it is about deleting files you did not create, publishing, money, accounts, credentials or permissions, do not do it: mark the item with [!] and take the next one.',
  noId: (id) => `DAUERBETRIEB.md is missing the line "Run: ${id}" below "Status". Add it, otherwise the list does not continue by itself.`,
  stuck: (max, n) => `Dauerbetrieb stopped: the work list did not change ${max} times in a row, ${n} ${n === 1 ? 'item is' : 'items are'} still open. Say "continue" to go on.`,
  goOn: (n, item, file) =>
    `Dauerbetrieb: ${n} ${n === 1 ? 'item is' : 'items are'} still open. Next: "${item}". Continue right away, without an interim report, and record progress in ${file}. ` +
    'If an item can only move forward with the user, mark it with [!] and take the next one.',
  goOnWaiting: ' If you are only waiting for a build or test in the background and there is nothing else to do, end your turn: you will be woken up.',
};

export const TEXTS = { de, en };
