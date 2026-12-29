# All tests passed, and the feature was still not good enough

**How I built Setup Atlas with JetBrains Air, WebStorm and Claude Code. By Shehar Bano.**

JetBrains Air built parts of this app in eight sessions. Some of its work was right the first time. Some passed every test and was still not good enough. This is the story of both, taken from a log kept during the build.

Results from the licensed GRID data are described here without their figures. All the prompts from sessions 2 to 8 are in [docs/AIR_PROMPTS.md](docs/AIR_PROMPTS.md).

## The task

Setup Atlas shows where a VALORANT team places its defensive utility, how often, and in which rounds. A coach may plan a match with these numbers, so every number must be right, and the app must say when it does not know.

That gave me one question for the whole build: **how do I use AI agents and still trust the result?**

## Who did what

| | Role |
|---|---|
| **JetBrains Air** (Codex / GPT 6.1 Sol Low, Full mode) | Built features from written specifications, with tests |
| **WebStorm 2026.3** | The project workspace: project settings and Git |
| **Claude Code** | Research, the first pipeline, writing the Air prompts, reviewing every Air change, the audit and its fixes |
| **Shehar Bano** | Ran the Air sessions, made the decisions, approved the changes |

Every Air session followed the same loop:

1. **Specify.** Say what to build, which files to touch, and the exact test commands.
2. **Build.** Air writes the code and the tests, and runs them.
3. **Check.** Read the changes, run the tests again, and use the feature in a browser.
4. **Follow up.** If something is weak, send Air the evidence, not an opinion.

Every Air prompt also had one fixed rule: never open the licensed GRID files.

## One feature, from first try to fixed

**The request.** Show a team's "most repeated setup": the utility it uses together most often. ([Session 3 prompt](docs/AIR_PROMPTS.md#session-3-most-repeated-setup))

**What Air built.** A new function, a card under the headline, and tests. All tests passed.

**What was wrong.** On real data the card was weak. The prompt was not clear enough, and Air counted only rounds with exactly the same full setup. If one more trap is added, the round no longer matches, so exact copies are rare. The tests used small invented examples, so they did not show it.

**How it was found.** By using the card on the real data. Then a local script compared two methods on every team and map: exact setups, and pairs. Pairs found a repeated setup far more often.

**The fix.** The next prompt gave Air the problem and the reason, and asked for pairs. ([Session 4 prompt](docs/AIR_PROMPTS.md#session-4-count-pairs-instead-of-full-sets)) Air changed the function and its tests.

**The result.** On the same team and map, the card showed a setup with a clearly higher round count. This pair counting is still in the app: [web/src/setups.ts](web/src/setups.ts).

## What Air built

| Session | What Air built | What the check found |
|---|---|---|
| 1 | The two-game rule: no claim from a single game | Correct |
| 2 | Player and date filters | The logic was right, but the two-game rule still counted games outside the chosen dates |
| 3 | The "most repeated setup" card, and the fix for the date gap | The fix worked; the card was weak on real data |
| 4 | Pair counting for that card | Clearly better on the same data |
| 5 | The first demo dataset, with invented teams, players and maps | No real names in it; the demo did not load in the development server |
| 6 | A more believable demo | Four problems fixed; one approved test edit was missing |
| 7 | The first 7 Playwright browser tests | All passed; they check behaviour, not only that the page loads |
| 8 | The demo link "See a team that changed its habit", with 2 more browser tests | Correct; a check confirmed that it never appears with real data |

Sessions 1 to 7 were on 5 December 2026, and session 8 was on 29 December.

## What went wrong, and how it was fixed

| Problem | How it was found | Who fixed it |
|---|---|---|
| The two-game rule counted games outside the date range | Reading the code | Air, session 3 |
| Exact setups rarely matched | Real data | Air, session 4 |
| The demo did not load: the development server answered "OK" for a missing file | Browser | Claude Code, with a new test |
| Demo circles sat outside the map, and one showed 100% | Browser | Air, session 6 |
| A test edit was approved but never arrived | Running the tests again | Claude Code |

Claude Code made mistakes too. In its first pipeline, an early version counted every number out of zero rounds, because the game id on ability events did not match the round. In the first full build, one ability use was marked as defence in a round where the team was attacking. A built-in check stopped that build, and the round's own side is now used.

## Testing the tests

After the first seven sessions, ten review agents in Claude Code each checked one area. One of them broke the code on purpose, 15 times. **The tests noticed only 5.**

So tests were added for the gaps. A second round planted 41 bugs and the tests missed 19, so more tests were added. In the last run, the tests caught every planted bug that could change a result: **46 of 46**.

These reviews found real problems, now fixed. For example, rounds that GRID had cancelled were still counted, and the match brief led with an old habit after a team had changed. That second problem led to the **Habit change** line, which is now the main idea of the app.

![The Habit change line in the demo, with invented data](docs/images/demo-shift.png)

## Proof you can check

- **Prompts:** [docs/AIR_PROMPTS.md](docs/AIR_PROMPTS.md) has sessions 2 to 8. Session 1's prompt was not kept. Two details from licensed data are removed and marked.
- **Commits:** [two-game rule](https://github.com/bano1397/setup-atlas/commit/e842d69), [filters and setup card](https://github.com/bano1397/setup-atlas/commit/a979d6e), [demo dataset](https://github.com/bano1397/setup-atlas/commit/23b0561), [browser tests](https://github.com/bano1397/setup-atlas/commit/5b3cc19), [habit-change link](https://github.com/bano1397/setup-atlas/commit/acb5a81). They hold Air's work together with the fixes made in review.
- **Tests:** 37 pytest, 45 Vitest and 27 Playwright tests, all passing on 29 December 2026. The commands are in the [README](README.md#tests).
- **Live demo:** open [Setup Atlas](https://bano1397.github.io/setup-atlas/) and click **See a team that changed its habit**, the link Air built in session 8.
- **WebStorm:** the project settings are in [.idea](.idea).

## What I learned

1. **Give the agent evidence.** The follow-up prompt explained the problem and the reason, and the next version was clearly better.
2. **Passing tests are not proof.** The weak setup card and the broken demo both passed every unit test. Real data and a real browser showed the problems.
3. **Break your own code on purpose.** It showed exactly what the tests missed.
4. **Write the mistakes down.** Both agents made some. The log made it possible to fix them, and to tell this story honestly.
