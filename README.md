# Dauerbetrieb

Dauerbetrieb (German for "continuous operation") lets Claude Code work through a master plan or a large task to the end, without questions or interim reports. Deutsche Anleitung: [README.de.md](README.de.md)

[![Tests](https://github.com/Canni22/dauerbetrieb/actions/workflows/tests.yml/badge.svg)](https://github.com/Canni22/dauerbetrieb/actions/workflows/tests.yml)

![Claude Code finishes the first item and asks whether to continue. The plugin sends it on to the next open item until the whole plan is done.](docs/demo-en.gif)

After installation Claude asks once whether to turn it on. If you say yes, every new window works that way. If you say no, nothing changes.

## Install

In Claude Code:

```
/plugin install dauerbetrieb --marketplace Canni22/dauerbetrieb
```

For older versions of Claude Code, in two steps:

```
/plugin marketplace add Canni22/dauerbetrieb
/plugin install dauerbetrieb@code-labor
```

Or open [claude.ai/plugins](https://claude.ai/plugins), choose "Add marketplace" and enter `Canni22/dauerbetrieb`. The plugin then also loads in Claude Code when you sign in with the same account.

For a new version, type `/plugin`, open Marketplaces, choose `code-labor` and then Update marketplace.

## Commands

| Command | What it does |
| - | - |
| `/dauerbetrieb:on` | Turn on for all windows |
| `/dauerbetrieb:off` | Turn off and restore your previous settings |
| `/dauerbetrieb:status` | Show settings and progress |
| `/dauerbetrieb:start plan.md` | Work through a plan in this window. Also works while the plugin is off |

To pause a run, type `stop`. To interrupt immediately, press Esc.

Want to hear when a run is done? [Calm Agent Sounds](https://github.com/Canni22/calm-agent-sounds) plays a quiet sound at the end, and only then.

## Examples

1. `/dauerbetrieb:start docs/masterplan.md`
2. "Work through all open points in CLAUDE.md until everything is done."
3. "Build the settings menu from the plan, test it and then continue with the map."

## What changes while it is on

The plugin edits `~/.claude/settings.json`, but only after you turned it on. It makes a backup first and checks every value afterwards.

| Setting in `/config` | Value | Key |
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
| Dialog expiry | 5m, only if it was set to never | `dialogExpiry` |

Settings you change yourself in the meantime are left alone when you turn the plugin off.

**Permissions are never changed.** The plugin does not touch `permissions`, the default permission mode or auto mode, and it never answers an approval prompt for you.

## How a run works

Claude keeps a work list called `DAUERBETRIEB.md` in your project. Items are marked `[ ]` open, `[x]` done and checked, `[-]` deliberately not built, `[!]` needs you. Decisions Claude makes on its own are written down there too.

- While items are open, the plugin sends Claude on to the next one when it wants to stop.
- Questions are blocked during a run. Claude decides design and technical details itself and notes them.
- Deleting files it did not create, publishing, pushing, paying, accounts, credentials and permissions stay off limits unless you explicitly asked for them. Such items get `[!]`.
- If the list does not change five times in a row, the run stops instead of using up your limit.
- Each run belongs to one window. Other windows stay free for normal questions.

## Cost

Long runs use a lot of tokens. They can use up your usage limit, and with API billing they cost real money. Start with a short list.

## What it runs and stores

One local script, `scripts/dauerbetrieb.mjs`, started by hooks: when a window opens, when you send a message or type a command, after Claude writes a file or asks a question, and when Claude wants to stop. It has no network access and collects no data. State, backups and run information are in `~/.claude/dauerbetrieb/`.

## Requirements

- Claude Code 2.1.290 or later, in the terminal, in VS Code or in the Code tab of the desktop app
- Node.js 18 or later on your PATH

Every change is tested on Windows, macOS and Linux inside the real Claude Code, with scripted replies in place of the model. No account data is involved.

In regular Claude chats only the instructions of `/dauerbetrieb:start` are available. The automatic part needs Claude Code.

## Skills-only edition

The folder [skills-only](skills-only) holds a smaller edition for Anthropic's plugin directory, which accepts hooks and scripts only from verified organizations. It contains `/dauerbetrieb:start` and `/dauerbetrieb:status`, works only in the session where you start it and changes no settings. The rest of this page describes the full edition.

## Uninstall

Run `/dauerbetrieb:off` first so your old settings come back, then remove the plugin. The folder `~/.claude/dauerbetrieb/` can be deleted afterwards.

## Troubleshooting

- **Claude does not ask after installation:** open a new window and send a message. Or type `/dauerbetrieb:on`.
- **"node" was not found:** install Node.js and restart Claude Code.
- **"settings.json cannot be read":** the file contains a typo. The plugin does not change it in that case. Fix it and try again.
- **Claude still waits for approvals:** that is Claude Code's own protection. In `/config`, "Default permission mode" shows the current mode; you decide about it yourself.

## Support

CODE LABOR, contact@code-labor.com
