# ux-audit: simulated people try your product

[עברית](README.he.md)

You ask for a check. Claude works out what kind of project this is, starts it, makes a test user for every role, and plays them on the screen the way people are: a worker in a hurry, a buyer on a phone, a manager back from a holiday. Beside them others go over every screen with the same list: sent empty, pressed twice, the connection falls, two people at once. Then three more go over all of it again, and are not told what was found. **The jobs that matter most are given to a group:** three people who are not alike do the same thing, so that you see what stops everybody and what stops only whoever is new, in a hurry, or needs large letters. Each has a way of working, things they make sure of before they go on, and a small mistake of their own, as in life: a name misheard on the telephone, last year's price, two digits that changed places. The report says whether the screen noticed. When it is over each says how hard it was and whether they would use it again.

You get a report: where they got stuck, what it costs you, the smallest change, a picture of whatever a screen can show, conclusions, and what to do first, in order. It opens with ten steps at the most and says why the rest can wait. It also says what nobody managed to get to, which places are dead (what works and no button leads to, and what looks as if it works and has nothing behind it), and up to five things worth trying with a real person.

**Before the report reaches you, somebody who did not write it reads it,** sentence by sentence, against what the people really wrote down. What said more than was seen is mended, and what was forgotten on the way comes back in. The report says how many things did not fit, and what was done with them.

**Where work passes through papers,** one case is carried from its first request to its last act: the simulated people fill every form to its end, sign with a finger, attach sample documents, good ones and bad ones (blurred, crooked, the wrong page), and every file that the product makes is opened and held against what was typed. Nothing really goes out to anybody: the check goes on as if an answer had come, approved, approved for less, refused, or "one paper is missing". The report says which circles were carried to their end, and which were not and why. A product without papers never hears of it.

**What gets lost over days.** Somebody follows one case for weeks of its life and keeps account: a deposit that has to go back after a cancellation, a customer whom nobody told, a job that was done and still waits on somebody's list. On a copy on your computer the date itself is moved, so that a reminder or the bill at the end of the month really comes. Beside that a program learns what each role can do with a case and walks dozens of routes with it, in many orders: approved after it was paid, cancelled and opened again. After each step it looks at what every role sees, and tells where two places disagree.

**It never touches your code.** It ends with a report. Later you can send Claude to read it and propose the mends, and you decide.

For systems with several roles (a clinic, a caterer, an office), online shops and Shopify, sites, phone apps, extensions and command lines. An address alone is enough, without the code.

## Install

You need Claude Code, [Node 20 or newer](https://nodejs.org) and [Git](https://git-scm.com), on macOS, Windows or Linux. (The package's own tests pass on all three. Whole audits of a product were made on macOS only so far.) One line in the terminal:

```
npx --yes github:dor77777-prog/ux-audit
```

It installs for every project on this computer and turns on automatic updates: a new version reaches you by itself, a few minutes after you begin to work. Or tell Claude: "install ux-audit from github.com/dor77777-prog/ux-audit".

Then open a new Claude Code session inside your project and write `/ux-audit doctor`. It says whether something is missing on this computer. Usually it is the testers' browser, one line, once: `npm install -g @playwright/cli`.

- **No automatic updates:** add `--no-updates`. A new version then comes when you run the same line again.
- **You got a ZIP:** open it and run `node install.mjs` inside the folder. It connects to the same place and updates. With no network: `node install.mjs --copy`, a copy that does not update.
- **By Claude Code's own command:** `claude plugin install ux-audit --marketplace dor77777-prog/ux-audit`, and then turn on auto-update in `/plugin`, Marketplaces, ux-audit.
- **Take it away:** `npx --yes github:dor77777-prog/ux-audit --remove`. The audits you made stay.

## What to write

| You write | What happens |
| --- | --- |
| `/ux-audit full` | Everything: all roles, the work of a day, a month and a year (simulated, nobody waits), and what passes between people |
| `/ux-audit area orders` | One part, or one role, in depth |
| `/ux-audit quick` | What changed since last time, and what the change may have broken elsewhere |
| `/ux-audit retest` | What was mended: was it, and did something beside it break |
| `/ux-audit due` | What is worth checking now, and why |
| `/ux-audit read` | Reads a report, draws conclusions and proposes mends |
| `/ux-audit status` | What is still open |

Your own words work too: "check the shop like a buyer who came from Instagram". With hundreds of skills installed Claude sees only their names, so begin with `/ux-audit` there: that always works.

### Three more, for other moments

- **A quick look:** `/ux-audit:quick-look`. A program, without a model, goes over every screen as every role, on a computer, a phone and an iPhone, and says what is broken: errors, links that lead nowhere, words that are cut, buttons that something covers, sums that do not add up, what one role can get that it should not. It tries every odd thing again twice before it tells it. A small product takes a few minutes and hardly any of your allowance. It presses nothing that saves, so it does not say whether the work can be done: for that there is the check with people.
- **The guard:** `/ux-audit:guard`, before a change and after it. A program, without a model, walks again what the people of a check did, on a copy of your product, and says what broke, what is mended, and what a screen says differently. A button that is gone is told, and never passed over. For a system that is updated often there is also a short fixed round: a few steps that you decide on once, played after each update in a business for trying, also in the real system, with one line at the end that says passed or not. When the system is updated while it plays, it plays again on the new version and says so.
- **Real people:** `/ux-audit:real-people`, after a check. It makes one page with a few jobs, for three people who do this work, a quarter of an hour each. What comes back from them is written beside the findings: what they met too, and what only they met. An extra, and never a condition.

**`UX-AUDIT.md`, if you want one:** a page in your project that says how it is started for trying, who its people are, and what must never be touched. The check reads it first. It never writes it into your project by itself. Six headings in it make a check of a large system much sharper, a line or two under each: "Decided, and not proposed again", "Not built yet", "Sums that must agree", "States, and who may move them", "Who is told what, and who is not", "Settings that change how it works". What stands there is tried on purpose, and what you decided does not come back as a finding.

## On the live system

It can check what people already work with: a shop that sells, a system with customers. Nothing begins there before you answered one question. What is forbidden is more than an instruction: the testers' browser itself does not let it go out, and what it is not sure of it holds too.

- **In a shop** it is a visitor: searches, compares, fills a basket and comes to the first page of the checkout. No order, no account, no mail and no phone.
- **In a system that holds many businesses** (clinics, shops, studios) it opens one of its own: it signs up as a new customer does, brings in simulated staff, plays the whole work there from beginning to end, and closes it. No real business is entered. Messages go out to you alone, and only after your yes; what the system sends by itself when something is saved goes to phones and mails that are made up. A real charge is always held. Where businesses order from each other (a market, tenders) it only looks in the living system, and plays the work on a copy. One cannot sign up alone? It says what is missing, and it can be given a business that was prepared, with people who belong to no other business there. At the end you can leave the business open instead, and after each update of the system the guard plays its short round inside it.
- **In a system of one business** it asks you first: only look, or also make test records of its own. Each carries a mark in its name ("test 7"), each is written down as it is made, nobody else's record is touched, and all of them are removed at the end. It tries one first: what cannot be removed it does not make there, unless you said that it may stay.
- **The password does not pass through it:** a window opens, and you sign in there yourself, as a test user.

## On which models

You choose: `/ux-audit full, the people on sonnet and the checkers on opus`, or in your own words. Four choices are ready: `strong` (the strong model for everybody who checks, which is how the quality was measured), `mixed` (people on several models, in one group too), `light` (cheaper), or one model for all. The choice is kept for the project, and the report says who ran on what. These are Claude's own models. Everybody in a check thinks at the effort at which it was measured (`medium`), also where your own conversation works at a higher one, so your setting makes a check neither slower nor dearer.

## When

**Small** (`quick`) after a screen or a flow changed. **A part** (`area`) when a module is finished. **Again** (`retest`) after mends. **Everything** (`full`) after several large parts were joined, before a release and before a new customer. Not sure: `due` counts what changed and says.

## How long

`retest` takes about half an hour and `quick` half an hour to an hour; the first time in a project it also gets to know it. `full` plays some fifteen people on strong models. In the runs that were measured with this version it took about two hours and a quarter, and one part (`area`) about two hours; on a very large system it takes longer. It uses a good part of a Claude plan's allowance. It is never started unless you ask. On a very large system it first says how many people will play and how long it takes, and asks: everything now, or the important parts first.

## What it remembers

Each project has a folder in `ux-audits` in your home folder, outside the code: how it is started, who its people are, every finding and what you decided about it, and all the reports. The second audit begins from what the first one learned, and is compared with it. It also knows how well each part of the system is known: who worked there, what was tried, and what changed since; and it goes first to where it knows little. **Every run is another one:** other people, whose names and ways do not come again, and first of all what nobody has tried yet. What you refused does not come back. The report is one file with its pictures inside. When an audit is over it tidies up after itself: the thousands of pictures and the copies it worked on go, and the report and what it stands on stay.

## What it does not do

It does not change code, pay, order, send, delete (but for the test records it made itself) or release. Nothing about your project goes to any service but Claude itself. Simulated people find much of what stops people, and are no replacement for a talk with a real customer; the report says what was not checked.

## For whoever changes the package

`npm test` (a few minutes; it opens browsers of its own). The instructions are measured on small projects with planted faults that are not part of this package: a change in them goes in only if the measure did not fall.
