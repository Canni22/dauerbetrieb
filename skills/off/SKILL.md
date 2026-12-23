---
name: off
description: Turns Dauerbetrieb off and restores the previous settings. Only the user starts this command.
disable-model-invocation: true
allowed-tools: Bash(node "${CLAUDE_PLUGIN_ROOT}/scripts/dauerbetrieb.mjs" off), PowerShell(node "${CLAUDE_PLUGIN_ROOT}/scripts/dauerbetrieb.mjs" off)
---

The user turned Dauerbetrieb off. The plugin has already done it. The result is in your context under "Result from Dauerbetrieb" or „Ergebnis von Dauerbetrieb“.

Pass it on in at most three short sentences, in the user's language. From now on the Dauerbetrieb rules no longer apply in this window: you may ask questions and give interim updates again.

If the result is missing, run this command exactly once and pass on its output:

`node "${CLAUDE_PLUGIN_ROOT}/scripts/dauerbetrieb.mjs" off`
