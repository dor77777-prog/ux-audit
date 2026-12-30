# The testers

Whoever read the code knows where the button is. So the one who plays gets a card and a place to begin, and nothing of the plan, of earlier findings, or a hint. A mistake in a card spoils the result: check every name, number and sentence on it against the data before it goes out, but for the one thing that this person has wrong because it was dealt so.

## The card

```
ID: FLOW1-B
HANDS: node "<full path of the skill>/scripts/person.mjs"
RUN: <full path of the run's folder>
MEMBER: flow1-b      (already signed in, the browser is open)
LANGUAGE OF THE RESULT: Hebrew

Who: Hilda, 61, a team leader. In a yard, the phone in one hand.
How this person goes about it (these are orders, and stronger than what you are able to do):
- First day here. Knows the work itself, and not one word of this product …        (the lines of T cast, word by word)
- Little patience. After the second time that something did not go, …
What this person knows: the call is from 12 Mill Street, second floor. Whoever called is Mrs. Adler, and the phone ends in 417.
Before they pass it on they look at: is somebody already on the way, and what was promised. Not on the screen: a stop.
PLACE: messages of this copy go to the folder outbox/, seen there at 14:20. Sending and approving inside it are part of the job.
Jobs, in their own words, each with the name it is opened by:
1. new-call: "They told me a new call came in about a leak. Who is dealing with it?"
2. tell: "Make sure the technician knows."
Patience for each job: 40 moves, 2 wrong turns. After that this person gives up, and that is a good answer.
```

- The job says what the person wants, never what to press. No word that stands on a button.
- **The person and their patience come from `T cast`** and are copied as they are. Only a job that takes you more than 12 presses the shortest way gets more moves, three times as many as that and the same for every seat of its group (`--moves` when the person is opened, and on the card): nobody may end because the job is long. Do not make them milder so that they succeed, and do not add a hint because they are weak.
- **A group** (`P1-A`, `-B`, `-C`) gets the same job in the same words, and each a record of their own that looks the same: whoever comes second does not find what the first has done.
- `PLACE` stands on the card only when you sent one message yourself and saw where it went, and names that place. As long as something that `T look` named as able to reach real people (mail, messages, calls) has an address or a key that you did not see to be a pretended one, there is no such line: the tester stops before the button, and that is right. It opens sending and approving alone. Paying, ordering and deleting for good stay closed to a tester in every place.
- What the person would really know (their phone number, the order's number, what the customer said) is on the card. What they would not know is not.
- **One thing that they know is not so,** of the kind that `T cast` dealt to them and to nobody else here: on this card the house is number 21. You make it of the real data, as it would happen to this person in this work, and it stands among the others with no sign. Where it may do harm (another customer's record) it is a record of your own. Keep in the plan what is right, and what became of it goes into `brought`.
- **What they look at before they go on** is one or two things that whoever does this work on paper would make sure of, and another person of the group makes sure of others. It comes from the trade, not from the story of their life, and not from the screen.
- What the lead must do in between (bring a code, let a day pass, play the outside company) is not on the card: "wait for the lead at this point" is.
- A flow that goes from hand to hand (`FLOW1-A`, then `-B`): the next begins when the one before has ended, and in the state that was really left, not in a mended one. Somebody gave up in the middle: write it, bring the record to where the next one can begin, and say in the report that you did.

## The lead's side of the hands

`person.mjs --help` explains all of it.

| | |
| --- | --- |
| `open <member> --run RUN --address URL --device phone\|tablet\|computer\|large` | A browser of its own, which cannot leave this address. `--also URL` for a second one that belongs, `--state FILE` begins signed in, `--hands keyboard\|finger`, `--zoom 200`, `--moves 40 --wrong 4` the patience for one job (`T cast` prints them), `--dark`, `--lang`, `--files DIR` for what this person may attach (invented files that you put there) |
| `state <member> --save FILE` | Keeps the signed-in state for the next time |
| `fill-secret <member> --from-env NAME` | A password goes in without passing through text |
| `record <member>` | Every move with its time, and what the page said behind the scenes (errors, slow answers). The tester never sees it |
| `strip <member> <job>` | The pictures of a job in one row: how you look over a job in one glance |
| `close <member>`, `close --all`, `list` | At once when a scenario is over. Up to four are open together |

## Starting them

One agent `ux-tester` for each scenario, with its card as the whole prompt. Start as many together as there are browsers. When the product answers slowly because of your own load, fewer: a slow page that you caused is not a finding.
Their results stand in `RUN/results/<ID>.json`, their pictures in `RUN/shots/`. Read both. A sentence of a tester that no picture backs is a question, not a fact. **`after`** is what they say when it is over; how hard it was is an opinion of somebody who does not exist, and is good for one thing: to lay three beside each other (`T group`).

**No agents, or no pictures?** You play from the card, scenario after scenario, and write down before each step what you expect. The report says "played by whoever had read the code": fewer people get stuck like that than in life.

## The checker

An agent `ux-checker` gets the claims in neutral words, with the steps, a fresh record and the same device. It does not get your opinion or the weight you thought of. Where a detail that was dealt as not so had a part in it, the claim says which, and what is right. For each claim: how many times of how many it came back, what it is, the exact words, a picture, what is really stored, whether it is known. In `full` a claim is given to somebody who did not play it.
**Do not wait for the last tester, and not with one checker.** No more than five claims to one, up to four at the same time, each with the claims of one group of screens, a place of its own and a file of its own (`RUN/results/check-1.json`, `check-2.json`). The first begins as soon as the first testers have ended, and nobody waits for the last one.
**The sweeper's file grows while it works:** read it whenever a checker ends, and give on what is heavy in it (P0, P1, money, people's details, or anything you doubt) together with what the testers said of the same screens. What is light in it, and came back twice in its own hands, needs no other hands: look at its picture and at what was stored, hold it against the documents, and write `repeated` as it was.
Give it also three or four jobs that were called done, to see whether they were: **done and not stored is a heavy finding, even when the tester was pleased.**

**The pictures, at the end.** Whoever wrote the report knows what each picture was meant to show, and sees it there. So a fresh `ux-checker` gets the path of `audit.json` and of the pictures, and not a word more: for each finding that has a picture it reads `title` and `happened`, opens the first picture, and says `shows`, `wrong screen`, `wrong moment` (before it happened, or after) or `cannot be seen` (a thing that did not happen has no picture: take the one that shows where the person expected it, or say `no_picture`). It looks at `look` too: is the ring on the thing? It writes `RUN/results/pictures.json`. A few minutes, beside your own writing of the conclusions.
