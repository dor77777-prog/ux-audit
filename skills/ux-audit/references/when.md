# When to run what

A check is worth most the moment something can still be changed cheaply, and a check that is too large for its moment gets skipped. `T due` counts what changed since the last run and says one of five things with its reason. Whoever leads the work runs it at the end of each piece of work; it costs nothing.

| The moment | What runs | Why |
| --- | --- | --- |
| A screen or a flow changed, one or two of them | `quick` on it and on the screen beside it | Small, and the one who built it still remembers |
| A module is said to be finished, or a role got its screens | `area` | Before the next part is built on top of it |
| Findings were said to be mended | `retest` | "Mended" is a claim until somebody saw it. The act beside it breaks most often |
| Three to five large parts were joined, the way of work changed, before a release or before a new customer, or a month went by | `full` | Parts that are each fine and do not meet: only the work of a month shows it |
| Only the inside changed: a rule of the server, what is stored | `quick`, when `T touched` names a part | Nobody sees that something changed, and so nobody looks. The screens that show it are often others than the one that saves it |
| Tests, documents, a name inside the code | nothing | No person will feel it |

- **Small and large side by side.** While a large part is being built, small ones that are finished are checked in their own runs: each run has its folder, and the memory is shared and safe for two at once. Two runs at the same time have separate test customers.
- **Not beside a heavy build on the same computer:** what the audit then calls slow is your own load.
- **After three `quick` runs of the same place, an `area`:** small checks around one place do not see the way through it.
- **Before a `full`:** settle what is open (`T status`). A full run that finds again what was found and left is money thrown away; the open ones are its first scenarios.
- **The numbers that `due` decides by** (how many files of screens, how many joined parts, how many days) stand in `settings.json` of the audit's home. When it says "full" too often for this project, or too rarely, change them there and write why.

## After a change: `quick`, in this order

About ten minutes, three agents, and a report that is read in one. The question is one alone: **did this change do what it was for, and what else did it break?** Whatever else is seen is written down in a line and not followed.

1. **`T touched` before anybody is started.** It names the parts that the change reaches, and how that is known; the parts that may feel it, because they read what it writes (a wide list: take from it by judgement); the ways of earlier runs that pass there; the findings that are open there; and every changed place that reached no part. Read those places yourself, and put each on a part, or say why it is on none. The list is a beginning and no border: whoever made the change knows more than a tool that reads text.
2. **Two lines into `plan.md`:** what the change was for, in the words of whoever will use it, and what would be the worst thing that it could have broken. The second line picks the people.
3. **The ways that pass there are walked again,** before the change and after it when both can be started (the skill `guard`). It takes no model.
4. **Then three, side by side:**
   - one person does the job that the change serves, to its end, and is not told that anything changed;
   - one person does the job beside it: the role that receives what the first one makes, or the first of the parts that may feel it. When the change is in the server alone, this is the one that counts most;
   - an `ux-sweeper` with the changed screens and the screens that show the same record, and no others: the whole list, and first of all `list`, `again`, `both` and `undo`.
5. **Every finding that was open there is tried again** by an `ux-checker`, on new data, beside what the three brought. `fixed` is said only of what was done again and stood, through the door that a person uses, in every place where the same thing is done. What only looks mended is the commonest fault of a change.
6. **The report opens with the answer:** may it go out, and if not, because of what. A change that was wanted is no finding.

It is no `quick` any more when more than a quarter of the parts are named, or something that all of them share: who may see what, how money is counted, how somebody comes in. Then say so, and propose `area` or `full`.

## To have it done by itself

In the project's own rules, one line: *"At the end of a piece of work that changed a screen, run the skill `ux-audit` with `due`, and do what it says; a `full` is proposed to me and not started."* It is the person who decides that, and who writes it or asks you to. A clock is a poor reason for a check: a day in which no screen changed needs none.
