---
name: status
description: "Shows how far a Dauerbetrieb run is, read from the work list DAUERBETRIEB.md in the project: finished, open and waiting items. Use when the user asks for the progress of such a run."
allowed-tools: Read, Grep, Glob
---

# Show the progress of a run

Read `DAUERBETRIEB.md` in the main folder of the project. If there is none, say that no run has been started here and that `/dauerbetrieb:start plan.md` starts one.

Otherwise answer briefly, in the user's language:

1. How many items are done, open, left out and waiting for the user
2. The next open item
3. Every item marked `[!]`, with what the user needs to decide or do
4. The latest decisions, at most five

Only read. Do not change the list, and do not continue the run unless the user asks for it.
