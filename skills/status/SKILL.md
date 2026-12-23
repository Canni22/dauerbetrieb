---
name: status
description: Shows whether Dauerbetrieb is on, which settings are in place and how far the work list is. Only the user starts this command.
disable-model-invocation: true
allowed-tools: Bash(node "${CLAUDE_PLUGIN_ROOT}/scripts/dauerbetrieb.mjs" status), PowerShell(node "${CLAUDE_PLUGIN_ROOT}/scripts/dauerbetrieb.mjs" status)
---

The user wants to see the state of Dauerbetrieb. It is in your context under "Result from Dauerbetrieb" or „Ergebnis von Dauerbetrieb“. Pass it on completely and unchanged as a list. Do not change anything.

If the result is missing, run this command exactly once and pass on its output:

`node "${CLAUDE_PLUGIN_ROOT}/scripts/dauerbetrieb.mjs" status`
