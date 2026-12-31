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
- **The person and their patience come from `T cast`** and are copied as they are. Only a job that takes you more than 12 presses the shortest way gets more moves, three times as many as that and the same for every seat of its group (`--moves` when the person is opened, and on the card): nobody may end because the job is long. Do not make them milder, and add no hint because they are weak.
- **A group** (`P1-A`, `-B`, `-C`) gets the same job in the same words, and each a record of their own that looks the same: whoever comes second does not find what the first has done.
- `PLACE` stands on the card only when you sent one message yourself and saw where it went, and names that place. As long as something that `T look` named as able to reach real people (mail, messages, calls) has an address or a key that you did not see to be a pretended one, there is no such line: the tester stops before the button, and that is right. It opens sending and approving alone. Paying, ordering and deleting for good stay closed to a tester in every place.
- **In a place that real people use** the card says so in one line: `PLACE: real people use this system. What the check holds is held; the name of everything that you make ends with "test 7".` It has that second half only when records may be made there ([how](real.md)).
- What the person would really know (their phone number, the order's number, what the customer said) is on the card. What they would not know is not.
- **Whoever comes from an advertisement** has on the card what it promised: its words, the price and what that buys, the terms, and the program it opened in. The whole link, with what stands after the "?", is the address that you open them with. They never heard of this place, and leave to where they came from and not to the first page. Nobody has the advertisement: they come by the link alone, and the report judges no promise.
- **One thing that they know is not so,** of the kind that `T cast` dealt to them and to nobody else here: on this card the house is number 21. You make it of the real data, as it would happen to this person in this work, and it stands among the others with no sign. Where it may do harm (another customer's record) it is a record of your own. Keep in the plan what is right, and what became of it goes into `brought`.
- **What they look at before they go on** is one or two things that whoever does this work on paper would make sure of, and another person of the group makes sure of others. It comes from the trade, not from the story of their life, and not from the screen.
- What the lead must do in between (bring a code, let a day pass, play the outside company) is not on the card: "wait for the lead at this point" is.
- A flow that goes from hand to hand (`FLOW1-A`, then `-B`): the next begins when the one before has ended, and in the state that was really left, not in a mended one. Somebody gave up in the middle: write it, bring the record to where the next one can begin, and say in the report that you did.

## The work of a month

In `full` one person of `T cast`, `WORK1`, does the work of a period one job after the other, and then what its end asks for. Nobody waits: the dates are typed. It shows what a short job cannot: what is forgotten, what piles up, what takes as long the tenth time as the first, and whether the sum of a month is what was put into it. Two agents play this person, because one that carries more than two hundred calls gets dear, and because at the end they may know only what was written down.

- **First the list, `calendar`,** out of the code and the documents: what the work has every day, every week, at the end of a month, and once a season or a year (a closing, a count, hours, who has not paid, copying into the next one, a renewal), and whose it is. The longest period whose dates the product takes is the one that is played, as a rule the month that has just ended (`period` of `WORK1`).
- **`WORK1`:** the role that works here the most, and twelve to fifteen jobs with their dates. Most are of two or three kinds that come again and again, each on another record and numbered (`new-call-1`, `new-call-2`); between them somebody who calls and asks, and something that is promised for later. One in the middle carries the word `CUT`, one after two thirds `TIRED`. Keep the state. Then, by you, two or three records come in and somebody answers something.
- **`WORK1-END`:** a fresh agent with the second card, `paper` and `mine` of the first result and nothing else of it, the state, and three to six jobs: what is left, somebody who asks about the period, and what the list has for its end. What the end asks of another role goes to a person of that role, on the same records.
- **What only the clock of the server does** (a reminder after thirty days, a renewal by night) has `"clock": true`. In a copy you move its clock, or make its records old by the project's own functions and start the work of the night by its own command, and `moved` says how. Otherwise it is `not`, and in a place that real people use always.
- `kinds` of `WORK1` says each kind in words of a person: `{"new-call": "Opening a call"}`. `T group` lays the first time beside the last, and every total beside what was put in. What comes thirty times a day is weighed by the day, and the finding says so.
- Nobody works in it (a site): `work_not` says why, and there is no list.

## The lead's side of the hands

`person.mjs --help` explains all of it.

| | |
| --- | --- |
| `open <member> --run RUN --address URL --device phone\|tablet\|computer\|large` | A browser of its own, which cannot leave this address. `--also URL` for a second one that belongs, `--state FILE` begins signed in, `--hands keyboard\|finger`, `--zoom 200`, `--moves 40 --wrong 4` the patience for one job (`T cast` prints them), `--dark`, `--lang`, `--files DIR` for what this person may attach (invented files that you put there) |
| `state <member> --save FILE` | Keeps the signed-in state for the next time |
| `T paper KIND` | A paper that this person would bring ([how](circles.md#the-papers)), into `RUN/papers`, for `--files` |
| `fill-secret <member> --from-env NAME` | A password goes in without passing through text |
| `record <member>` | Every move with its time, and what the page said behind the scenes (errors, slow answers). The tester never sees it |
| `strip <member> <job>` | The pictures of a job in one row: how you look over a job in one glance |
| `close <member>`, `close --all`, `list` | At once when a scenario is over. Up to four are open together, in a real place two |

## Starting them

One agent `ux-tester` for each scenario, with its card as the whole prompt, on the `model` that `T cast` printed for this person; it is no line of the card. ("The model of this conversation": give its name, because without one the agent takes that of its own page.) Another one ran in the end? The report says which. Start as many together as there are browsers. When the product answers slowly because of your own load, fewer: a slow page that you caused is not a finding.
Their results stand in `RUN/results/<ID>.json`, their pictures in `RUN/shots/`. Read both. A sentence of a tester that no picture backs is a question, not a fact. **`after`** is what they say when it is over; how hard it was is an opinion of somebody who does not exist, and is good for one thing: to lay three beside each other (`T group`).

**No agents, or no pictures?** You play from the card, scenario after scenario, and write down before each step what you expect. The report says "played by whoever had read the code": fewer people get stuck like that than in life.

## The checker

An agent `ux-checker` gets the claims in neutral words, each with the names of the notes it was made of (as `T claims` prints them), the steps, a fresh record and the same device. It does not get your opinion or the weight you thought of. Where a detail that was dealt as not so had a part in it, the claim says which, and what is right. For each claim: how many times of how many it came back, what it is, the exact words, a picture, what is really stored, whether it is known. In `full` a claim is given to somebody who did not play it.
**Do not wait for the last tester, and not with one checker.** No more than five claims to one, up to four at the same time, each with the claims of one group of screens, a place of its own and a file of its own (`RUN/results/check-1.json`, `check-2.json`). The first begins as soon as the first testers have ended, and nobody waits for the last one.
**The sweeper's file grows while it works:** read it whenever a checker ends, and give on what is heavy in it (P0, P1, money, people's details, or anything you doubt) together with what the testers said of the same screens. What is light in it, and came back twice in its own hands, needs no other hands: look at its picture and at what was stored, and hold it against the documents.
**A file that the product made** (`RUN/files/`) goes to a checker: in a circle all, otherwise one of a kind.
Give it also three or four jobs that were called done, to see whether they were: **done and not stored is a heavy finding, even when the tester was pleased.**

## When the report is written

Two look at it who did not write it, at the same time, about ten minutes. Neither hears what you think of the report.

**The lines.** `T sheet` writes `RUN/reading.md`: every line of the report beside what the people, the sweepers and the checkers wrote down. An agent `ux-reader` gets the path of `RUN` and of the sheet, and not a word more. Two readers wherever `T sheet` says so, a half each, with the lines and the file that it prints: the first has the people and what the report says of the whole, the second the findings with their notes and what was left out. What it flags is looked up in the file that it names, and then the sentence is written again, by what stands there. A lost note: a finding of its own, with a weight of its own, or the finding whose mend closes it. What you change after it is not read again: only what was flagged.

**The pictures.** Whoever wrote the report knows what each picture was meant to show, and sees it there. So a fresh `ux-checker` gets the path of `audit.json` and of the pictures, and not a word more: for each finding that has a picture it reads `title` and `happened`, opens the first picture, and says `shows`, `wrong screen`, `wrong moment` or `cannot be seen`. It looks at `look` too: is the ring on the thing? It writes `RUN/results/pictures.json`. Whatever does not show goes out: another picture, two for a change or for a thing that did not happen (before and after, in this order), or `no_picture`. **What came in after the holding, a picture or a finding, was held by nobody:** one more `ux-checker` gets these alone, into `pictures-2.json`, and `T check` asks for it.
