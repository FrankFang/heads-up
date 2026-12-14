# heads-up

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Claude Code plugin](https://img.shields.io/badge/Claude%20Code-plugin-6f42c1)](https://github.com/FrankFang/heads-up)
[![Last commit](https://img.shields.io/github/last-commit/FrankFang/heads-up)](https://github.com/FrankFang/heads-up/commits/main)

English · [简体中文](README.zh-CN.md)

A side observer for Claude Code. Every five answered turns it forks the session —
the session's own model and prompt cache, so no second transcript is built — and
asks a second pair of eyes whether there is **one thing about this session you
probably do not know yet**. What survives is drawn as a bordered card above the
prompt:

## Why this exists

Claude Code has a built-in plugin called **You should know**, but built-in
plugins cannot be enabled once Claude Code is pointed at a third-party LLM.
heads-up exists to fill that gap: it is an ordinary marketplace plugin, so it
works on whatever model the session runs.

## Install

At the prompt of a terminal session:

```
/plugin install heads-up --marketplace FrankFang/heads-up
```

Answer `y` to add the marketplace, then choose a scope. From a shell, the same
install is:

```
claude plugin install heads-up --marketplace FrankFang/heads-up
```

```
╭────────────────────────────────────────────────────────────╮
│ ⚑ Heads up: Sessions drop after 30 days                    │
│ The cleanup job deletes anything older than 30 days from   │
│ the sessions table. The June report reads 90 days back,    │
│ so it will quietly shrink. Raise RETENTION_DAYS first.     │
│ 1: more  2: known  3: chat  0: dismiss                     │
╰────────────────────────────────────────────────────────────╯
```

The observer never talks to the agent and never blocks a turn: the check runs
fire-and-forget once the agent settles, and a window with no tool call spends no
model call at all.

## What it flags

Every note carries one of two tags, because the two are judged differently:

- **Heads up** — about what happened in this session: a decision made quietly, a
  result that may be wrong or unverified although it was presented as finished, a
  number that will mislead you. The cost lands soon.
- **You should know** — about how the thing you are working on actually works: a
  system, a design, an edge case that changes what you should do next. The cost is
  slower.

To clear the bar a note needs a concrete consequence in your terms, it has to
still make sense a week from now with this conversation forgotten (real names, not
"the first option"), and it has to be something the assistant is not already about
to say. Style nits, generic advice and anything you already explained are
rejected. Most checks end in silence — that is by design.

## The card

- **Two lengths, one reply.** `body` is the card; `detail` is the fuller version
  the observer writes in the same reply, so `1 more` is a repaint with no model
  call. Nothing ever replaces the prompt box.
- **Buttons.** `1 more` · `2 known` · `3 chat` · `0 dismiss`. Expanded, the row
  becomes the ratings: `1 understood` · `2 chat` · `3 not relevant` ·
  `4 not helpful` · `b ‹ short` · `0 dismiss`. Click them, or press the key while
  the prompt band holds the focus (ctrl+x tab).
- **Ratings are counted apart.** `not relevant` also blocks that topic for good;
  `not helpful` does not, so a badly written note may come back in better words.
- **`chat`** closes the card and puts it in the prompt box as a quote whose first
  line says you did not write it and that it is background only. Terminal escapes
  and control characters are stripped first, and whatever you had typed is kept.

## Commands

| Command | Effect |
|---|---|
| `/heads-up` | list this session's notes |
| `/heads-up check` | review now |
| `/heads-up more` / `fold` | expand the note / back to the short one |
| `/heads-up simpler` / `less` | re-explain the note in plainer words / one line |
| `/heads-up chat` | quote the note into the prompt |
| `/heads-up known` | "I already know this" — never suggest the topic again |
| `/heads-up dismiss` | hide the current note |
| `/heads-up understood` / `notrelevant` / `nothelpful` | rate it the way the expanded row does |
| `/heads-up on` / `off` | enable / disable automatic checks |
| `/heads-up status` | settings and how you have rated notes so far |

## Memory and cost

The enabled flag, the topics you marked as known, the topics handed over in the
last 30 days, and the four rating counts live in one JSON value in the plugin's
own store under `~/.claude/plugins/store/`, so an exact repeat stays dropped
across sessions while a paraphrase of the same idea still gets through. Notes
marked known are passed to the observer in every later check, so it does not
re-propose them.

A check is one `$.model.fork` with no effort level set: that keeps the session's
prompt cache readable on every provider. Forking means the observer receives the
session transcript — choose a session model whose provider you already trust with
it.

## Development

```
claude plugin test .        # runs hooks/heads-up.test.tsx against a fake surface
claude plugin validate .    # manifest, hooks, and the types it compiles
```

The test file covers the trigger cadence, the cheap-silence path, both lengths of
the card, the ratings, permanent blocking by topic, the guard header on `chat`,
and the card's button row staying horizontal.

## License

MIT — see [LICENSE](LICENSE).
