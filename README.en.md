<div align="center">

<picture><source media="(prefers-reduced-motion: reduce)" srcset="bilder/ruhig/banner-en.svg"><img src="bilder/banner-en.svg" alt="Postkontor. The mail app from the caretaker's office." width="100%"></picture>

# Postkontor

**The mail app from the caretaker's office.**

Three mailboxes, one view, one AI on your own computer. The mail stays at home.<br><sub>Version 1 · in daily use · open source (Apache-2.0) · with Windows installer · user interface in German</sub>

</div>

<p align="center"><a href="README.md">Deutsch</a> · <b>English</b></p>

<p align="center"><a href="https://github.com/jensklugele/jensklugele/blob/main/README.en.md">Home</a> · <a href="https://github.com/jensklugele/kontor-frei/blob/main/README.en.md">Kontor</a> · <b>Postkontor</b> · <a href="https://github.com/jensklugele/uebergabe-app/blob/main/README.en.md">Übergabekontor</a> · <a href="https://github.com/jensklugele/hausmeister-hero/blob/main/README.en.md">Hausmeister Hero</a></p>

---

<p align="center"><picture><source media="(prefers-reduced-motion: reduce)" srcset="bilder/film-start-en.jpg"><img src="bilder/postkontor-film-en.webp" alt="A tour of Postkontor: the whole screen, then close-ups of mailboxes, mail list and attachment, four colour worlds, writing a mail, and on sending a paper crane flies into a black hole as a rocket" width="100%"></picture></p>
<p align="center"><sub>A tour in forty seconds (<a href="bilder/postkontor-film-en.mp4">as a video in full sharpness</a>). All names and contents are made up.</sub></p>

## The moment after you press send

<p align="center"><picture><source media="(prefers-reduced-motion: reduce)" srcset="bilder/postflug.jpg"><img src="bilder/postflug.webp" alt="A paper crane flies out of the server, becomes a rocket made of fine lines and vanishes into a black hole" width="100%"></picture></p>

Who enjoys writing mails? In Postkontor you sometimes write the next one just to watch again. A paper crane rises from the little server at the bottom left. In flight it dissolves into fine lines, becomes a rocket, ignites and sets off to explore the depths of space. A black hole tears open in front of it, swallows it and shrinks to a single point. Mail gone.

This is more than decoration. The crane may only transform once the mail has really gone out. If sending fails, it returns to the server and the draft opens again to be corrected. So you always see what happened to your mail. In a hurry? One click skips it.

## What it is about

I am a caretaker in Leipzig, Germany, and run a small business. Almost everything reaches me by mail: jobs from property managers, defects reported by tenants, invoices, letters from the authorities, and private mail in between. It is spread over three mailboxes, and thanks to forwarding a lot of it ends up in the wrong one. Every day I lost time sorting, searching and shuffling things around.

The well-known mail programs did not help. They are cluttered, or they send the data through somebody else's servers. So I had my own mail app developed. I am not the programmer here, I am the creative department: I have the ideas and explain in conversation what I need, and Claude by Anthropic writes the code. The result is Postkontor.

Postkontor is the brother of [Kontor](https://github.com/jensklugele/kontor-frei/blob/main/README.en.md), my invoicing app, and looks the part: black, purple, white, and big clear type.

## What Postkontor does all day

**Everything in one place.** Business mail, invoice mail and private Gmail sit in one list, each mailbox in its own colour: purple for business, gold for invoices, green for private. If the same mail arrives by two routes, it still shows up only once.

**Business stays business.** If a business mail lands in the private mailbox through forwarding, Postkontor notices and files it under business. Whatever is left over is read by Mistral in the background and separated into business, invoices and private. If you press "business" or "private" yourself, you always have the last word, and Postkontor remembers it for the next mails from that sender.

**New mail is there at once.** Postkontor keeps a line open to every inbox. When a mail arrives, the server speaks up, and moments later it is in the list. Whatever I send shows up in "Sent" right away. Switching between business and private takes no waiting, and when nobody is at the desk the decorative animations pause so the computer stays quiet.

**Folders and labels straight away.** All folders and Gmail labels appear in Postkontor, filled and sorted. One button opens the label room, where all folders spread across the whole screen as coloured tiles.

**Writing as usual, only faster.** Fonts, colours, pictures and attachments, even whole folders. The address book suggests the right people while you type. If you don't feel like long sentences, jot down a few keywords and Mistral turns them into a finished mail.

**New contacts with one click.** Below every mail there is an "add to contacts" button. Mistral reads name, company and phone number from the signature and adds the sender to the address book. Only what is really in the mail is used. The same works while writing, right next to the recipient.

<p align="center"><img src="bilder/kontakt-aus-mail.png" alt="A mail in Postkontor with the contact just saved: name, company and phone number" width="100%"></p>

**Read does not mean done.** A mail I still have to deal with gets a yellow laser edge in the list with one click, slowly running around it. It stays until the matter is settled.

<p align="center"><img src="bilder/noch-zu-erledigen.png" alt="Two mails in the list with a yellow laser edge: read, but still to do" width="100%"></p>

**And done means done.** When something is really finished, I tick it off. The mail folds down to less than half its height, the sender turns pale, followed by a note that it has been dealt with. No more opening the same mail again and again just to check. A second click brings it back.

<p align="center"><img src="bilder/bearbeitet.png" alt="Mail list in Postkontor: finished mails are folded into one pale line" width="100%"></p>

**You notice what did not arrive.** A typo in the address, a mailbox that no longer exists, and you wait for a reply that never comes. Postkontor collects such messages from all accounts behind one button that glows red as long as something is open. It gives the reason in simple words, and with one click the mail goes out again to the correct address.

<p align="center"><img src="bilder/nicht-angekommen.png" alt="Collection of undelivered mails with recipient, reason and buttons to view and send again" width="100%"></p>

**Swapped bank details stand out.** Fraudsters like to send invoices that look genuine, except the account number is theirs. The account guard remembers which account belongs to which sender. If a different one suddenly turns up, the mail says so in large letters: call first, then pay. One button also adds a note that warns your own customers about the same trick. Splendid groundwork for this came from André. The [full story](docs/KONTOWAECHTER.md) is in German and also says what the guard cannot do yet.

<p align="center"><img src="bilder/kontowaechter.png" alt="Red warning inside a mail: a different account number than before, call first, do not pay" width="100%"></p>

**From the mail straight to the invoice.** One click on "for Kontor", and Postkontor picks customer, building and job from the mail and sends them to my invoicing app as a work note.

The bottom line: no more sorting by hand, the mailbox stays tidy, and there is time again for the actual work.

**The first tests in real life** are encouraging. A full mailbox with everything daily life throws at it, meaning mail from three accounts, duplicates and business letters that had ended up in the private mailbox, was neatly taken apart by Postkontor and Mistral. Duplicates are gone, misplaced mail is where it belongs, and the folders are filled. Postkontor also learns: anyone who has ever written to the business address is recognised as a business contact in the private mailbox as well. For the first big release it runs surprisingly smoothly.

> "I had never come across anything quite like this: local on your own computer, no cloud, and tailored to a small trade business. Maybe it exists somewhere already, I just haven't met it yet."
>
> <sub>Jens Kutzscher, Hausmeisterservice Kutzscher, Leipzig (translated from German)</sub>

## Mistral: the AI on your own computer

The helper in Postkontor is called **Mistral NeMo** and comes from Mistral AI in France. It is an open language model that runs directly on my office PC through Ollama. No mail and no customer name leaves the computer for it, and it costs nothing per request.

What Mistral does:

| | |
|---|---|
| **Reading** | sum up long mails in one sentence and suggest a reply in the sender's tone |
| **Writing** | turn keywords into a mail, improve it, shorten it, make it friendlier or more formal |
| **Tidying up** | recognise in the background what is business, an invoice or private |
| **For Kontor** | extract customer, contact person, building, job and deadline from a job mail |

Important: Mistral decides nothing on its own. Mail is only sent when I click, Kontor only gets what I have seen first, and my own sorting always beats the AI's.

What surprised me most is how fast it is. Not a data centre, just an ordinary office PC with a graphics card you would also buy for gaming:

<picture><source media="(prefers-reduced-motion: reduce)" srcset="bilder/ruhig/dos-mistral-en.svg"><img src="bilder/dos-mistral-en.svg" alt="Green DOS screen: Mistral NeMo runs entirely on the local graphics card, no internet needed, zero mails leave the computer" width="100%"></picture>

The model fits completely into the memory of the graphics card. Summaries and suggested replies take a few seconds, and tidying up runs on the side without slowing down work. At the top of the program you always see what Mistral is up to: "ready", "reading" or "sorting 12 of 40".

## Postkontor and Kontor

In a caretaker's life almost every job is a mail. That used to mean: read the mail, look up the customer, retype the address, note the building and later turn it all into an invoice. Now it goes like this:

1. The mail arrives, Mistral reads along on the local computer.
2. One click on "for Kontor", and customer, contact person, address, building, job and deadline are ready.
3. Postkontor checks Kontor's customer database. A known customer appears with their customer number. A new one is suggested as a new customer.
4. A quick check, enter the vault PIN, and the work note travels encrypted through my own server in Germany to Kontor.
5. Kontor turns it into an invoice draft. New customers are only created once I confirm.

If the internet is down, the note waits and is delivered later by itself.

<p align="center"><img src="bilder/kundenabgleich.png" alt="For Kontor: the customer was found and is preselected with their customer number" width="560"></p>

## Glass, metal and five colour worlds

<p align="center"><img src="bilder/themen.png" alt="Postkontor in different colour worlds, shapes and metals" width="100%"></p>

The panels in Postkontor look like dark glass. Behind them a sheet of fine threads moves very calmly, and whatever is selected gets an edge of gold and silver. The menu entry "Aussehen" (appearance) offers five colour worlds: Kontor in purple, gold and silver, steel, midnight, and Germaine, deep black with sharp edges. For each one you can choose shape and metal freely: round, soft or angular, with gold, bronze, copper, silver or all of them together. Edges, glass and spacing can be adjusted there too.

Until version 1.7.0 a little gear machine was running at the top. It was pretty, but it sat exactly where people look for the button that fetches mail. That button is now where it belongs, right next to "write e-mail".

## When nobody is looking

<p align="center"><img src="bilder/schoner.webp" alt="Screen saver: creatures made of fine threads of light play with the Postkontor interface" width="100%"></p>

After a minute of rest, creatures of light wake up in the window. **Emmi**, the M from the interface, likes to break things. **Fussel**, a ball of threads, puts everything back in order. They play football with the buttons, try to catch the crane, quarrel and make up. They really take apart the picture that is on the screen: every single letter of the mail list falls down. If nobody tidies up, the snake made of metal threads passes through, and wherever it goes, everything falls back into place. Now and then there are visitors: a whale, a spaceship, a message in a bottle, sometimes northern lights. If you do not want mails to be visible, choose “covered” and only strokes are shown. Move the mouse, and everything is back in its place.

**For demonstrations there is the witch.** One click on the sign at the top left, and Postkontor is bewitched: instead of the real post there are mails from Count Nebelburg and the Dragon Hoard Bank. Nothing is sent or deleted, and the way back needs the PIN.

<p align="center"><img src="bilder/hexe-tresor.png" alt="The witch enchants Postkontor with invented mails, next to it the vault door with its keypad" width="100%"></p>

## What else is inside

Besides the big things it is often the small ones that make the day nicer.

**While reading,** Postkontor shows other people's mails in a sealed-off window so nothing harmful gets through, and only loads pictures from other servers if you want it to. Date and time are clearly visible at the top, and urgent mails or requests for a read receipt are clearly marked.

**While tidying up,** one button slides out a bar for deleting, archiving, moving, flagging, printing or reporting a mail as spam. Anyone reported as spam once goes straight to the spam folder next time. If you like, search covers all folders at once: subject, sender, text and the names of attachments.

**What belongs together stays together.** Below a mail you find the whole conversation: who wrote what and when, your own replies included. One click takes you there.

**Pressed send too early?** For five seconds the crane keeps circling above the screen. Click "Zurückholen" (call back) or press Escape, and it turns around. The mail has then never left the house.

**While writing,** every mailbox has its own signature. Unfinished mails are kept as drafts in the mailbox, attachments travel along when you forward a mail, and a blind copy is visible to nobody but the sender. A mail can be marked urgent or sent with a request for a read receipt, and the Thunderbird address book is imported with one click.

**For security,** the route to Kontor is protected by a vault, the same steel door with four digits as in Kontor. After five wrong attempts it pauses, longer each time. If nobody looks at the screen for a while, the screen saver starts (without it, everything blurs), and after five minutes the program locks itself. Every window has a little house icon and a cancel button, so you never get stuck and are always one click away from your work.

**For the eye** there is a clock like the one in Kontor, next to it “In Time”, the time left in the year, the weather for Leipzig, a colourful timeline until the next fetch, when a small jet flies across the picture.

## How it came about

Postkontor did not appear all at once but bit by bit. Every evening something was added, whatever daily life was missing at the time. The pictures show a few stops along the way.

<table>
<tr>
<td width="50%" valign="top"><img src="bilder/schritt1-posteingang.png" alt="The first mails in the inbox"><br><b>The first mails</b><br><sub>In the beginning there was only one question: can Postkontor fetch mail reliably at all? It could, and every mailbox had its own colour from day one.</sub></td>
<td width="50%" valign="top"><img src="bilder/html-sicher.png" alt="Safe display of an HTML mail"><br><b>Reading safely</b><br><sub>Many mails contain hidden pictures that tell the sender if and when you opened them. Postkontor only loads them if you explicitly allow it.</sub></td>
</tr>
<tr>
<td width="50%" valign="top"><img src="bilder/fuer-kontor.png" alt="Mistral extracts a job for Kontor"><br><b>Mistral works for Kontor</b><br><sub>The first real time saver: Mistral reads customer, building, job and deadline from a mail, and nobody has to retype them.</sub></td>
<td width="50%" valign="top"><img src="bilder/aktionen-nah.png" alt="The actions slide out like a sliding door"><br><b>All actions behind one button</b><br><sub>To keep the view calm, delete, archive, move and friends hide behind a single button and only slide out when clicked.</sub></td>
</tr>
<tr>
<td width="50%" valign="top"><img src="bilder/labels.png" alt="Label room with coloured tiles"><br><b>The label room</b><br><sub>If you are looking for something, open the label room. The whole screen then belongs to folders and labels, and one click on the little house takes you back.</sub></td>
<td width="50%" valign="top"><img src="bilder/schreiben-formatiert.png" alt="Compose window with formatting bar, Mistral and attachments"><br><b>Writing with Mistral</b><br><sub>The compose window handles fonts, colours, pictures and attachments. Mistral sits right above it and turns a few keywords into a decent mail.</sub></td>
</tr>
<tr>
<td width="50%" valign="top"><img src="bilder/loeschen-singularitaet.png" alt="Animation when deleting a mail"><br><b>Deleting with a small animation</b><br><sub>A deleted mail shrinks to a tiny point of light and vanishes. One glance tells you it is really gone.</sub></td>
<td width="50%" valign="top"><img src="bilder/sperrbildschirm.png" alt="Postkontor lock screen"><br><b>Privacy blur and lock</b><br><sub>When you leave your desk, the screen blurs after a minute, and after five minutes Postkontor locks itself. Only your own code opens it again.</sub></td>
</tr>
</table>

## Privacy

The most important rule: **the mails stay on your own computer.** They are stored there, and the AI only reads them there. No cloud AI is built in. The business mailboxes are hosted by IONOS in Germany, and the bridge to Kontor runs through a server of my own in Germany. A private Gmail account can still be added, which then of course lives with Google. Mail is only ever sent when a human presses "Send".

## Coming up

- the scanner button in the compose window
- text snippets
- conversations as threads
- full-text search
- the calendar, with appointments taken from mails
- importing old mails from Thunderbird

## Announced: the big plan

Postkontor and Kontor are only the beginning. The goal is an operating system of my own based on Linux, made for work in a small trade business: calm, in the familiar colours, with Postkontor and Kontor on board from the start, and with the data on your own computer and on servers in Germany. Before the first line of code we are writing a script for it. So far it is a plan and not a finished program, but you can follow along here.

## Technology and partners

- **Development:** Claude by Anthropic writes the code, ideas and tests come from daily work
- **Framework:** Electron, one code base for Windows, macOS and Linux
- **Mail:** imapflow for fetching, nodemailer for sending, mailparser for reading
- **Database:** PGlite, a Postgres database right inside the program, stored in its own data folder; passwords encrypted via the operating system's keychain
- **AI:** Mistral NeMo by Mistral AI via Ollama, only on the local computer
- **Address book import:** sql.js reads the Thunderbird address book locally
- **Servers and mailboxes:** IONOS in Germany; Kontor uses Supabase
- **Code and pictures:** GitHub

## Join in

If you have experience with mail programs, Electron or local language models, you are warmly invited. Ideas as an **issue**, code as a **pull request**, in English or German.

## License

Apache-2.0, see [LICENSE](LICENSE).

## The Kontor universe

| | |
|---|---|
| [**Home**](https://github.com/jensklugele/jensklugele/blob/main/README.en.md) | Who is behind this and how it all fits together |
| [**Kontor**](https://github.com/jensklugele/kontor-frei/blob/main/README.en.md) | Writing invoices, by voice if you like |
| [**Übergabekontor**](https://github.com/jensklugele/uebergabe-app/blob/main/README.en.md) | Handing over flats and rooms, with photos and signatures |
| [**Hausmeister Hero**](https://github.com/jensklugele/hausmeister-hero/blob/main/README.en.md) | The game for after hours |

<p align="center"><sub>JK Soft · Jens Kutzscher · Leipzig, Germany<br>Ideas from the trades, code from the AI, data in your own hands.</sub></p>
