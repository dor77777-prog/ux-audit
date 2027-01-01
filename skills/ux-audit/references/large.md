# The product as one thing, and a very large one

A person who works in a system does not work in a screen. What they do begins at somebody else and ends at a third, and the faults that cost the most stand between the parts. So before any scenario is written, the whole is put on one page.

## The map

`T map` writes `map.json` in the audit's home: the parts, by the pages that a person can come to, the roles, and the records that the product keeps. That is a frame. What only somebody who looked can say, you write into it, once, and the next runs begin from it:

| | |
| --- | --- |
| `title` | What its people call it, in the language of the report. The report and `coverage` use this name |
| `for` | One line, in that language too: what somebody comes here to do |
| `who` | The roles that work here |
| `records`, `from`, `to` | What is kept here, which part it comes from, which part it goes on to |
| `can` | Everything that a person can do here, each with a short name in English letters and in words of that language: `{"cancel": "Cancel an order", "send": "Send the quote"}`. Every button that changes, sends, finds or prints something, also those inside a card and behind a menu; not "open" and "close". `{}` where one only looks. The report counts how many of them somebody did, and the next run begins with those that nobody ever did |
| `papers` | What somebody brings, signs or gets as a file here ([whole circles](circles.md)). `{}` where there is nothing of the kind, so that `T map` does not ask again |
| `state` | `built`. `half`: opens, and a part of it is not there. `planned`: the documents speak of it and there is nothing |

- A page that holds many jobs (the card of a customer, with eight tabs) is several parts: add them by hand. Two pages of one job are one: `"into"`. What is no part of the product (a page for developers, a catalogue of buttons): `"drop"`, with the reason.
- Open each part before you describe it, with a test person of its role. What the code says about a screen is not what stands on it.
- More than twelve parts: two or three agents `ux-examiner` share them, a third each. Each opens its parts and writes these lines into `RUN/results/map-<n>.json`, and you join them.

## Read the map before you plan

Five questions. Each answer is a suspicion and goes into `plan.md` as a job for somebody; none is a finding yet.
1. **Which record passes through the most hands?** That is the backbone, and `FLOW1` follows it from its first word to the money and to the end. A second record that others wait for is `FLOW2`.
2. **What is there twice?** Two parts with the same `for`, two that write the same record, one state with two names, two lists of the same people. Somebody does the job in the one, and the next person looks in the other.
3. **What is kept and shown to nobody?** `T map` lists the records that no part names.
4. **What hangs in the air?** A part that nothing comes to and nothing goes from; a role with no part of its own; a part that no role works in.
5. **What was never played, what did nobody ever do, and what is known by one look alone?** `T start` says the first two by name, `T known` the third: how many did a job in each part, what the round tried there and what it never did. That comes first. A part that was called fine is gone to again in another way than the last time: another role, a later day, the act that is missing.

## In waves

Up to twelve parts: one wave, 12 to 16 scenarios. `T cast` deals more people when you ask for them (`--alone 6`). Above that `T map` says about how many people, in how many waves, and what it takes. **Say it to the person and ask before anybody plays:** everything now, or the parts that matter most now and the rest in the next run. Name those parts, your recommendation first: where money, promises and people's details pass, and what was never played. Their request said it already, or nobody is there to answer (a run by a clock, a command with no conversation): everything, without waiting. Only some now: the run stays `full`, every other part stands in `not_played` with "left for the next run, by decision", and the next one begins there.
- **The first wave is the backbone and one group:** the flows, station after station, and beside them the three who do the same job. While they play, the examiners read, and one for every eight parts writes what each role comes for before it opens a screen (lens 10).
- **Then the parts,** in groups that share a record. One tester is one role on one ordinary day, with two to four jobs, each in another part. Money, people's details and decisions before settings and lists.
- **The last wave is what crosses everything:** the same thing done in both of its places, who sees what, the busy customer and the empty one, what only looks as if it works, and whatever the waves before made you suspect.
- **The round of the screens goes with the waves:** beside the testers of a wave, an agent `ux-sweeper` for every line that `T share RUN --parts a,b,c` prints for its parts. What saves money, promises or people's details comes first; a part that only shows gets `sight`, `none`, `many`, `small` and `address`.
- **After each wave, before the next:** read the results, sort them, take numbers for findings, and write into `plan.md` where it stands: who played, what is left, what was learned. A run that is cut goes on from there. Do not carry pictures and long results along; they are in the folder.
- It cannot all be done today: stop at the end of a wave and not in the middle of one, and write the report. It says by itself which parts nobody came to, and the next run begins with them. **A whole that was looked at in part, and says so, is worth more than one that looks whole.**

In `coverage` write only what somebody played, saw or read, and in `did` of a scenario only what was carried to its end. Every other part of the map appears as not covered.

## What only looks as if it works

Large systems grow screens faster than what stands behind them. The screen is polite and nothing happened. How it is caught:

| It looks like | Try |
| --- | --- |
| A button that answers with nothing, or with a nice word | What changed after a refresh, and at the next person? |
| "Saved" | Leave, come back, look again. Then in what is really stored |
| A number at the head of a page | Write it down, do the thing that should change it, look again. The same number in another part: do they agree? |
| A filter, a search, a choice of dates | Two different choices that must give two different answers |
| A report, a graph | Two periods, two customers. The same picture twice is no report |
| A setting | Change it, and look for what should be otherwise |

Its kind is `hollow`. Whoever reads the code finds the suspicion (an empty handler, a list written into the page, a fixed number), and somebody at the screen confirms it. A screen that says "coming soon", or that the documents call not built, is a boundary and no finding; one that lets a person believe is.
