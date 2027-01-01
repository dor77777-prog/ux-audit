# The report

`T start` writes a draft of `audit.json` into the run's folder. Fill it; `T check` prints everything that is missing at once; `T report` makes `report.html` of it, one file with the pictures inside that can be handed on by itself, and updates the memory. It may be made again as often as needed.

**Who reads it:** a person who was not there and does not program. Short and whole sentences in their language, not notes with semicolons between them, and the words that stand on the screen in quotation marks. How the check was run (who pressed for whom, which tool) is no part of what happened. Files and code only in `cause`. And after them a Claude that was not there either: everything it needs to propose a mend stands in `audit.json`.

```json
{
  "version": 3, "language": "en", "project": "Service desk", "mode": "full", "date": "2026-12-29 16:05",
  "build": "0.4, a1b2c3d", "environment": "Local server, invented data, a phone's size and not a phone", "scope": "From opening a call to closing it",
  "pretended": ["Signing in: a name is pressed in a list, and no code arrives", "What is stored: gone when the server stops"],
  "summary": "People can work with it, but in two places it says that something was done when it was not.\nTwo or three more lines, each of its own: where they get stuck, what to mend first. No count of people: the page counts by itself.",
  "models": [{"who": "The testers", "did": "Played the people, from pictures alone", "model": "Opus 5.6"}, {"who": "The checker", "did": "Repeated every finding, and did not play", "model": "Opus 5.6"}, {"who": "The lead", "did": "Planned, sorted and wrote", "model": "Opus 5.6"}],
  "conclusions": [{"title": "An answer is saved and nobody is told", "says": "In both hand-overs the other side has to look for it. It is one missing part, not two mends.", "findings": ["U1", "U2"]}],
  "proposals": [{"title": "A 'waiting for me' line on every home page", "gives": "The manager sees that a spend waits without being called", "how": "One place that all the kinds of waiting go into", "value": 3, "effort": "M", "findings": ["U1", "U2"], "first_step": "Show the number beside the menu word 'Spends'"}],
  "scenarios": [{
    "id": "FLOW1-A", "persona": "Manager, between two meetings", "role": "manager", "device": "computer 1440x900",
    "goal": "Is anything waiting for me? This part is too dear, I want to refuse it", "checkpoint": "The spend stands as refused after a refresh, with the reason",
    "status": "friction", "moves": 11, "wrong": 2, "minutes": 3, "observed": "Refused it, with a reason. Found it only by opening every call.",
    "steps": ["Looked for what waits on the home page", "Opened three calls", "Refused the spend"], "evidence": ["shots/FLOW1-A-02.png"], "findings": ["U2"], "sent": ["spends.refuse"], "did": ["spends.refuse"],
    "brought": {"what": "The name of the part: two parts are called so", "came": "mended"}
  }, {
    "id": "FLOW1-B", "persona": "Technician, on a ladder", "role": "technician", "device": "phone 390x844, simulated",
    "goal": "Did they approve the part?", "checkpoint": "Sees the answer and the reason",
    "status": "partial", "moves": 14, "wrong": 3, "minutes": 4, "observed": "Saw 'refused'. The reason stands nowhere.",
    "steps": ["Opened the call", "Looked in spends", "Looked in the menu"], "evidence": ["shots/FLOW1-B-03.png"], "findings": ["U1"]
  }],
  "findings": [{
    "id": "U1", "title": "The technician does not see why he was refused", "kind": "handoff", "priority": "P1", "state": "new", "area": "Spends", "from": ["FLOW1-B:1", "check-1:way-1"],
    "cases": [{"of": ["FLOW1-B:1"], "says": "In the call, under spends, after the manager refused: only 'refused' stands there"}, {"of": ["check-1:way-1"], "says": "In the list of spends, as the same technician: the row says 'refused', and pressing it opens nothing"}],
    "who": "technician", "where": "Call, spends", "happened": "The manager wrote a reason. The technician sees only 'refused'.",
    "before": "A technician, with a spend that he asked for and that waits", "expected": "He reads why it was refused", "rule": "README, 'Every refusal has its reason'", "kept": "shown", "harm": "Every technician, at each refusal",
    "impact": "He calls the office, or buys without approval.", "proof": "seen", "repeated": "2 of 2, another tester",
    "evidence": ["shots/FLOW1-B-03.png"], "look": {"shots/FLOW1-B-03.png": [16, 420, 358, 64]}, "fix": "Show the reason beside 'refused'.", "check": "Refuse with a reason; the technician sees it without looking for it.",
    "cause": "The reason is stored and not shown (public/app.js, call)"
  }, {
    "id": "U2", "title": "Nothing says that a spend waits for the manager", "kind": "handoff", "priority": "P2", "state": "new", "area": "Spends", "from": ["FLOW1-A:1"],
    "who": "manager", "where": "Home page", "happened": "A spend waited. The home page said 'Good morning' and nothing else.",
    "before": "A manager, with a spend that waits for her", "expected": "The first page says that something waits", "kept": "shown", "harm": "The manager and the technician, with each spend",
    "impact": "The technician waits on site until somebody calls.", "proof": "seen",
    "evidence": ["shots/FLOW1-A-02.png"], "look": {"shots/FLOW1-A-02.png": [40, 60, 380, 90]}, "fix": "The number of waiting spends beside the menu word 'Spends'.", "check": "A new spend raises the number."
  }],
  "handoffs": [{"from": "manager", "to": "technician", "between": ["FLOW1-A", "FLOW1-B"], "what": "a refused spend", "sees": "'refused', no reason", "back": "does not know whether it was seen", "result": "gap", "proof": "seen", "findings": ["U1"]}],
  "stories": [{"id": "ST1", "came": "Refused on the second day, and gone from the manager's list. The technician found the answer, and not the reason."}],
  "coverage": [{"role": "manager", "areas": {"Calls": "played", "Spends": "played"}}, {"role": "technician", "areas": {"Calls": "played", "Spends": "seen"}}],
  "round": [{"screen": "Call, spends", "part": "Spends", "role": "technician", "tried": {"sight": "ok", "way": "ok", "empty": "ok", "wrong": "ok", "twice": "ok", "left": "ok", "again": "ok", "undo": "ok", "two": "ok", "both": "ok", "none": "ok", "list": "ok", "many": ["U2"], "keyboard": "ok", "small": "ok", "address": "ok"}}],
  "round_not": {"offline": "The place of trying loads its pages from the net itself"}, "second_not": "Why nobody went over the places a second time with a few acts alone; only where that is so",
  "left_out": [{"claims": ["sweep-1:W2"], "why": "Did not come back at the checker, 0 of 3"}, {"claims": ["FLOW1-A:word-1"], "why": "Decided so: README, 'Words'"}],
  "decisions": [{"question": "Does every answer ring at the technician, or a refusal alone?", "recommend": "A refusal alone", "why": "An approval is seen on coming back to the call", "otherwise": "Every new screen will decide by itself"}],
  "group": {"agree": [{"says": "Both looked for what waits for them on the first page, and it was not there", "who": ["FLOW1-A", "FLOW1-B"]}], "split": []},
  "panel_not": "An example with two people. A real check has its groups, P1-A, P1-B, P1-C",
  "keep": ["What worked well, so that a mend does not break it"],
  "boundaries": ["Invoices: the next version, says the README", "Screen reader: not checked"],
  "next": {"order": [{"title": "Show the reason beside 'refused'", "why": "He buys without approval, and the reason is already there", "effort": "S", "findings": ["U1"]}, {"title": "The number of waiting spends in the menu", "why": "It costs a phone call each time, and stops nobody", "effort": "S", "findings": ["U2"]}], "small": []},
  "real": [{"try": "Hand a technician the phone after a spend was refused, and ask: 'What do you do now?'", "watch": "Whether they look for the reason, call the office, or buy anyway", "findings": ["U1"]}],
  "lessons": ["The seed has no old records: make some before 'what waits the longest'"]
}
```

| Field | Values |
| --- | --- |
| `status` | `pass` the end was confirmed. `friction` confirmed, after a way around or a guess. `partial` a part of it. `blocked` the product stopped them. `untested` it did not run, or there is no way to confirm, and it says why |
| `kind` | `fault`, `handoff` between people, `missing` information, `duplicate`, `load` a needless step, `words` that are unclear (an answer that is not so is a `fault`), `permission`, `access` accessibility, `decision` of the product, `growth` will tangle, `hollow` looks as if it works and nothing stands behind it, `dead` works and nobody gets to it |
| `before`, `expected`, `kept`, `harm` | On P0 to P2: the role and the state of the record before; what had to happen; `stored`, `shown` (only on the screen) or `both`; who is harmed and how often it comes. `rule` says by which rule it was expected: asked on P0, P1 and on a P2 that is a `fault` or `hollow`; a P2 that names none is a suggestion |
| `not_so` | Where a checker answered `holds: "part"`: what of the claim does not hold, in words of a person. The sentence of the finding is written by what does |
| `apart` | Findings of one `cause` (file and line) or one `fix` are one: join them and keep every case in `cases`, or say in `apart` why this one stands alone. A case that the mend passes by stays a finding of its own |
| `given` | What came of each line of `T given` for sums, states, told and settings: `[{"line": "sum-1", "came": "holds", "where": "the order's page", "findings": []}]`; `came` is `holds`, `broken` (with its findings) or `not tried` (`where` says why). Of a long file a `full` answers those with a star; an `area` says of all that is not of it `"line": "rest"`, `not tried`, in one row |
| `against`, `undecided` | On a finding: `"against": "decided-1"`, the product differs from what was decided; `"undecided": true`, nobody decided it, and it stands with the questions. What only repeats a decision, or misses what is not built, goes to `left_out` with `"line"`, the name of that line |
| `area` | The part of the product, by its `title` in the map. Always in `full`. Between two parts: the one in which the mend goes |
| `priority` | See below |
| `state` | `new`. `open` was in a report before and still is. `fixed` was, and was seen to be mended. `back` was mended and returned. `known` stands in the project's documents: `known_ref` says where |
| `mended` | On a finding that is `open`: what of it already holds since the run before. The page then says "mended in part", and tells it apart from what nobody touched |
| `persona` | The first line that `T cast` printed for this seat, as it is: the reader has to know whose trouble it was |
| `did` | In a scenario and in a row of `round`: what was carried to its end there, by the names of `can` in the map (`orders.cancel`). `[]` when they got to nothing. The page says how much of what can be done was done by a person, how much only by the round, and what nobody did |
| `sent` | In a scenario: what its job asked for, by the same names, whether they got to it or not. Whoever was sent and did not arrive says something of the product, and the page says it apart from what nobody was asked to do |
| `brought` | In a scenario of a dealt person: `what` they had that was not so, in words that the reader understands, and what `came` of it. `caught` the screen noticed and said what to mend. `mended` they noticed by themselves. `stopped` it stopped them and nothing said why. `through` it went in, and nobody noticed: look in what is stored. `unused` it never came up. `stopped` and `through` lead to a finding, or `why` says why not |
| `group` | Where the people agree and where they part, each with the scenarios that say it, two at least. Said by what they part ("whoever is new", "whoever needs large letters"), in words of a person. Only what stands in their results. What only one said is no group |
| `pretended` | What was not real in the place that was used and that a reader would else take for tried: a sign-in without a code, messages that go to a folder, a payment that always succeeds, files that are kept nowhere. Five at most, at the head of the report. `[]` when everything was as people have it |
| `circle`, `papers`, `circles`, `not_done` | Only where the map has papers or the run a `circles.json`: which circle a scenario belongs to, how far each paper came, how each circle ended, and why the rest did not ([what is written](circles.md#what-is-written)) |
| `calendar` | [What the work has over time](testers.md#the-work-of-a-month): `[{"every": "month", "what": "Closing the hours", "who": ["manager"], "played": ["WORK1-END"]}]`, `every` one of `day`, `week`, `month`, `year`, and `not` with the reason in the place of `played` where nobody did it |
| `stories`, `story_not` | Each story over days that was played (lens 12), by its name, and what came of it in one sentence: whoever only reads this one knows how it ended. The record, its turn, its days and what stayed open are written there by `T report` out of the account. `story_not`: why nobody followed a record, "nothing here lives for more than a visit" |
| `panel_not`, `work_not`, `cast_not`, `reading_not` | Why no job was done by three people, why nobody did the work of a period, why the people were not dealt, or why nobody but its writer read the report. A reason of the place ("only one record can be made", "no agents here"), not of time |
| `repeated` | How often it came back, where no file says it: "2 of 2, another tester". What a checker tried (`of`, `again`) and what a sweeper tried twice the page counts by itself, and `T report` writes it here |
| `answered` | What the `ux-reader` held against the report and stays as it is all the same: `{"group.agree[0].says": "S5 says it too: results/S5.json, stop 2"}`. The name is the one that `T check` prints. For the few times that the reader is wrong, and never for "it is about right": then the sentence is written again. The page says how many stayed |
| `from` | In a finding: what the agents noted that it is made of, by the names that `T claims` prints (`S4:2` is the second stop in `RUN/results/S4.json`, `S4:missed-1` what they looked for and did not find) |
| `cases` | In a finding whose `from` names two notes and more, one for each: `{"of": ["sweep-1:W2", "check-1:C4"], "says": "In the list of closed calls, with a worker chosen: the number stays at 12, and 4 rows come"}`. `says` is the place, the act and what came, as exact as if it stood alone. Two notes go into one `of` only when two hands saw the same act at the same place; two that one hand wrote are always two cases. While you write them you see which one the mend passes by: that one is a finding of its own |
| `real` | What to try with one real person, one to five things. The people here are simulated: what the product did was seen, and what somebody understands, or gives up on, is a guess. So choose the findings that rest on that and not on what was stored, the ones the group parted over, and a dear mend that hangs on a guess. `try`: what to ask of whom, without a word that stands on the screen, because whoever hears the word finds the button. `watch`: what they do, and not what they say of it. A thing that can be checked without a person is not here |
| `next` | The one order over everything that is open: whoever mends goes by it, and nothing says it a second time. A step of `order` is one mend, with every finding that is gone when it alone was done, so join by the mend and not by the screen. `title` is what to do, `effort` as in a proposal, `why` what puts it here and not further down, in words of its own. First what loses data, money or trust; then what many meet every day and costs little; then what is dear, rare or waits for a decision. `small`: every P3 that goes along with no step. The report opens with the first ten steps and says that this is enough for now, so an order of more than ten has `until` too: what is true of the product once these ten are done, and what the rest still costs, in one or two sentences for whoever decides |
| `rule` | On a finding: what the project itself says and this goes against, and where it stands: a document, a decision, the words of the product ("README, 'Every refusal has its reason'"). A P2 or P3 that names none, and is no `fault` and not `hollow`, goes out as a suggestion: `T report` marks it, the page and the order show it apart, and it is asked before it is mended. `T check` says which they are |
| `twins`, `stays`, `risk` | On a finding, and only where something can be named: most have none. Before you write a mend, ask who else uses that field, rule or number; the map (`records`, `to`) and the code say it. `twins`: the other screens or files in which the same thing shows, because mending one and leaving the other is the usual wrong mend. `stays`: what has to stay as it is. `risk`: `{"touches": "the clerk who opens calls for walk-ins", "worse": "a phone is asked for, she has none to give and invents one", "so": "ask for it only when the call came by phone"}`, and in `against` the finding whose mend pulls the other way: then the `why` of the step that goes first names it. "May affect other parts" is no risk |
| `elsewhere` | On a finding that is `fixed` and had `twins` or a `risk`: what was seen in those places now. `T start` says which they are |
| `left_out` | Whatever of `T claims` became no finding, with the reason in words that a person reads: it did not come back, it was a slip, known or decided and where it is written, not built yet. "Small" is no reason, that is P3. The page says how many and why |
| `proof` | `seen` in a run. `code` read in code or a document. `judgement`. A hand-over has one too, unless it is `untested` |
| `result` | `ok` arrives and they are told. `gap` arrives in part. `silent` nobody knows. `untested`. Where it is `gap` or `silent`, `findings` says which finding tells of it, or `why` says why it is none |
| `between` | In a hand-over: the two scenarios of the flow that it stands between. Every two neighbours of a flow need such a row |
| `look` | In a finding: where on its picture the thing is, `{"shots/S2-04.png": [x, y, width, height]}` in pixels. The page shows that place from near with a ring around it, and the whole screen when it is pressed. Asked for wherever the first picture is wider than a phone. The checker gives it; look that the ring is on the right thing |
| `round` | What the agents `ux-sweeper` tried: a row for each screen, and for each act of their list `"ok"` or the findings that came of it. Their claims that did not hold turn into `"ok"`. With a map each row has `part`, by its title there, and a part that was gone over is at least `seen` in `coverage`. In `full` and `area` every screen has `sight`, and every act was tried on some screen, or `round_not` says why it could not be. `held` stays in their files: a `list` or an `again` that is `"ok"` and does not say there against what stands in `T claims` as `sweep-1:bare-3`, and goes to a fresh one like a place that was left |
| `not_tried` | What the sweepers left, or `T acts` still lists, and the fresh one did not get to either: `[{"left": ["sweep-1:left-2", "acts:3-9"], "what": "The menu with the keyboard alone", "why": ""}]`, in words of a person. Those of one kind go in one row. A whole part that nobody went over: `part:<its name in the map>` |
| `round_names` | When a sweeper called a deed by a name that the map does not have: `{"orders.edit": "orders.change"}`, or in words why it is none. Their file in `results/` stays as they wrote it. Really something that can be done and the map does not know: add it to `can` there |
| `coverage` | A row for each role, with the parts by their names in the map. With a map you write only what was done, and the rest appears as not covered. `played` somebody did a job there. `seen` a screen was looked at. `read` only in code. `not` |
| `place` | Written by `T report` where the place was a real one: what was held, the business of the check and how it ended, and the records of the check that were made, removed or left. You write in `boundaries` what the place did not let anybody try, in words of a person, and in `scenarios` that a job was stopped before its last press |
| `not_played` | In `full` with a map: every part in which nobody did a job, and why, in words that the person reads: `{"Spends": "needs an account at the bank"}`. "No time" is a reason too, and the next run begins there. `T check` names whatever you forgot |

## The weight

Two questions: what is lost, and does the person know?

| | |
| --- | --- |
| `P0` | Data, money or somebody's details are lost or shown to whoever may not see them, and nobody notices |
| `P1` | A main job stops, or somebody goes on by something that is not true |
| `P2` | It works, at a price: a detour, a guess, a phone call |
| `P3` | Polish |

A finding is weighed by what happened to the person, and not by how easy it is to mend. In doubt between two: the lower one, and say what would raise it. P0 and P1 are tried again, by a checker who names in `of` the notes that were tried; tried by somebody else, `repeated` says how many times of how many and in whose hands. Name a hand only when its file in `results/` says so. How many people met a thing is written nowhere, not in a finding and not in a conclusion: the page counts them out of `from`. `judgement` is P2 at most.

## The rules

- An id is `U` and a number, given by the tool, and stays with that finding for ever.
- One finding, one thing to mend. Two faults that one mend closes are one, with a case for each; two faults on one screen that need two mends are two. `happened` is one event in two or three sentences: whoever needs "also" in it has two findings.
- A scenario that did not pass leads to a finding, or says why not.
- Something seen with no picture writes in `no_picture` the exact words and why there is none.
- Before a picture goes in: no password, code, token or detail of a real person.
- `fix` is the smallest change, in this order: take something away, let the system do it, say it better, move it, and only then add.
- `check` is how somebody who was not there sees that it was mended.
- A **conclusion** says something that no single finding says. How often and how far it reaches stand in one of its findings, or it says "we did not count"; how many people met it the page writes under it. A **proposal** goes further than a mend, or it is a step of `next`: it is where "this whole step is not needed" belongs. Its value is for the people of the product, its effort is a guess and says so.
- What worked is written as exactly as what did not. `keep` holds only what somebody saw hold in this run, in the very case that it speaks of: "a double press makes one order" was pressed twice, on a slow net too.

## Reading a report later

A person sends you to a report: `T status`, then `audit.json` of the run they mean (`T home` says where; the page itself is for people). Then:
1. **Is it still true?** What changed since its `build`: by git, and by looking at the screen of each heavy finding when it can be opened. A report is a picture of one day.
2. **Look for causes, not for rows.** Which findings does one change close? Is it already planned, and is the plan right in the light of this?
3. **Go by `next.order`,** and leave it only for what changed since, or a cause that you found (a report from before has none: first what loses data or misleads, then what is cheap and felt every day, then what needs a decision). For each step: what changes for the person, where in the code, how it is tested, what it may break (`risk`, `twins` and `stays` say what is known), and which findings it closes. What you would not do, and why.
4. Ask the decisions, and once over all the findings that carry `suggestion`, each with your recommendation. Write the answers with `T settle`.
5. **Change nothing until they say yes.** Then the project's own way of work applies (its tests, its branches, its reviews), and after it `retest`.
