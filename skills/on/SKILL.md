---
name: on
description: Turns Dauerbetrieb on for all windows. Only the user starts this command.
disable-model-invocation: true
allowed-tools: Bash(node "${CLAUDE_PLUGIN_ROOT}/scripts/dauerbetrieb.mjs" on), PowerShell(node "${CLAUDE_PLUGIN_ROOT}/scripts/dauerbetrieb.mjs" on)
---

The user turned Dauerbetrieb on. The plugin has already done it. The result is in your context under "Result from Dauerbetrieb" or „Ergebnis von Dauerbetrieb“.

Pass it on in at most four short sentences, in the user's language: whether everything is set, what applies to permissions, and how to turn it off again. Do not change any settings yourself.

If the result is missing, run this command exactly once and pass on its output:

`node "${CLAUDE_PLUGIN_ROOT}/scripts/dauerbetrieb.mjs" on`

If you cannot run commands here, tell the user that Dauerbetrieb can only be turned on in Claude Code: in the terminal, in VS Code or in the Code tab of the desktop app.
