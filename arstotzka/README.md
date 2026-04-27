# WellTrackr Experiment - CRM Prototype

## Overview
This project is a functional CRM prototype designed for cognitive validation experiments and data auditing tasks. It simulates a professional consulting environment. This application is intended to serve as the basis for a conference article, focusing on user interaction and rapid prototyping.

## Tech Stack
- **Frontend/Backend:** [Next.js (App Router)](https://nextjs.org/)
- **Styling:** [Tailwind CSS](https://tailwindcss.com/)
- **Database:** SQLite
- **ORM:** [Prisma](https://www.prisma.io/)

## Experimental Authentication Flow
The application uses a frictionless, password-free authentication flow tailored for experimental settings:
1. **Participant Intake:** Users land on the login page and are automatically assigned a random ID (`participant-0XX`).
2. **Automatic Registration:** 
   - If the ID does not exist in the database, the system automatically registers the user and grants access.
   - If the ID already exists, the system simply logs the user in.
3. **Session Management:** Secure HTTP-only cookies are used to persist the session.

## Getting Started

### Prerequisites
Make sure you have [Node.js](https://nodejs.org/) installed.

### Installation
1. Navigate to the project directory:
   ```bash
   cd arstotzka
   ```
2. Install dependencies:
   ```bash
   npm install
   ```

### Database Setup
The project uses a lightweight SQLite database stored locally in `prisma/dev.db`. To initialize the database schema and synchronize it, run:
```bash
npx prisma db push
```


To populate the database with the experiment dossiers and cases, run:
```bash
npx prisma db seed
```

### Prisma Maintenance
If you change the Prisma schema, format it and regenerate the client with:
```bash
npm exec prisma format
npm exec prisma generate
```

To completely reset the database and seed it again:
```bash
npm exec prisma db push --force-reset
npm exec prisma db seed
```

To view, edit, or manage the database records through a visual interface, open a new terminal and run:
```bash
npx prisma studio
```
This will open Prisma Studio in your browser (usually at `http://localhost:5555`), where you can inspect the `User` table and any associated data generated during the experiments.


If you change the Prisma schema, run `npx prisma db push` again and restart the app.

### Running the Application
1. Configure your environment variables. Copy `.env.example` to `.env` and fill in your email details if you want automatic CSV results to be sent via email:
   ```bash
   cp .env.example .env
   ```
   *(Note: To use a Gmail address as sender, you must generate an "App Password" from your Google Account settings, standard passwords will not work).*

2. To start the development server, run:
   ```bash
   npm run dev
   ```
3. Open [http://localhost:3000](http://localhost:3000) in your browser to interact with the application.

## Data Management
User data (IDs and timestamps) are persisted in the local SQLite database. 

## Project Structure
- `src/app/page.tsx`: Login/Registration intake view.
- `src/app/dashboard/page.tsx`: Main protected CRM interface containing the Administrative Decision Office tasks.
- `src/app/actions.ts`: Next.js Server Actions handling the passwordless authentication logic.
- `prisma/schema.prisma`: Database schema definition.


Manuel García-Romero
University of Seville
mgarcia44@us.es
