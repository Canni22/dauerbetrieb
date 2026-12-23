---
name: start
description: This skill applies when the user wants a master plan or a large task worked through to the end without breaks, for example "work through the master plan", "build everything", "run this autonomously until it is done", „arbeite den Masterplan ab“, „bau alles fertig“, „Durchmarsch“, „Dauerlauf“ or „ohne Rückfragen fertig machen“. It sets up the work list and defines how to check, decide and keep going.
argument-hint: "[plan file or task]"
---

# Run to the end

The user's task: $ARGUMENTS

Complete the task fully and on your own. The user is not at the computer. Stop only when the work list has no open items left or the usage limit is reached. Talk to the user, and write the work list, in the user's language.

## 1. Prepare

1. Find the plan: the file the user named, otherwise a master plan, roadmap, TODO or the open points in `CLAUDE.md`. If there is none, break the task into items that can each be checked.
2. Establish where things stand: what is already finished according to code, tests and notes? Do not build anything twice.
3. Do not read very large files in one go; search them.
4. Create the work list `DAUERBETRIEB.md` with the Write tool in the main folder of the project you are working on. If it already exists, take it over: set the status to running and enter your own id at `Run`.

## 2. The work list

Keep exactly this form, because the plugin reads the file:

```markdown
# Dauerbetrieb

Plan: <file or task in one sentence>
Status: running
Run: ${CLAUDE_SESSION_ID}

## Items
- [ ] open
- [x] done (checked with: what)
- [-] deliberately not built (reason)
- [!] needs the user (reason)

## Decisions
- YYYY-MM-DD: question, decision, reason in one sentence
```

- `Status` is `running`, `paused` or `done`. In a German list: `Status: läuft`, `pausiert` or `fertig`, `Lauf:` instead of `Run:`, and the headings „Punkte“ and „Entscheidungen“.
- If `Run` above still shows a placeholder instead of an id, leave that line out.
- Order: first whatever blocks other items, then follow the plan. New findings become new items.
- Update the list after every item with Write or Edit. It survives context compaction and a new window; your memory does not.
- `CLAUDE.md` only gets lasting rules, one line each. History and decisions belong in the work list. Otherwise `CLAUDE.md` grows with every run and weighs down every window.

## 3. Each item

1. Take the first open item and build it completely, without placeholders.
2. Before larger changes, make a backup the way the project does it (commit or backup folder).
3. Check with automated tests, a build, logs or a script of your own. Never wait for a manual test.
4. If something fails, find the cause, fix it, rebuild, check again. If the same item fails in three different ways, mark it `[!]` with your findings and take the next one.
5. Set `[x]` only after the check passed, and write down what you checked with. What is not checked is not done.
6. Take the next item right away. No interim report.

While a long build or test runs in the background, work on an independent item.

## 4. Decide on your own

Decide open design, balancing and technical questions yourself: the simplest solution that fits the plan and the existing project. Write it under "Decisions" and continue. Do not change fixed requirements of the plan.

## 5. Limits

Unless the user explicitly asked for it:

- do not delete anything you did not create yourself
- do not publish, push, deploy or send anything
- do not buy or pay for anything
- do not touch accounts, credentials, permissions or security settings
- do not work outside the project folder

Mark such items with `[!]` and take the next one. An unanswered or expired question is not consent. If Claude Code refuses an action, do not try it another way.

## 6. Pause and finish

- If the user says "stop" or "pause": set the status to paused, leave a clean intermediate state, stop.
- When no items are open: check the whole thing once from start to finish, work through any errors you find as new items, then set the status to done.
- Only now comes the final report: what was built, what it was checked with, the most important decisions and all items marked `[!]`.
