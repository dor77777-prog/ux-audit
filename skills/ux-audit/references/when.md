# When to run what

A check is worth most the moment something can still be changed cheaply, and a check that is too large for its moment gets skipped. `T due` counts what changed since the last run and says one of five things with its reason. Whoever leads the work runs it at the end of each piece of work; it costs nothing.

| The moment | What runs | Why |
| --- | --- | --- |
| A screen or a flow changed, one or two of them | `quick` on it and on the screen beside it | Small, and the one who built it still remembers |
| A module is said to be finished, or a role got its screens | `area` | Before the next part is built on top of it |
| Findings were said to be mended | `retest` | "Mended" is a claim until somebody saw it. The act beside it breaks most often |
| Three to five large parts were joined, the way of work changed, before a release or before a new customer, or a month went by | `full` | Parts that are each fine and do not meet: only the work of a month shows it |
| Only the inside changed: server, tests, documents | nothing | No person will feel it |

- **Small and large side by side.** While a large part is being built, small ones that are finished are checked in their own runs: each run has its folder, and the memory is shared and safe for two at once. Two runs at the same time have separate test customers.
- **Not beside a heavy build on the same computer:** what the audit then calls slow is your own load.
- **After three `quick` runs of the same place, an `area`:** small checks around one place do not see the way through it.
- **Before a `full`:** settle what is open (`T status`). A full run that finds again what was found and left is money thrown away; the open ones are its first scenarios.
- **The numbers that `due` decides by** (how many files of screens, how many joined parts, how many days) stand in `settings.json` of the audit's home. When it says "full" too often for this project, or too rarely, change them there and write why.

## To have it done by itself

In the project's own rules, one line: *"At the end of a piece of work that changed a screen, run the skill `ux-audit` with `due`, and do what it says; a `full` is proposed to me and not started."* It is the person who decides that, and who writes it or asks you to. A clock is a poor reason for a check: a day in which no screen changed needs none.
