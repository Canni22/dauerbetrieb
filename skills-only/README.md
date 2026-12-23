# Dauerbetrieb

Dauerbetrieb (German for "continuous operation") has Claude work through a plan or a large task to the end, instead of stopping after part 1 to ask "Shall I continue?"

You start each run yourself. Claude writes a work list into your project, takes one item after the other, checks each one and decides design and technical details on its own. At the end you get one report.

## Commands

| Command | What it does |
| - | - |
| `/dauerbetrieb:start plan.md` | Works through a plan or a task in this session |
| `/dauerbetrieb:status` | Shows what is done, what is open and what needs you |

To stop a run, type `stop`. To interrupt immediately, press Esc.

## Examples

1. `/dauerbetrieb:start docs/masterplan.md`
2. `/dauerbetrieb:start Build the settings menu from the plan, test it, then continue with the map`
3. "Work through all open points in TODO.md until everything is done, without asking me in between."

## The work list

Claude keeps the list in `DAUERBETRIEB.md` in your project:

- `[ ]` open
- `[x]` done and checked, with a note on how
- `[-]` deliberately not built, with the reason
- `[!]` needs you, with the question or the reason

Decisions Claude made on its own are written down there too, so you can look them up and change them later.

To continue in a new session, run `/dauerbetrieb:start` again. Claude takes over the existing list.

## Limits

- Unless you asked for it, Claude does not delete files it did not create, publish, push, pay, or touch accounts, credentials and permissions. Such items get `[!]`.
- The plugin consists of instructions only. It contains no hooks and no scripts, and it changes no settings and no permissions. Approval prompts stay as they are.
- Because no program watches over the run, Claude can still stop early. Type `continue` and it goes on.
- Long runs use a lot of tokens and can use up your usage limit. Start with a short list.

## Data

The plugin collects nothing and sends nothing. Besides the work on your project, the only file it has Claude write is `DAUERBETRIEB.md`.

## Requirements

A project folder in which Claude can read and write files, for example in Claude Code.

## Troubleshooting

- **Claude stops after an item:** type `continue`. The list shows where it left off.
- **A run was interrupted:** run `/dauerbetrieb:start` again. Claude takes over the existing list.
- **Claude waits for approvals:** the plugin leaves permissions alone. You decide about them in your own settings.
- **An item is marked `[!]`:** answer the question written next to it, then type `continue`.

## Support

CODE LABOR, contact@code-labor.com

Source code and issues: https://github.com/Canni22/dauerbetrieb
