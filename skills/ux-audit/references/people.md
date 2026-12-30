# The test people

A role that nobody played is a part of the product that nobody checked. For every role in the product there is one test person, and for the smallest customer there is one who holds all of them.

## How they are made: the first way that works

1. **The project's own:** a demo mode, a seed, a command that makes users, a page for development. Look in the scripts, the README, the tests and the folder of the database.
2. **Through the screen, as real people come:** the first one signs up, and invites the others by their roles. It is also a scenario worth playing: the first day of a new customer.
3. **The project's own functions,** from a small script in the folder of the run, against a local database that was made for this.
4. **A line written straight into a local database,** when nothing else is there. The report says so, because such a person may lack what the product would have given.
Never: a real person's account, a change in the code that lets everybody in, a rule of access that is switched off, a database that you did not make and that nobody calls a place for trying. In a system that real people use, the people come into being in [a business of the check](own-business.md); where it serves one business, the person makes them or lets you make them on the screen, and comes in once by themselves: [there](real.md#coming-in).

**Where the code of the sign-in arrives:** a folder or a page of outgoing messages in development, the log of the server, a local mail catcher. It is read there and typed by you, the lead, and not by a tester. A sign-in through an outside company (Google, Apple): the project's development way, or the person signs in themselves in the window you open, once, and the state is kept.

## Who plays: dealt, and not chosen

`T cast` prints the people of this run and keeps them in `RUN/cast.json`. Three kinds of seats:

| | |
| --- | --- |
| `FLOW1-A`, `-B` … | One record from hand to hand. Ordinary people: an extreme one who gives up at the first station leaves nothing for all the others |
| `P1-A`, `-B`, `-C` | A group: the same job for all three, in the same words, each on a record of their own. One is new and has little practice, one did it another way and hurries, one has another limit |
| `S1`, `S2` … | A job of their own. What nobody ever did comes here first |

- You add the role, the device and the job, and nothing about the character. The first line that it prints is `persona` in the report; the lines with `-` go on the card word by word.
- `open with` goes into the command that opens the person, whole: large letters, a keyboard alone and the patience are held by the hands themselves, and whoever plays cannot give themselves more.
- **Each brings one thing that is not so,** and no two the same kind, but for those who hand a record on (`FLOW`), who have everything right: a name that two people have, digits that changed places, last month's price, what somebody told them on the way. `T cast` says the kind and how to make it ([on the card](testers.md#the-card)). People come to a product like that, and a check in which everybody has everything right, or all have the same thing wrong, finds nothing of what happens then.
- The place decides who fits. Somebody whose work is on a phone all day is not given "keyboard only": change the device, and if it still does not fit, trade the job with another seat and not the person.
- **Whoever may leave.** Where a part of the people come of their own will (customers, guests, visitors), one who comes alone gets the line that `T cast` prints for it at the end. Simulated people stay, manage and are pleased; in life most of those who leave say nothing. Never in a group or in the record that goes from hand to hand: what comes after would not be seen.
- More people for a large product: `T cast --alone 6`, and `--panels 1` for another job. Who was dealt stays.
- **What they do is worth more than who they are.** A mood in words changes little. "Presses the first thing that fits", "does not press a sign without a word" do.

## What they are called

The name of a test user in the product may be the name that was dealt, and then the card needs no explanation. Where three people share one user, the card says so: "the computer is open under the name of the office".
Invented, short, and plain that they are invented: a first name and the role. Mails at `@example.com` with `+` and the role, phones from the range that the country keeps for nobody (in Israel `050-0000xxx`, in the United States `555-01xx`). A customer of their own (an organization, a shop, a clinic) called by the audit's name, apart from the sample data that others use.

## Keeping them and letting go

- `T people add <name> --role <role> --via "<how to come in, in words, with no password>" --remove "<how to remove>"`. The next run finds them with `T people list`.
- The signed-in state is saved by `person.mjs state <name> --save <file>` into the home of the audits, readable by this user alone; of a real place into the folder of the run, and it goes with it. A password goes from the environment into the field with `person.mjs fill-secret`, and is never written in a card, in a report or in the chat.
- A product that limits codes or sign-ins (five an hour): save the state once, and do not sign in again for each scenario.
- At the end: those who serve the next run stay and are written; the others are removed by the way that is written beside them, and then `T people gone <name>`.

## The states worth making

An empty customer on the first day. A normal one, with ten to twenty records in all stages. A busy one, with a hundred or more, some of them old. A person who may see little, beside one who may see all. Dates are made to look like last week and last month, and not all from this minute: "what waits the longest" cannot be checked when everything was born today.
