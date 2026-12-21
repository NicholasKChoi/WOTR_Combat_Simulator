# AoE4 Build Order Simulator: build search

A build search takes a build written as paste text with a few free parameters (the number of farms, the time a
building goes up, the villagers on a resource) and looks for the values that score best. It simulates each
candidate with the normal engine, so a result is what the page would show for that text. The code is in
`lib/aoe4-build-order/search/`; the command that runs it is `npm run build-search`. The page's Search view runs the
same search in the browser; see [Searching from the page](aoe4-build-order-ui.md#searching-from-the-page).

Everything here is deterministic: the same template, game data, seed and budget give the same candidates in the
same order.

## Templates

A template is one text file. It is [paste text](aoe4-build-order-format.md#build-order-input) with three
additions: `{expr}` holes, `#if` and `#repeat` blocks, and `#search` directive lines. A `#` line that is not a
`#search`, `#if`, `#repeat` or `#end` line is a comment, as in paste text. The `skip after Ns` suffix is part of
the paste grammar and is described in the format doc.

A template names its civ with the paste text's `civ: <id>` line, under the same rule: the first line whose first
token is `civ:` counts, and only when no line before it is anything but blank or a `#` line (`#search`, `#if`,
`#repeat` and `#end` lines included). A step line with `{expr}` holes before it makes it misplaced. A template
without an accepted civ line is English. The template's civ picks the game data the search runs on (see The
runner), and the line is written out like any other text line. The civ is read from the raw template, so a civ line
inside an `#if` block counts even when a point skips the block. A point that skips it writes text with no civ line,
which parses as English and so fails validation against non-English data: when the start point skips it, that is a
`paste` issue; when another grid point skips it, that point is an `invalid` candidate.

### Holes and expressions

A hole is a parameter the search chooses. `#search hole` declares it and the text uses it as `{expr}` anywhere in
a step or `start` line; each `{expr}` is replaced by the expression's integer value.

| form | meaning |
|------|---------|
| `#search hole <Name> <a>..<b> [step <k>] [= <v>]` | the integers from a to b in steps of k (default 1); `= v` is the starting value (default: the first value) and must be in the list |
| `#search hole <Name> <v1>,<v2>,...  [= <v>]` | an explicit value list, in the order written |

A hole has 1 to 100 values, and a template has at most 16 holes. A hole name is a letter followed by letters and
digits. A hole can be declared anywhere in the file.

An expression has integers, hole names, `+ - * /` (integer division toward zero) and parentheses. In an `#if`
condition it may also use `== != < <= > >=` and `and`/`or`. A hole written directly after `@` (`@{B}`) is a number
of seconds and is written as `m:ss`, so `@{B}` with B = 240 gives `@4:00`; every other hole is written as a plain
integer.

### Blocks

- `#if <expr>` ... `#end` keeps the lines between only when the expression is non-zero or true.
- `#repeat <expr>` ... `#end` writes the lines between out `expr` times.

Blocks nest at most 8 deep. A point that divides by zero, gives a `#repeat` count outside 0..200, a negative
time, or text the paste parser rejects (more than 1000 written-out steps included) is an `invalid` candidate: it
is logged and counts against the budget, and it is never best.

### `#search` directives

| directive | meaning | default |
|-----------|---------|---------|
| `#search hole ...` | a hole, as above | at least one is required |
| `#search duration <m:ss>` | the length of every simulated run; within the simulation duration bounds (60 to 3600 s) | `20:00` |
| `#search score <category> at <m:ss> [<m:ss> ...]` | the spend term: the sum of cumulative `spent[category]` at each time; `category` is `villagers`, `military`, `buildings` or `research`; 1 to 8 times, each at most the duration | `military at 15:00 20:00` |
| `#search float weight <w> from <m:ss> to <m:ss>` | the float penalty: `w` (a number, 0 or more) times the sum of the four resources' average floating stock over the window; the window must have `from` before `to`, and `to` at most the duration | `weight 4 from 8:00 to 16:00` |
| `#search age <2\|3\|4> by <m:ss>` | constraint: that age must be reached by then; one per age | none |
| `#search stall <N>s` | constraint: see below | `120s` |
| `#search budget <N>` | the default simulation budget, 1 to 20000 | `1500` |
| `#search seed <N>` | the default seed, an integer | `1` |
| `#search name <text>` | the name shown in the summary and used as the default save name | none |

A default score or float window that does not fit a shorter `#search duration` is a `directive` issue; write the
`score` or `float` line too.

### Issues

A template with any issue is rejected, and every issue carries its 1-based template line.

| code | produced by |
|------|-------------|
| `directive` | an unknown `#search` word, a bad time or number, a duplicate hole name or `age`, a start value not in the list, a range with b below a or a step of 0 or less, more than 16 holes or 100 values, a default or written time that does not fit the duration |
| `hole` | a `{name}` or block expression naming no declared hole; a declared hole used nowhere |
| `expr` | an expression syntax error (`{F+}`, unbalanced parentheses, a comparison inside `{}`) |
| `block` | `#end` with no open block, a block left open at the end of the file, nesting deeper than 8 |
| `paste` | the text written out at the start point is rejected by the paste parser; the line is the template line it came from, and the message starts with `at start point: `. Also the template's civ differing from the search data's civ, `template civ "<template civ>" does not match the search data "<data civ>"`, on the first line whose first token is `civ:` (accepted or not) or else line 1; it is reported with the template's other issues |
| `empty` | no holes declared |

## Scoring

A candidate is one value per hole. It is written out, parsed, simulated for the template's duration, and scored.

- **Score** = the sum of the spend terms minus the float penalty. Each spend term reads the last sample at or
  before its time (samples are every 5 s, so `15:02` reads `15:00`).
- **Float penalty** = the weight times the sum, over all four resources, of the mean floating stock over the
  samples with `from` at or before their time and their time at or before `to`. A window that holds no sample
  (for example `0:01` to `0:04`) rejects every candidate as `invalid`, with a reason naming the window.
- **Age constraint.** A candidate that never reaches the age, or reaches it after its deadline, is rejected.
- **Stall constraint.** A candidate is rejected when a step is still `waiting` at the end of the run and was
  armed at least N seconds before the end. A step that is waiting but armed later than that, and a skipped step,
  does not count. `stall 0s` rejects any waiting step.
- **Rejection order.** A candidate that breaks several rules reports the first of `invalid`, `age` (the lowest age
  first) and `stall` (the lowest step first).
- A rejected candidate keeps every term, so the log shows why it lost, but its score is empty and it is never
  best.
- **Ties.** Candidates with equal scores: the one evaluated first stays best.

## The optimizer

`searchBuilds` evaluates points in this order:

1. The start point (every hole at its `= v` value, or its first value).
2. A sweep: for each hole in declaration order, every value of that hole with the other holes at the best point
   so far, keeping each improvement as it is found.
3. Rounds of neighbour and pair moves: every single-hole move to the previous or next value in the hole's list,
   then up to twice as many random pairs of holes as there are holes, each moved one step in all four sign
   combinations, accepting the first strict improvement.
4. A round with no improvement is a local optimum. The search then restarts from a random point that has not been
   evaluated (up to 50 draws) and continues the rounds from there. The best point over the whole search is kept.

A point is evaluated once: a repeat is answered from a cache keyed by its values, is not logged again and does not
count against the budget. `evaluated` counts simulations, `invalid` ones included.

The search stops for one of three reasons:

- `budget`: `evaluated` reached the budget.
- `exhausted`: every point of the grid was evaluated, or a restart found no unevaluated point in 50 draws.
- `stopped`: the caller's `shouldStop` returned true (the command never sets it).

One seeded random stream (mulberry32) drives every random choice, and the simulation has no randomness, so the
candidate list depends only on the template, the seed, the budget and the game data. `--seed` and `--budget` on the
command line override the template's.

## The runner

```
npm run build-search -- <template file> [--seed N] [--budget N] [--save [name]] [--site URL] [--quiet]
```

It needs Node and, only for `--save`, network access to the site. The pieces are `search/cli-format.ts`
(arguments, text, the save request), `search/cli-run.ts` (the whole flow with its input and output injected) and
`scripts/build-search.ts` (the one file that reads the file system, the network and the process). Once it has read
the template, the runner loads the game data of the template's civ, and the page's search worker does the same, so a
template with `civ: abbasid` runs on the Abbasid data and one with no civ line on the English data.

| flag | meaning |
|------|---------|
| `<template file>` | exactly one path |
| `--seed N` | an integer; replaces the template's seed |
| `--budget N` | an integer from 1 to 20000; replaces the template's budget |
| `--save [name]` | after the summary, saves the best build to the site; the next token is the name unless it starts with `--` or is missing |
| `--site URL` | the site to save to, default `https://wotr-combat-simulator-gamma.vercel.app`; a trailing slash is dropped; unused without `--save` |
| `--quiet` | print the summary only |

### Output

Unless `--quiet`, one line per candidate is written as the search evaluates it:

```
#<index> <phase> <hole>=<value> ... | score <score> (<category> <spend terms joined by +>, float <-penalty>)
#<index> <phase> <hole>=<value> ... | rejected <kind and details>
```

`phase` is `start`, `sweep`, `neighbour`, `pair` or `restart`; holes are in declaration order.

The summary follows: the template name (when it has one), the best point, the score and each spend term, the float
penalty, each constrained age's time (or `not reached`), the number evaluated, why the search stopped, and the best
build as paste text. When no candidate passed, the summary is the evaluated count, the stop reason and the count of
each rejection kind, most common first, with no best text.

### Exit codes

| code | meaning |
|------|---------|
| 0 | a best was found and, with `--save`, the save succeeded |
| 1 | the template has issues; each is printed as `line N: message` and nothing is searched |
| 2 | a usage error (the message and the usage line are printed), or the template file cannot be read (the message names the path) |
| 3 | no candidate passed the constraints; nothing is saved |
| 4 | `--save` failed; printed after the summary |

An error the command does not expect (a bug in the engine, for example) is printed to stderr and exits 70.

### `--save`

The command POSTs once to `<site>/api/aoe4-build-order/named-builds` with the JSON body
`{"buildOrder": {...order, "name": name}, "durationSeconds": N}`. `order` is the best build's paste text read as a
build order, `N` is the template's duration, and `name` is the `--save` name, else the template's `#search name`,
else the template file's name (the last segment of the path). A name from the template or file is cut to the saved
build name limit of 100 characters; an explicit name over 100 characters is a usage error.

On a 201 reply with the create-response fields (`id`, `path`, `editSecret`, `revision`, `updatedAt`) it prints the
site plus `path`, which opens the build on the page, and the edit secret, which is shown only once. Any other
reply, a 201 without those fields, or a network error exits 4 and prints the HTTP status and body (and
`Retry-After` when the reply has it) or the error. The command never retries. Each run that saves makes a new
named build, so a second run with the same name makes a second record.

The saved build follows the [named build routes](aoe4-build-order-format.md#named-builds-routes), including the
per-client save limit.
