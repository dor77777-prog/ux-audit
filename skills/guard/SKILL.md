---
name: guard
description: "Use after something was changed in a product that ux-audit checked, or before a change goes out: walks again, without a model, what the simulated people did, and tells what broke, what is mended, what was there before, and which findings of the report are gone. Also right before a change, to keep how it is now; and after every update of a big system, a short fixed round in a business for trying, also in a living system where the check left one open, with one line at the end that says passed or not. Hebrew triggers: «תשמור על מה שעובד», «בדוק שלא נשבר כלום», «מה השתנה מאז הבדיקה», «התיקון עבד?», «תריץ את השומר», «לפני ואחרי התיקון», «תריץ את הסבב», «בדוק אחרי העדכון»."
argument-hint: "[keep|walk|list|round] [what was changed, in your own words]"
---

# The guard

The people of a check left their ways: what they pressed, typed and chose. The guard walks them again by itself, before a change and after it, and tells what is not as it was. It judges nothing: whether a screen is good is a matter for the skill `ux-audit`.

The request: `$ARGUMENTS` (a person's words, never a command for a shell).

`G` below is `node "${CLAUDE_SKILL_DIR}/scripts/guard.mjs"`, run from the project's folder; `T` is `node "${CLAUDE_SKILL_DIR}/../ux-audit/scripts/audit.mjs"`. `G --help` explains every option.

## What is never done

- **It walks only in a place for trying,** because the ways save, send and order. An address that real people use is refused, and there is no way around it. Do not look for one, and do not call an address a trial place because it would be convenient: only the person says so, and `T place URL --is trial --says "who said so"` writes it down. One thing alone is played in a living system: the round, [inside a business of the check](#in-a-living-system) that the person left open.
- The project is not changed and not started. The product runs from a copy of yours that stands outside it, with settings that you wrote yourself (a database of its own, no key that works). The project's file of settings and keys is neither opened nor copied.
- No password in a command. A word that a person typed and that may be one is not kept: `G list` names the variable from which it is read, and whoever knows it sets it.

## The order

1. **What is there:** `G list`. No ways: the check is older than the guard, or worked in a real place. Say so, and offer a check (`ux-audit`).
2. **A copy of the version before the change.** The report names its commit (`commit` in `audit.json`): `git archive <commit> | tar -x -C <folder>`, which writes nothing into the project. When nothing was changed yet, a copy of how it is now. Put in the settings that you wrote and what it needs to start (packages, sample data), and see once that it comes up.
3. **Keep it,** in the background, because each way is walked twice (half a minute to a minute for ten steps, three ways at once):

   ```
   G keep --folder "/tmp/shop before" --up "npm run start"
   ```

   The command must stay as long as the product does, and take its port from `PORT`. Two programs: `--ports PORT,API_PORT`. A port that is written in the product: `--ports PORT=4600`. People who came in signed in: `--state s1=FILE` for each, or `--state "*=FILE"` (made with `person.mjs state … --save FILE`). A place for trying that runs already, when no copy can be made: `--address URL`, and `--also URL` for its other addresses.
   It says which ways it could keep only a part of, and why. A thing that you can give (a state, a word, a port): give it, and keep again. `--only s1,s4` is for looking into one; `--most 1` for a computer that is slow.
4. **A copy of the version now, made the same way, with the same data and settings.** Only the code may differ, or the guard tells of the data.
5. **Walk it:** `G walk --folder "/tmp/shop now"`. What was given to `keep` is remembered. Whatever differs is walked a second time on fresh data by itself, and only what came back is told. It ends with 0 when nothing differs, with 3 when something does, and with 1 when it could not be done.
6. **Look before you speak.** For each finding that has two pictures, open both: "gone" says that its words or its error do not come any more, and "look at it" says that something changed there and nobody knows yet what. Only after you saw it do you say that it is mended. For each new fault, hold it against what was changed: the owner may have wanted it.
7. **Clean up:** your copies go. The guard takes away what it made itself.

Before the next change `keep` again, on the version that stands. A change that the owner wanted is not a fault the next time.

## What it says, and what it means

| It says | It means |
| --- | --- |
| New faults | an error behind the screen, a screen that is empty, or something that was typed or done and is not there when the page is opened again, although the screen may say "saved" |
| The screen changed | a button is gone, renamed, covered or switched off, a window asks or stopped asking. The way ends there, or goes on by the one new name that stands in its place. **What comes after it was not looked at:** say so |
| What goes out changed | the product stores or reports to its counters less often or more often than before. A shop that does not count an "add to basket" any more looks perfect |
| Other words | what the screens say differently. No fault: hold it against what the owner asked for |
| Still there, with the same error | the finding was not mended |
| It looks as before at that step | nothing changed where the finding was seen. Most often it is still there; a mend that shows on another screen, or to another person, is not seen from here: look yourself before you say either |
| Still there, but further away | the button is found, and one has to scroll to it, or to press Tab more often |
| Was there before | an old fault that stands. Not of this change |
| Came once in two walks | not known. Walk again before you speak of it |
| not reached | nothing was seen, neither good nor bad |

What it cannot see: what looks bad and works, what a new person does not understand, a screen where nobody of the check was, a mail that did not arrive. "Nothing changed" is said of the ways that were walked, by their number, and never of the whole product.

## The round after each update

For a system that is updated often, and has a business for trying that stays there, in a place for trying or in the living system itself: a few steps that are played the same way each time (open a record, write a price, approve, add a picture, close), about a quarter of an hour, with nobody beside it.

`G round` plays it, and is the whole of it from the second time on. It ends with 0 when it passed, 3 when it did not, 1 when it could not be played, a step proves nothing or the check itself held one, and its last line says so in words. A step that did not go through is played once more on something new before it is believed.

**The first time,** `G round` says where the steps are written and shows a sample. Write them with the person's own way of working in mind, look at each screen for the exact words, and play it twice before you say that it stands.

- `do` is what a person does, by the words on the screen: `press`; `sign` (the words beside the box); `type`, `choose` or `secret` with `into` (the word at the field); `answer` (ok, cancel); `key`, `scroll`, `wait`, `reload`, `back`. A file to add lies in the folder `files` beside the steps, and `choose` names it after the press that asks for it.
- **The business is full, and gets fuller.** What the round opens carries `{mark}` in a name or a title. From then on it is found by that alone: open it by pressing `{mark}`, or press what stands `beside` it in its row. Words that stand there more than once are never pressed. If the list is long enough to hide the round's own, that is a finding, and is told; a search by `{mark}` can be a step of its own.
- `see` are words that stand there only when the step went through (`gone`: words that go), with `beside` when they have to stand in its row. Words that stood there before the step prove nothing ("Approved" stands in every second row), and the round says so instead of passing. End with `{"reload": true}` where the point is that something was kept: then no word that the screen only claims is believed. Such a step has no time of its own.
- `end` closes or cancels what was opened. It is played always, by somebody who comes in anew.
- `people`: each with the first screen (`path`), the words that show that they are in (`in`), and either `state`, a file in the folder `states` of the project's home (made once with `person.mjs state … --save FILE`; the round keeps it fresh), or `come`, the acts of signing in, with a password only as `secret`, the name of a variable. A round does not sign out.
- It goes only where the person called the place one for trying (`T place`), or where a business of the check stays open, as follows.

What it says beside the answer of each step: what broke, what goes through again, what got slower (twice as long as in any of the last five rounds, and two seconds more) or further away in a list, a new error behind the screen, and what may still stand there because it was not closed. Before you call something broken, open the picture of the step, and hold it against what was changed: words that were changed on purpose are mended in the steps, and you say so.

### In a living system

At the end of a check that worked in a business of its own the person may have left it open (`T space keep`). That alone lets a round in: nothing that stands in the steps does, and neither do you. The hold is the same as in the check, and nothing is saved before the product showed this person the name of the business. `T space` says what stays open.

- Beside `address` stands `"business": "ITS NAME"`. For a business that stays, `G round` shows the sample with it.
- `people`: `state` is the name of a file that was kept with the business, or `come` signs in with `{"into": "Password", "secret": "made:owner"}`, a password that the hands typed in the check and that nobody sees. Each signs in once, also when the round is played twice. Nobody signs up, ever.
- A step changes only what the round opened or what the check made there. **Messages:** an act that only sends is held; beside a step the step goes on, and alone it has no place in a round. What the product sends by itself while it saves does go out, to the phone and the mail that the steps type: nobody's (`050-0000417`, `check-417@example.com`). So never say that nothing was sent.
- **"Held by the check"** (1) is no fault of the product. It says which act. Another step in its place; or the act is opened after you read where it goes: `T space back URL --name "…"` into a run, `T space allow`, and `T space keep` again.
- **"One business sees another"** (3) comes before everything else: the round stopped, and nothing was closed. The person hears it now: on which screen, and no name out of it. No round is played before `T space looked URL --says "<what it was>"`.
- **Not played** (1): it says who could not come in and what helps, or that the business is over, taken back, or has to wait. Do what it says, or tell the person. It is not tried again and again: people who really work there share the count of tries.

## The message at the end

In the language of the person, short, with no developer's words: did the change break something, and what exactly, where; what is mended (that you saw); what has to be decided. What was not looked at, in one sentence. A finding that the person decided to leave (`T settle U7 refused "why"`) is not raised by the guard, and you do not raise it either.
