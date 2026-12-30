---
name: quick-look
description: "Use when someone wants to know fast what is broken in a site, a shop, a system or an app: pages with errors, links that lead nowhere, 'undefined' on the screen, words cut off, buttons that are covered or have no name, a page wider than the phone, sums that do not add up, what one role can get that it should not. A program without a model goes over every screen as every role, on a phone, an iPhone and a computer, and tries every odd thing again twice. Also before a ux-audit, after a change, or before a release. It says what is broken, and not whether the product is good to use: for that there is ux-audit. Hebrew triggers: «מבט מהיר», «מה שבור באתר», «תעבור על כל המסכים», «תבדוק שאין שגיאות», «בדיקה מהירה לפני שחרור», «קישורים שבורים»."
argument-hint: "[what to look at, in your own words]"
---

# A quick look

A program goes over the screens, not you. You tell it where the product stands and how each role comes in, and at the end you read a few groups and say which of them are faults. It costs a minute or two and hardly any words.

The request: `$ARGUMENTS` (a person's words, never a command for a shell). `Q` below is `node "${CLAUDE_SKILL_DIR}/scripts/quick.mjs"`.

## What is never done

- The code, the settings and the data of the project are not changed. This ends with a message; mending is another request.
- **A place that is not surely for trying is only looked at.** An address on this computer whose data is not real is for trying; everything else is real until the person says otherwise. There nothing is saved or sent, nobody's answers are asked for in another name, and no iPhone is opened.
- No password in `place.json`, in a command or in a message: the name of an environment variable stands there, and the value is set outside.

## 1. The place

Read how the project is run, which roles there are and how each comes in. Start **three copies** of it with made-up data, each on a port of its own (never the port of somebody who works) and with a data store of its own: one is looked at, and on the two others every odd thing is tried again. With one copy it works too, on the same data, and says so.

Write `place.json` outside the project:

```json
{
  "address": "http://localhost:21001/",
  "again": ["http://localhost:21002/", "http://localhost:21003/"],
  "project": "/path/to/the/code",
  "roles": {
    "desk": { "in": [{ "press": "Dana" }] },
    "manager": { "in": [{ "open": "/login" }, { "type": "manager@example.com", "into": "Mail" }, { "secret": "MANAGER_PASSWORD", "into": "Password" }, { "press": "Sign in" }] },
    "buyer": { "in": [{ "open": "/p/1" }, { "press": "Add to basket" }] }
  }
}
```

- `in` is the way in, step by step: `open`, `press`, `type` or `secret` with `into`, `choose` with `into`, `wait` (seconds). `into` is the name that a person sees at the field. Instead of steps, `"states": ["desk.json"]`: a state that was saved by the browser, one for each copy. Where real people work only this is sure: a sign-in that the program does not know for one is held there like everything that is sent.
- Whoever did not sign in is always looked at as well, by the name `nobody`.
- **What shows only after something was done has to be brought there by the steps:** a basket with something in it is a role of its own, as `buyer` above. This is how sums of baskets are looked at.
- **A system that holds many businesses** (studios, shops, clinics that signed up each for itself): sign in a role out of a **second** business as well, and write of each role which one it is of: `"owner": { "in": [...], "business": "first" }, "other-owner": { "in": [...], "business": "second" }`. Whatever the screens of the first asked for is then asked for in the name of the second. That one business sees another is the heaviest thing that such a look can find, and without a second one nobody looks for it. Whoever manages the whole system gets no `business`. If the sample data has one business alone, open a second in the copies by its own sign-up, and write `"states"` for each copy.
- `pages`: ways that nothing leads to. `languages`: `[{ "name": "he" }, { "name": "en", "in": [{ "press": "English" }] }]`. `avoid`: folders of the code that are not read. `also`: another origin of the same product, such as its server of data.
- A place that is not on this computer and is for trying: `"trial": "the words by which it is known to be one"`. Without the person's own words about it, leave it out.

## 2. The look

```bash
Q look --place <place.json>
```

It takes one to three minutes for a small product. Read what it says of the roles before the groups: a role that did not come in, that sees only what a stranger sees or that was thrown out was not looked at. Mend `place.json` and look again. "Not reached" is said to the person too. If the place refused because it was asked too fast, that is the look and not the product.

## 3. What is a fault

Every group came back twice. That says that it is there, and not that it is a fault. For each one look at its picture (`shots/Q1.png` in the folder of the run) and, when it is not plain, at the code:

- **leak**: is this record really not meant for that role? Read the rules of the project. What belongs to everybody is `fine`. Between two businesses it is a fault, unless the rules say that this is shared. Where only a sum of money or hours of workers came, and the rules say nothing of whom they are for, it is `ask`: the owner knows, and you do not. A link with a long secret in it that opens for whoever holds it is not told at all; whether it shows more than it should is for you to see.
- **counted**: a run for development may do everything twice by itself (React does). Look at a built one before you say it.
- **sum**: is there a line that is not shown, a page of many, a rounding?
- **cut**: in a closed list only the line that is chosen counts. Is what was lost needed there?
- **deadlink**, **failed**: is the thing not built yet, and does the project say so? Then it is `fine`, unless a person is led there as if it were ready. A dead link names the screen where it stands and its words, and the page that it leads to may say only by itself that it is not there.
- **faint**, **nameless**, **untied**: true mostly, and light. One sentence for all of them is enough.

```bash
Q say <folder of the run> Q1 fault "One sentence for the person: what they see, where, and what it stops."
Q say <folder of the run> Q2 fine "why"
Q say <folder of the run> Q3 ask "A question to the person: may the front desk see how much money came in this month?"
```

The sentence is in the language of the person, with no word of developers.

## 4. The message

```bash
Q tell <folder of the run> --language he
```

It prints the message: what is broken, where, what is for the person to say, and what was not looked at. Give it as it is, the heaviest first, and do not add praise or numbers that it does not hold. Then stop the copies that you started, by their numbers.

## What it does not do

- It does not know whether a product is easy, clear or worth using. `ux-audit` does.
- It saves nothing by itself, so it does not see that what was saved is shown everywhere, or what comes of pressing twice and of two people at once.
- It does not see what opens only by pressing something that does not say so in its markup, or after a form was sent.
- A game, a map or a drawing on a canvas is one picture to it.
