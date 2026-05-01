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
