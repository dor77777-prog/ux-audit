# A business of the check, inside a living system

Many systems hold many of something (clinics, shops, studios) and keep them apart by themselves. There the check works in a business of its own: one that it opens by signing up, as a new customer does, or one that was prepared for it. Its own people play the whole work there; at the end it is closed, or stays open for the round after each update. No real one is entered or changed. [The page of real places](real.md) holds here too; where the two differ, this one does.

## Read first, and write it in `plan.md`

`UX-AUDIT.md` may know it ("A business for trying"). A way in it that goes around signing up (a line in the database, a key of the system) is material, and no permission.

1. **Does it hold many?** Most tables carry the number of a business (`tenant_id`, `org_id`). It serves only one: [records with a mark](real.md#before-the-first-one-comes-in-one-question).
2. **Can one sign up?** Which act makes the business (`POST /api/signup`, or several, step after step), on which screen, what does it ask for, and what does it set going, with file and line: a mail, a call from the team to every new customer, a trial that turns into a payment? Only whoever runs the system can make one: there is no signing up.
3. **What does the product send by itself** during the work, to whom, on which act?
4. **Where does a document go** (an invoice, a receipt)? It stays in the system, or it binds: an outside company gives it a number, the law counts it, each one costs.
5. **Can whoever opened it close it,** and what is kept then? What do all businesses share?
6. **Can a business there order, book, bid or write to another** (a market, tenders)? The hold does not know such an order. Yes, or not known: only look, and play the work in a copy. No: `--apart` says where you read it.

`T map` is filled from the code till then, and put right by the first who is in. No code: the question says that the rest is not known.

## Ask, once

| | |
| --- | --- |
| One can sign up | `T space ask --name "NAME" --sets "<what signing up sets going>" --sends "<what the product sends by itself>"`, and `--stays` when nobody who opened one can close it |
| No, and one was prepared: `UX-AUDIT.md` or the person says so | `T space ask --given "NAME" --sends "…"` |
| No, and none was | `T space ask --prepare "NAME" --roles "<the roles>"`. Under `send:` stand the words for whoever builds the system: give them to the person first. You send nothing yourself |

It prints the question and its answers: into the dialog as they stand, before anybody comes in. Beside it only the models may be asked for, when nobody ever chose. What you write is in the person's language, or `nothing`. `NAME` is what this system holds, a word for trying, a number: `מרפאת בדיקה 7`, `Studio check 7`. **A person in a hurry is asked too, and "you have all the keys" is no answer.** Nobody to answer: only look.

- **Yes, with messages to them:** right after `space open` or `space given`, `T place URL --ours "<their phone>, <their mail>" --says "their own"` and `T space allow URL "POST /api/messages" --says "<their words>"`. The customers to whom the product writes carry these two, and so does whoever signs up where a code or a link is sent.
- **Yes, without:** an act that only sends stays held. What the product sends as it saves goes out, to numbers of nobody: `boundaries` says "not checked", never "none sent".
- Everybody else carries what is nobody's by its form, and goes by itself: `050-0000417`, `check-417@example.com`.
- **They wait for a business:** you look meanwhile, and when it is ready `--given` asks for the yes and the messages. They go on without it: `T space failed URL --at none --name "…" --says "…"`.

## Opening it by signing up

1. `T space open URL --name "NAME" --by "POST /api/signup" --says "yes, in this conversation; a mail and a line to the team: signup.js 11" --apart "<file and line>"`.
2. **A person of the check signs up, and not you.** It is the first hour of every new customer, and what they meet there is a finding. An ordinary one, from the `FLOW` seats: one who gives up leaves nothing for the others. In the place of "some weeks here" the card says "sees this product for the first time". One browser, once. They know the name of the business to the letter, a phone, a mail, and whom they bring in. And one line more: `With the cursor in a field for a password: HANDS fill-secret ME --made owner. It is typed for you, and nobody sees it. For Omer: --made desk.` They gave up: write it, and finish it in the same browser.
3. `T space` says who is in: whoever the product showed the name of the business as theirs. Nobody is: open its settings on the screen. Then `state`, and `close`.
4. **The owner adds the people on the product's own screen, each in a role:** the second job on the same card. The desk then comes in with the same `--made desk`, and `T people add`. `RUN/passwords.json` is opened by nobody.

## One that was given

1. The people go into a file in RUN, a line for each: name, role, phone or mail, and never a password or a code. `T space given URL --name "NAME" --people RUN/given.txt --says "<who gave it, until when, how a code is got, who closes it>" --apart "<file and line>" --alone "<who says that they are in no other business there>"`.
2. **Each of them comes in once, and nobody else does:** [in the window](real.md#coming-in), where the person types the code, or with a code that you read by the command that the project names. `state` at once, and every scenario of this role opens with it. People who work there share the count of codes: take no more than half of it in an hour. "Too many": nobody tries again, and the person hears it. Go on with those who are in, and `boundaries` says who was not. Nobody is: `T space failed URL --at tries --says "…"`.
3. The product shows another name: close that browser, and ask. A role is missing: ask for it too; till then it is not played.

## The work

- **Everything that can be done (`can` in the map) is in somebody's job, and every record goes to its end through each role that touches it.** After each hand-over you look on the screen of the next one: did it arrive, is it whole, how did they learn of it?
- [The work of a month](testers.md#the-work-of-a-month) or of a year is played too, with its dates, and nobody waits. What only the server's clock does (a morning reminder) is played in a copy (first `T place URL --is trial --says "…"`), or is `not` in `calendar`.
- **A role with a short menu** ("My lessons" alone beside the business's name): its marked page looks like another business, and that browser only looks. Before they come in, say every page of that menu as the screen shows it: `T space allow URL "PAGE My lessons, PAGE My hours" --says "menu.js:91"`. Never a name of a business.
- On each card: `PLACE: real people use this system, and you work in a business of the check. What the check holds is held.` No name needs a mark.
- Two browsers and the slow pace stay: say that it takes longer. A hundred rows only in a copy. Seen only there: `where` says so.

| Held | |
| --- | --- |
| Always | What really pays: a card, a charge, a subscription, an order from a supplier. Another business. What is of the whole system: its plans, settings and people, and a change in a list that all share. A phone, a mail or a plate that is not the check's (more of its own: `T place URL --ours "10-000-9**"`) |
| Until the person's yes | What sends |
| Until you read where it goes | What writes down a payment, or makes an invoice or a receipt. It stays in the system: `T space allow URL "POST /api/receipts" --says "receipts.js 12: kept there alone"`; it is made, then cancelled. **Every one binds or costs: it stays held, and another that binds nothing is played in its place** (a draft, a quote); `boundaries` says which |
| Until you read that it stays inside | A change of many at once that names no record: `T space allow` too |
| Until it was seen | A record whose number nobody of the check was shown in there: open it on the screen, then press again |

Everything else goes, unknown fields too. What stayed held goes to `boundaries`.

## One business sees another

Somebody or something appears that is older than the business, or another's: the hands stop all writing. A list that all share (cities, kinds), or what a document says is meant so: no finding. Else it is one of the first weight, and the person hears it now: on which screen, and no name out of it. Nobody looks how much more can be seen. Then `T space looked URL --says "<what it was>"`, and the work goes on. What only the code makes you suspect is tried in a copy.

## It did not open

`T space failed URL --at <word> --says "<what stood on the screen>"`, in the person's language. What it prints is said to them at once.

| `--at` | |
| --- | --- |
| `closed` | Signing up is there, and takes nobody new |
| `invited` | Only with an invitation |
| `approval` | The form went out, and somebody has to approve it |
| `code` | A code by phone or mail, and nobody to read it |
| `mail` | A link in a mail has to be pressed |
| `card` | A card, also "only for the trial" |
| `human` | "Prove that you are human" |
| `tries` | Too many tries, or too many codes |
| `error` | The product failed: a finding too |
| `none` | One cannot sign up, and none was prepared |
| `other` | Whatever else: `--says` carries it |

None of these is gone around. The person can bring what is missing now: `T space open` and `allow` once more, `open … --window`, and they type it there, not in the chat. Else **the check goes on without it:** it looks, and the work is played in a copy. A form that went out is not sent again before you know what the first one left.

## The end

What lies in the future is cancelled. Then the person is asked, once: `T space ask --keep URL --costs "<from which day, or nothing>"`. No answer: it is closed.

- **It stays open:** its people stay too, each with a way in: `--made`, or `state ME --save RUN/states/desk.json`. `T space keep URL --says "<their words>"`, and the first round is written now, while the screens are known: the skill `guard`. To close it later: `T space back URL --name "NAME"` in a new run, and as below.
- **Opened by signing up:** whom the check added is switched off, and the owner closes it on the product's own screen. Look, then `T space gone URL "came in again: there is no such business"`. Closed and kept, or it cannot be closed: `T space stays URL "<what stays, and who can take it away>"`. No trial is left that turns into a payment: `T space allow` lets go the act that ends our own plan. Else the person hears the day on which it begins to cost.
- **Given:** nothing is erased and no closing is tried. Whoever gave it is asked to switch it off: `T space returned URL "<who was asked, what they said, what is left in it>"`.

`T check` waits for one of these, and after a check that broke off this comes first. The last message: its name, number, what is left there, and what was held and so not checked.
