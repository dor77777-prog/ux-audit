# ux-audit: simulated people try your product

[עברית](README.he.md)

You ask for a check. Claude works out what kind of project this is, starts it, makes a test user for every role, and plays them on the screen the way people are: a worker in a hurry, a buyer on a phone, a manager back from a holiday. Beside them one tester goes over every screen with the same list: sent empty, pressed twice, the connection falls, two people at once. **The jobs that matter most are given to a group:** three people who are not alike do the same thing, so that you see what stops everybody and what stops only whoever is new, in a hurry, or needs large letters. Each has a way of working, things they make sure of before they go on, and a small mistake of their own, as in life: a name misheard on the telephone, last year's price, two digits that changed places. The report says whether the screen noticed. When it is over each says how hard it was and whether they would use it again.

You get a report: where they got stuck, what it costs you, the smallest change, a picture for every finding, conclusions, and proposals in order. It also says what nobody managed to get to, which places are dead (what works and no button leads to, and what looks as if it works and has nothing behind it), and up to five things worth trying with a real person.

**It never touches your code.** It ends with a report. Later you can send Claude to read it and propose the mends, and you decide.

For systems with several roles (a clinic, a caterer, an office), online shops and Shopify, sites, phone apps, extensions and command lines. An address alone is enough, without the code: then it looks as a visitor and stops before paying and before sending.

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
| `/ux-audit full` | Everything: all roles, a whole working day, and what passes between people |
| `/ux-audit area orders` | One part, or one role, in depth |
| `/ux-audit quick` | What changed since last time |
| `/ux-audit retest` | What was mended: was it, and did something beside it break |
| `/ux-audit due` | What is worth checking now, and why |
| `/ux-audit read` | Reads a report, draws conclusions and proposes mends |
| `/ux-audit status` | What is still open |

Your own words work too: "check the shop like a buyer who came from Instagram". With hundreds of skills installed Claude sees only their names, so begin with `/ux-audit` there: that always works.

## When

**Small** (`quick`) after a screen or a flow changed. **A part** (`area`) when a module is finished. **Again** (`retest`) after mends. **Everything** (`full`) after several large parts were joined, before a release and before a new customer. Not sure: `due` counts what changed and says.

## How long

`quick` and `retest` take about half an hour each; the first time in a project it also gets to know it. `full` plays some fifteen people on strong models. In the runs that were measured it took about an hour to an hour and a half, and longer on a very large system; it uses a good part of a Claude plan's allowance. It is never started unless you ask. On a very large system it first says how many people will play and how long it takes, and asks: everything now, or the important parts first.

## What it remembers

Each project has a folder in `ux-audits` in your home folder, outside the code: how it is started, who its people are, every finding and what you decided about it, and all the reports. The second audit begins from what the first one learned, and is compared with it. **Every run is another one:** other people, whose names and ways do not come again, and first of all what nobody has tried yet. What you refused does not come back. The report is one file with its pictures inside. When an audit is over it tidies up after itself: the thousands of pictures and the copies it worked on go, and the report and what it stands on stay.

## What it does not do

It does not change code, pay, order, send, delete or release. On a real site it only looks. Nothing about your project goes to any service but Claude itself. Simulated people find much of what stops people, and are no replacement for a talk with a real customer; the report says what was not checked.

## For whoever changes the package

`npm test` (a few minutes; it opens browsers of its own). The instructions are measured on small projects with planted faults that are not part of this package: a change in them goes in only if the measure did not fall.
