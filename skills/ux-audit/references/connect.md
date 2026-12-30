# How to work with each kind of product

`T look` says what the project seems to be. Confirm it in two minutes, by the files it names, and write the answer into `project.md`: kind, how it is started, the address, the people, how each comes in, what may reach the real world, what is closed to you.

**First, always: where am I allowed to write?** In this order: a copy that runs on this computer with a database of its own; a trial site that the documents call so; a demo mode of the product. The real system comes last, or first when the person asks for it: then [the page of real places](real.md), whole, before anybody comes in. When you are not sure which one it is, it is real.

| Kind | How it runs | Who plays | Where you stop |
| --- | --- | --- | --- |
| **App with roles** (management, clinics, catering, schools) | The project's own start command, with the local database it asks for. Its seeds or demo mode if there are any | One person for each role, and one record from the first call to the money | A sender of messages, mail or invoices that is not a stand-in: do not reach that button |
| **Online shop, own code** | Local, with the payment company's test mode. The key says so (`pk_test_…`, "sandbox"): a live key means look only | A buyer from an advertisement on a phone, with [what it promised](testers.md#the-card); one who compares; one who comes back; whoever packs the orders | The payment page, unless the test mode is certain. Then only the test card that the company's documents give |
| **Shopify** | See below | The same buyers | "Pay now", always |
| **WordPress, WooCommerce** | A local copy (`wp-env`, Local, docker) when the project has one. Otherwise the public site | A visitor, a buyer, whoever edits the content | The public site: no form is sent, no order, no account |
| **Site of content, landing page** | The build or the public address | A stranger with ten seconds: what is offered, for whom, what does it cost, how do I get in touch | Forms on a public site: fill, look at the messages, do not send |
| **Phone app** (Expo, React Native, Flutter, native) | First the web build, if there is one: made once and served as files (`expo export --platform web`, `flutter build web`), which looks for no phone and no simulator. Then an Android emulator that is ready on this computer (`adb devices`, `adb shell input tap`, `adb exec-out screencap -p`). An iPhone simulator only by [the rule below](#no-windows-on-the-persons-screen); touching it needs a tool that is already installed (Maestro, idb) | The app's people, one of them on a small phone | The report says which of these it was. A web build says nothing about gestures, permissions or the keyboard of a phone |
| **Desktop app** (Electron, Tauri) | The address of its development server in a browser, or Playwright's own support for Electron | Its people | What only the shell gives (files, menus, updates) is "not checked", unless it was run |
| **Browser extension** | A browser of its own with the unpacked folder | Somebody on three ordinary sites | No signed-in account of the person |
| **Command line** | A temporary folder as home and as place of work | Somebody who read the first screen of the README. The "screen" is what the terminal shows | Commands that delete, publish or go out |
| **API, library** | A new empty project beside it | A developer from the README to the first working call, then a wrong key, a wrong value, a limit | Real keys |
| **A chat or phone bot** | The project's own simulator or stand-in | A customer who writes as people write | Real numbers |

None of these: find where a person touches it, play there, and say what you could not reach.

## Shopify

Three situations, and the first question is which:
1. **Only an address of a shop.** You are a visitor. Home, search, a collection, a product (sizes, stock, delivery, returns), the basket, a wrong coupon, the first page of the checkout, and there you stop. **On that page the field of mail or phone stays empty:** what is typed there is kept in the shop as somebody who left in the middle, and a message may go out to it. An invented street and city may be filled, to see what the delivery costs. No order, no account, no list of subscribers, no message in the chat. Open the person with `--also https://cdn.shopify.com`: the shop's pictures and parts come from there. What counts visitors, and the fields of the card, come from other addresses and stay closed: that is right, and no finding. A page that asks to prove you are human: stop, say so, and do not go around it. Go slowly: one visitor, not a crowd, and none of their statistics filled with you.
   A shop that is not open yet asks for a password first: ask the person for it, and it goes in by `fill-secret`.
2. **The code of a theme.** Reading it is free. `shopify theme dev` puts a temporary theme into the shop it is connected to, so it needs the person's yes and their own sign-in, and a development shop is better than the real one.
3. **The code of an app.** A development shop only.
The questions of a shop: is the whole price, with delivery, known before the checkout; does "out of stock" say so before the basket; is it clear when it arrives and how it is returned; what is left of the basket on the way back; does the phone's keyboard fit the field; are the words of the coupon's refusal useful.

## No windows on the person's screen

A check opens no window that asks for a password or wants to install something: the person sees it with no idea where it came from. Every `xcrun` and `simctl`, and `expo start` which calls them, opens the installer of Xcode where Xcode was never opened. So before any of them: `xcodebuild -checkFirstLaunchStatus`, which opens nothing. Any answer but 0: there is no iPhone simulator here, and the report says "not checked on an iPhone". Whatever would have to be installed is asked for in words, with what it is and how large, and not begun.

## Starting it

- Use the project's own command. **Ports for your copies come from `T ports 3`, never from your head:** another audit, or the person's own work, may be listening on the one you think of, and what you send goes to them. The port is given by the way the project gives, and not by a change in its files. After the start ask once, and see in the log of your own server that it was asked; only then does anybody send anything there. A project whose forms are taken from one address alone (`localhost` and not `127.0.0.1`, or one port): write that address on every card, or give each copy its own by the environment.
- What it needs and is not there (a database, a key): what the project's documents say for development. Not a real key from another place. If it cannot be started in a quarter of an hour, say what stops it, and go on with what can be looked at.
- What you had to write (a script that fills a hundred records) stands in the folder of the run, never in the project.
- Write down the build: the commit, and whether there were changes that are not committed.
