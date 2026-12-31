# The lenses: what no single scenario shows

Each stands on something that was seen or read, with its place. What is a matter of judgement is written `proof: "judgement"` and is never P0 or P1.

Two agents `ux-examiner` share the first nine, one takes 1 to 4 and one takes 5 to 9, a third takes the tenth alone, and a fourth the eleventh alone. They work with the run's folder, the map, the documents of the project and the test place. They may read code and documents. They look at the results of the testers last, so that they do not only repeat them.

## 1. What passes between people
A row in `handoffs` for every hand-over on the main route:
- what the sender does, what the receiver sees and on which screen;
- are they told, or do they have to look for themselves. **"There is a list" is not "they were told".**
- do the sender's words arrive: the reason, the note, the urgency;
- does the sender learn that it was received, refused or answered;
- what if the receiver is not here today, and what if both are the same person.

## 2. Who sees what
Roles against screens: what the menu shows, what opens by its address with that role's own test person, and what the documents say is allowed. All three should agree. Look at numbers, names and sums, not only at buttons.

## 3. The same thing twice
Begin from the map: two parts with the same purpose, two that write the same record. One fact typed twice, or kept in two places that may disagree. Two ways to one end. One name for two things, two names for one thing: take the names of the states from one screen and look for them in all the others. In a project that is still being built, look in the plans too: two plans that will each build it are cheaper to mend today.

## 4. What is needless
For each field, approval and window: what would happen without it, and does the system know the answer already. Count presses and screens on the main route, for each role, and set them beside the last run.

## 5. What is missing when they decide
Wherever a person decides (approve, refuse, choose, answer a customer, buy): what do they need to know, and does it stand on the same screen. In every list: do the old, the urgent and the one that nobody holds stand on top, or sink.

## 6. What will tangle as it grows
A list with no end or no filter; a page that every new part adds a card to; settings that hang on each other; a rule that suits a large team and is a burden on one person; a state that several parts not yet built will each solve in its own way.

## 7. Decisions of the product
A wrong decision is a finding only with three things: who pays for it and when, what would prove you wrong, and the smallest change. A decision that rests on a law, a customer or the owner's word is written with its source. What should be settled before building goes on goes to `decisions`, five at most.

## 8. What only looks as if it works
A control with nothing behind it, a number that is written into the page, "saved" with no store, a filter that filters nothing, a setting that nobody reads ([how it is caught](large.md#what-only-looks-as-if-it-works)). In the code it is a suspicion; it counts when it was seen on the screen.
**And the other way round: what works, and nobody gets to it.** Go from the code to the screen: a page that no menu, link or message leads to, a deed of the server that no button calls, a detail that is asked for, kept and shown to no one, a role with a page and no way to it. Search for every piece of its name before you say "nowhere", since links are put together out of pieces; then look in the test place, as the role that needs it. `dead` is the kind. What a document calls planned is a boundary, and what was replaced and left lying is one line for all of it.

## 9. The promise
What the product says of itself (the home page, the README, the help, an advertisement) against what a person finds. In a shop: price, delivery, returns, stock. In a system: "in one press", "in real time", "automatic".

## 10. What they came for, written before the screen is opened
Whoever has seen a screen finds it natural, and says "fine" of what is not on it. So this one belongs to an examiner of its own, who has seen nothing.
1. **Write first.** From the map, the documents and the trade itself (how is this work done on paper, by telephone, in what they had before): for each role, in each part where it works, three to five lines in that person's own words, **sixty in all and no more**: begin with what is done there every day and what is dear when it goes wrong, and leave a part to one line, or out, before you write what nobody there would miss. What they come to do. What they must know for it, and what they lay beside it. What the next person or the customer will ask them. What they do when it went wrong. And the days that are not ordinary: nothing there yet, half of it came, it came twice, it is corrected after it was closed, whoever holds it is not here, the smallest and the largest. No screen, no code of a screen and no result of anybody else before the list stands in `RUN/results/needs-<n>.json`; after that no line is changed or dropped.
2. **Then open each part as that role,** on a record in the middle of its life, the whole picture and not its top, and answer every line: `there`; `elsewhere`, and how far; `missing`; `differs`, when two places say two things or the word means something else to this person. A day that is not ordinary is made, when a few presses make it. For what is not `there` say in `without` what happens to this person today: `stops` the work, goes on `wrong`, or moves to the `phone` and a piece of paper. Nothing of these: leave it empty, and the line stays in your file and asks nothing.
3. What has a word in `without` is what the lead sorts, so weigh it like somebody who pays for it. Say who does. What a document says is not built yet is no finding, but the line stays, with who waits for it.

## 11. The rules, one by one
Whoever plays sees what a screen does, and not what it should have done. This one belongs to an examiner of its own too.
1. **Collect the rules first,** before a screen is opened: from the documents, the decisions, the settings, the words of the product itself, what the server refuses, and the trade where none of these speaks (then a breach is a question, and no fault). One line each, with its source: who may; from when and until when; how much, and rounded how; what has to be there before; what closes what, and what may never be changed after that; who is told. Forty at the most, those on money, a promise and a person's details first.
2. **Then for each, every place where it should hold.** A rule that stands on one screen is often forgotten on the second: the other form that saves the same record, the list and its number, the button that stayed, the export, the message, the phone, another role, a page that was open before, a record that is older than the rule. Try it there at its edge: the last day and the day after, exactly the most and one more, the second time, after it was closed, after the permission was taken away.
3. In your file, beside `findings`: `"rules": [ { "rule": "", "source": "", "places": [ { "where": "", "tried": "", "came": "holds|broken|not tried" } ] } ]`. What is `broken` was seen on the screen and is a finding, with its picture. What you did not reach is written as `not tried`, and not left out.
