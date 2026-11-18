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

## Supervisor messages

`messages.py` prints the supervisor messages of a session, one at a time, to paste
into Teams, and saves them to `logs/` with the seed and the version.

```bash
python3 messages.py es B 1234
```

The arguments are the language (`es`, `gb`, `de`, `it`, `fr`), the participant's
version (`A` or `B`, ADR 0003) and the seed, in that order. It asks for whatever is
missing, and draws a random seed if none is given. The version decides which dossiers
each block hands out: version A gets set 1 without interruptions and set 2 with
them, version B the reverse. The dossier names come from
`arstotzka/prisma/seed/seed_data/dossiers.json`, the same file the database is seeded from.

Tests:

```bash
python3 -m unittest test_messages
```
