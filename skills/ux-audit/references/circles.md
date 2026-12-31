# A whole circle, with its papers

For a product in which something is filled in, signed, made as a file or handed over. `T map` says which parts seem to; look, and write into the map what each of them has (`papers`, [below](#in-the-map)), or `{}`. None at all: close this page.

A circle is one record on its way, from whoever begins it to the last act that somebody waits for: a basket, an order, a bill and a return; an appointment, a consent and a summary; an enrolment, a parent's signature and a receipt; a request, an offer and an approval. "Saved" on a screen is not its end. Its end is that the last paper was made and looked at, and that whoever waits for it knows.

## In the map

`"papers": {"summary": {"says": "The summary of the visit", "is": ["out"]}, "consent": {"says": "The consent", "is": ["sign", "out"]}}`: a short name (from then on it is called `part.name`, `visits.summary`), the words of its people in the language of the report, and what happens to it here: `in` somebody brings it, `out` the product makes it, `sign` somebody signs it.

## Which circles

1. **What changes between one and another?** Who pays, which body stands behind it, what kind of case, which papers, who hands in. Out of the code (the lists, the settings of a body, every "if" over a kind) and the documents of the project. Into `RUN/circles.json`:
   `{"vary": {"payer": {"says": "Who pays", "values": {"self": "The customer", "fund": "The fund"}, "from": "docs/PAYING.md, line 12"}}, "together": [["payer", "case"]], "never": [{"payer": "fund", "case": "walk-in", "why": "A fund pays only what was approved before", "from": "docs/PAYING.md, line 30"}]}`
   In a second check it begins from the table of the last one: does it still hold?
2. **Which pairs matter** (`together`): where the one changes what the other asks for. Two things that never meet in the code are no pair. What cannot be together stands in `never`.
3. `T circles RUN` chooses the fewest that meet all of it. More than twelve, or more than the people of this run can carry: say so to the person together with the other question of the beginning, and recommend the number for the values alone. The rest goes to `not_done`.
4. **Write what is expected before anybody plays:** `T circles RUN --expect C1 "…"`: which papers, in which state it ends, who hears of it, and by which rule of the project. A rule that you did not find is a question to the person and not a guess: "no rule found". Once people play it is not changed, and what is written late is marked late. What came out otherwise is a finding, or you read the rule wrongly, and the report says which.

In `full`: the table, and `FLOW1` is the first of its circles. In `area`: the circles that pass through it, three at the most. In `quick`: one.

## Who takes part

- **Whoever begins it,** on a device of their own and by the way in which they really come: a link of their own, a form of the site, a telephone call that somebody at the desk writes down.
- **Everybody whose hands it passes,** each in their role, one after the other, in the state that was really left.
- **Whoever is outside and has to do something:** the one who signs, the one who approves. By their own link, with no account.
- Over all the circles together, once each: somebody who fills half and comes back the next day; a second person who has to sign; somebody who brings the wrong paper; somebody who did the first half elsewhere, comes in the middle and hands over what they have.

These are part of the plan's number of scenarios, not beside it: a circle of five stations takes the place of five. The first circle is played by `FLOW1-A`, `FLOW1-B` …, the others by those who play alone (`S1`, `S2` …: `T cast --alone` with as many as they need), and each scenario says its `circle`.

## The papers

- **What comes in** is made for the run: `T paper card --who "Dana Example" --says "Number: 12-345-67"` (`card`, `letter`, `bill`, `form`, `photo`; `--spoiled blurred`, `other`, `locked` …). Every one says SAMPLE, and takes invented details alone. The folder `RUN/papers` goes to `open --files`, and on the card stands what this person holds, in their words: "you took a picture of your licence in the car: licence.jpg". Is it blurred or the wrong one, the card does not say so; the plan does, and `papers.json` says what a product should have noticed. Taken without a word, it is a finding. The password of a locked one, sample-1234, stands on the card of whoever would know it.
- **What is filled in is filled to its last field,** with invented details, also what is not a must. What a person would not know, they do not write: that is a stop.
- **What is signed is signed** (`sign`), after the person looked at what they sign.
- **What the product makes** the hands keep in `RUN/files/`: a download, a file in a tab of its own, what went to the printer. A page that is made to be printed is kept only when its print is pressed: so the job goes that far, "and print it for the file". An agent `ux-checker` opens each beside what was typed. The person who played does not open files: whether they could see on the screen what they are about to hand over is a question of its own.

## Held is not the end

What would leave the product (to an authority, a bank, a customer, another company) goes to its pretended place in a copy, and is held in a place that real people use. The circle goes on from there:

1. **Look at what would have gone out:** to whom, with which papers, and was it said before the press.
2. **Set it as sent,** the way the product offers it to a person. There is no such way: in a copy by the project's own functions, and the plan says how. In a place that real people use the circle ends here: `held`.
3. **Play the answer from outside.** Over the circles together all of these: yes; yes, but less; something is missing; no; and nothing at all, for as long as the trade knows. It comes to somebody as it would in life, on their card: "this morning a letter came: approved, 4,000 and not 5,500".
4. **What happens next is the heart of it.** Who hears of it, and where do they see it? What has to be done now, and whose is it? Is only the one missing paper asked for again, or everything? What of the money, the date and the promise that hung on it? Does it ever come back to whoever began?

## What is written

In `audit.json`, and `T check` asks for each:
- in a scenario `"circle": "C1"` and `"papers": {"visits.summary": "whole"}`: `whole` it was made (or taken, or signed), it stands in the run, and somebody looked at it. `begun`. `seen`: somebody saw a button for it.
- `circles`: `[{"id": "C1", "stations": [{"who": "FLOW1-A", "did": "Opened the request, with the letter"}], "ended": "whole", "stopped": "", "after": "What happened when it was answered or taken back", "papers": [{"paper": "visits.summary", "file": "files/flow1-b-1.pdf", "looked": "ok"}], "as_expected": "ok", "findings": []}]`. `ended`: `whole`, `held` or `stopped`, and then `stopped` says where and why. `looked` and `as_expected`: `"ok"`, or the findings that came of it. **Each paper that is `whole` has its row in its own circle,** those that were brought and signed too: what the product only shows, takes in or lets sign has a picture (`shots/…`) as its `file`.
- `not_done`: for each circle that nobody played, and in `full` for each deed and paper that nobody brought to its end: `{"C4": "no_time", "bills.send": "held"}`, one of `not_built`, `no_screen`, `held`, `outside`, `no_time`.

The report counts by itself how much was carried to its end, and names what is left.
