# tasks_experiment

## App Setup (assuming that you have Node already installed)
```bash
cd arstotzka
npm install
```

## Database Setup
The project uses a lightweight SQLite database stored locally in `prisma/dev.db`.

To initialize the database schema and synchronize it, run:
```bash
npx prisma db push
```

To populate the database with the dossiers and cases used by the experiment, run:
```bash
npx prisma db seed
```

If you change the Prisma schema, run `npx prisma db push` again and restart the app.

If the dossiers change (for example their code names, their order in the dropdown or
their cases in `prisma/seed/seed_data/dossiers.json`), seed the database again:

```bash
npx prisma db seed
```

Seeding deletes every dossier, case, session, case response and NASA-TLX before it loads
the new ones, so export the data of any participant first. Participants themselves
(and their version) are kept; their rule marks and events are kept too, but they point
to dossiers and cases that no longer exist.

To execute pdf script and obtain all the pdfs for the corresponding dossiers:

```bash
npm run generate:pdfs:en
npm run generate:pdfs:es
```

## Run the app

```bash
npm run dev
```

Checkout packages.json to see more commands

## Experimenter panel

The panel at `/experimenter` (linked from the home page) lists every participant with
their version, status and the completeness of their data (NASA-TLX 12/12, ratings
36/36, verdicts 36/36, naming each missing dossier or case), and the table that
translates each code name into its dossier. It is closed until a password is set in
`arstotzka/.env`, which git ignores:

```bash
EXPERIMENTER_PASSWORD="choose-a-password"
```

Restart the app after setting it. A session lasts 12 hours; changing the password
closes every open session.

## Supervisor messages

The participant works on their laptop, with the platform on localhost and Teams open.
The experimenter follows their screen from another computer and sends them the
supervisor messages through Teams by hand (ADR 0001). `messages.py` runs on the
experimenter's computer and guides them one message at a time. It needs no platform:
the dossier names come from `arstotzka/prisma/seed/seed_data/dossiers.json`, the same
file the database is seeded from.

```bash
python3 messages.py es B
```

The arguments are the language (`es`, `gb`, `de`, `it`, `fr`), the participant's
version (`A` or `B`, ADR 0003) and the seed, in that order. It asks for whatever is
missing, and draws a random seed if none is given. The version decides which dossiers
each block hands out: version A gets set 1 without interruptions and set 2 with
them, version B the reverse. The seed fixes the order of the four blocks and of the
messages within the blocks without interruptions.

Before each session:

1. On the participant's laptop, open the experimenter panel: its header says the
   version of the next signup (`Next signup: version B`). That is the version to give
   `messages.py`.
2. Sync the clock of both computers (Windows: Settings → Time & language → Sync now),
   so the times in the log line up with the UI log.
3. Use the language the participant will choose on the home page. Until the new
   material is translated, the home page only offers Spanish (`es`); the list of
   allowed languages is `ALLOWED_LANGUAGES` in `arstotzka/src/lib/i18n.ts`.

During the session, each message shows when to send it (`CUANDO`), what the
participant should do after reading it (`DEBE`) and its text, already copied to the
clipboard. Paste it in Teams (Ctrl+V), send it, and press Enter in the terminal: that
marks it as sent. `c` copies it again. Non-urgent messages wait 60 s after the
NASA-TLX of the dossier finished last, timed by the experimenter, except in the
warmup and right after the baseline, which have no fixed wait. The two urgent ones of
each block with interruptions go at the first rule mark on case 2 of the IntPhD
dossier and of the Prof dossier.

The log, `logs/session_<date>_<time>_<lang>_<version>.txt`, has the seed, the version,
the language and the order of the blocks, then a line per message sent with the time
of the experimenter's clock (`[7] [D_I set 1] 2026-11-25T10:31:44.120+01:00 <text>`).
It is written as the session goes. If the terminal closes, resume with the command
`messages.py` shows at the start, `--desde` and the number of the message due:

```bash
python3 messages.py es B 3829104 --desde 7
```

The same seed gives the same sequence; the new run starts at that message, in a log
of its own that says where it resumed, and leaves the earlier log as it was.

Tests:

```bash
python3 -m unittest test_messages
```
