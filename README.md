# Interleaving × Task Complexity — Experimental Platform

![Next.js 14](https://img.shields.io/badge/Next.js-14-black)
![Node.js 22.12+](https://img.shields.io/badge/Node.js-22.12%2B-339933)
![Python 3.10+](https://img.shields.io/badge/Python-3.10%2B-3776AB)
![SQLite + Prisma](https://img.shields.io/badge/SQLite-Prisma-2D3748)
![Code: MIT](https://img.shields.io/badge/code-MIT-blue)
![Material: CC BY 4.0](https://img.shields.io/badge/material-CC%20BY%204.0-lightgrey)

This repository contains the experimental platform, the experimental material and the session tooling of the Registered Report:

> **Does Interleaving Moderate the Effect of Task Complexity on Cognitive Load? A Registered Report of a Controlled Experiment in Office Work with Physiological Sensing**
>
> M. García-Romero, A. Martínez-Rojas, A. Jiménez-Ramírez, J.G. Enríquez, B. Weber, A. Abbad-Andaloussi

The platform, called **Arstotzka** after the fictitious University of Arstotzka whose administrative office it simulates, is a web application in which participants act as clerks who verify applications against the eligibility rules of three administrative calls. It records every rule mark, verdict and rating, timestamps each continuous work interval on a case, and exports one data folder per participant.

**Status:** Stage 1 Registered Report. No participant data have been collected; the repository ships without data.

---

## Quick start

To run the platform on your own computer you only need [Docker](https://docs.docker.com/get-docker/): Docker Desktop on Windows and macOS, or Docker Engine with the Compose plugin on Linux.

1. **Download the repository.** On GitHub, choose *Code* and then *Download ZIP*, and unzip it. Or use git:

   ```bash
   git clone https://github.com/mgrmanu10/tasks_experiment.git
   ```

2. **Start the platform.** With Docker running, open a terminal in the folder that contains `docker-compose.yml` and run:

   ```bash
   docker compose up --build
   ```

   The first time takes a few minutes and needs an Internet connection.

3. **Open it.** When the log shows `Ready`, go to <http://localhost:3000> in Chrome, Edge or Firefox. Safari does not work.

4. **Take part as a participant.** Enter any made-up ID (letters, numbers and hyphens), choose the language and follow the questionnaire and the tutorial. The tutorial tells you to wait for Microsoft Teams messages from a supervisor. Nobody sends them here, so do not wait: open the dossiers in the selector on the left, from top to bottom. After the first two, which are the warm-up, a video of fish fills the screen, and a button lets you continue after 120 s. The other 12 are the experimental dossiers. A whole session takes about an hour.

5. **See the data as the experimenter** at <http://localhost:3000/experimenter>. The password is `arstotzka`.

To stop the platform, press Ctrl+C in the terminal. The data are kept, and `docker compose up` starts it again. [Running with Docker](#running-with-docker) explains the settings (for instance, if port 3000 is taken), where the data are and how to delete them.

---

## Contents

- [The study](#the-study)
- [How a session runs](#how-a-session-runs)
- [Repository structure](#repository-structure)
- [Running with Docker](#running-with-docker)
- [Requirements](#requirements)
- [Installation](#installation)
- [Configuration (`.env`)](#configuration-env)
- [Running the platform](#running-the-platform)
- [Running a session](#running-a-session)
- [Data exported](#data-exported)
- [Tests and auxiliary scripts](#tests-and-auxiliary-scripts)
- [Further documentation](#further-documentation)
- [How to cite](#how-to-cite)
- [Use of generative AI](#use-of-generative-ai)
- [License](#license)
- [Authors and contact](#authors-and-contact)

---

## The study

### Abstract

Office workers often suspend unfinished work items, attend to others and resume them later, a practice we call interleaving. Task Mining analyses User Interface (UI) logs to identify routines and automation candidates, but these logs do not record the cognitive load (CL) that a routine imposes. Prior research shows that CL increases with task complexity and with interruptions, yet no study has tested whether the effect of interleaving on CL depends on complexity within a single office task. This Registered Report tests the hypothesis that interleaving moderates the effect of task complexity on CL. In a 2 × 2 within-participant laboratory experiment, participants will verify applications against chains of three or six eligibility rules, either sequentially or suspended by urgent supervisor messages. CL will be assessed through Paas mental-effort rating and NASA-TLX, together with physiological metrics such as pupil diameter, heart rate and heart-rate variability, synchronised with a UI log. If the hypothesis is validated, CL estimates attached to UI logs must consider how a routine is interleaved in addition to its content.

**Keywords:** Task Mining, Cognitive Load, Interleaving, Physiological Metric, Registered Report

### Design at a glance

| | Non-interleaved (NI) | Interleaved (I) |
|---|---|---|
| **Easy (E)** — rules R1–R3 | E_NI | E_I |
| **Difficult (D)** — rules R1–R6 | D_NI | D_I |

- **Task.** Participants verify applications of three calls: a mobility grant for doctoral stays (**IntPhD**), an assistant-professor contract (**Prof**) and a university spin-off programme (**SpinOff**). Each case is one free-text note. For each case the participant marks every rule as *Pass* or *Fail*, gives the verdict (*Approve* / *Reject*) and rates the mental effort the case required.
- **Task complexity.** The six rules of a call form a **chain**: judging a rule yields an *inherited value* (a quantity, category, identity or date) that the note does not state and that the next rule needs. Easy dossiers use R1–R3; Difficult dossiers use R1–R6, where R5 needs the value of R1 again, so two values are pending at once. Rules are marked in order.
- **Interleaving.** A supervisor assigns every dossier through scripted Microsoft Teams messages, sent by the experimenter. In interleaved blocks two urgent messages suspend the case in progress, and the participant later resumes it.
- **Materials.** 4 blocks × 3 dossiers × 3 cases = **36 cases**, plus 2 warm-up dossiers. Each dossier has a soft budget of 180 s for its three cases.
- **Counterbalancing.** Each call and complexity level has two case sets. The participant's version (A/B, alternating by registration) decides which set is seen with and without interleaving; a logged seed fixes the block order.
- **Measures recorded by the platform.** Paas mental-effort rating (1–9) after every case, NASA-TLX after every dossier, rule-level marks and verdicts, and timestamps of every mark and work interval (*lap*). The physiological signals (ECG chest strap, wrist PPG, eye tracker, webcam) and the UI log (SmartRPA) are recorded by external devices and tools, not by this repository; all recordings share one UTC time line.

The vocabulary used throughout the repository (call, dossier, case, set, code name, lap, inherited value…) is defined in [`GLOSSARY.md`](GLOSSARY.md).

## How a session runs

```mermaid
flowchart TD
    A[Consent and sensor set-up<br/>eye-tracker calibration] --> B[Login with a pseudonymous ID<br/>and choice of language]
    B --> C[Baseline questionnaire<br/>demographics and state]
    C --> D[10-step tutorial]
    D --> E[Warm-up: 2 dossiers<br/>1 rule and 8 rules]
    E --> F[Resting baseline<br/>120 s silent video of fish]
    F --> G[4 blocks in random order<br/>E_NI · E_I · D_NI · D_I]
    G --> H[Results screen and leaderboard]
    H --> I[Export: one data folder + ZIP]

    subgraph Block["Each block: 3 dossiers, assigned by Teams messages"]
        direction LR
        G1[Case: mark rules in order<br/>Approve / Reject] --> G2[Paas rating 1–9]
        G2 -->|x3 cases| G3[NASA-TLX]
    end
    G -.-> Block
```

The participant works on a laptop with the platform on `localhost` and the Teams client open. The experimenter follows the participant's screen from a second computer and sends the supervisor messages by hand, guided by [`messages.py`](messages.py), which logs the moment each message is marked as sent ([ADR 0001](docs/adr/0001-mensajes-del-jefe-por-teams-real.md)). In interleaved blocks the urgent messages go right after the first rule mark on case 2 of the IntPhD and Prof dossiers.

The platform is available in **Spanish** (the language in which the material was written and the reference version), **English**, **German**, **Italian** and **French**; the participant chooses on the home page.

## Repository structure

```text
.
├── arstotzka/                      # The experimental platform (Next.js app)
│   ├── Dockerfile                  # Image of the platform (see "Running with Docker")
│   ├── prisma/
│   │   ├── schema.prisma           # Database schema (SQLite)
│   │   └── seed/seed_data/
│   │       └── dossiers.json       # Experimental material: calls, rules, annotated notes, solutions
│   ├── public/
│   │   ├── baseline_fishs.mp4      # Silent video of the resting baseline
│   │   └── tutorial/               # Screenshots of the 10 tutorial steps
│   ├── scripts/                    # Data aggregation, metrics, simulated participant
│   └── src/
│       ├── app/                    # Pages: home, questionnaire, dashboard, experimenter panel, results
│       ├── components/
│       └── lib/                    # Scoring, exports, i18n, material checks (with *.test.js)
├── docs/
│   ├── adr/                        # Architecture/design decision records (Spanish)
│   ├── EXPORTS.md                  # Every exported file and column (Spanish)
│   ├── SESION.md                   # Procedure on the day of each session (Spanish)
│   └── paper/                      # Drafts and figures of the article
├── docker-compose.yml              # Runs the platform in a container
├── messages.py                     # Supervisor-message generator for the experimenter
├── test_messages.py                # Tests of messages.py
├── GLOSSARY.md                     # Domain vocabulary and code-name table (Spanish)
├── LICENSE                         # MIT (code)
└── LICENSE-CONTENT.md              # CC BY 4.0 (material and documentation)
```

## Running with Docker

The quickest way to run the platform, for instance to review it, needs only [Docker](https://docs.docker.com/get-docker/) (Docker Desktop on Windows and macOS, or Docker Engine with the Compose plugin on Linux) and git. Node.js and Python are not needed, and nothing has to be configured. Docker Compose v2 is required: `docker compose version` must print a version 2 number. The older `docker-compose` 1.x command, with a hyphen, cannot read the file.

```bash
git clone https://github.com/mgrmanu10/tasks_experiment.git
cd tasks_experiment
docker compose up --build
```

The first build downloads the dependencies and compiles the platform, which takes a few minutes and needs an Internet connection. When the log shows `Ready`, open **<http://localhost:3000>** in Chrome, Edge or Firefox. Use exactly `localhost`, not the IP address of the computer: the compiled platform uses secure cookies, which these browsers accept over plain HTTP only on `localhost`. Safari does not accept them at all: signing in returns to the same page without any message.

The container holds the compiled platform, a database with the experimental material already loaded and the baseline video, so a whole session can be run at once:

- **As a participant:** enter any pseudonymous ID on the home page, choose the language and go through the questionnaire, the tutorial, the warm-up, the baseline and the twelve experimental dossiers. In the laboratory a supervisor assigns each dossier through Teams messages (see [Running a session](#running-a-session)). Without them, choose the dossiers yourself in the selector, from top to bottom: the first two, `Exp 10-001 LibExt` and `Exp 10-002 ConfFund`, are the warm-up, and the 120 s baseline video plays as soon as both are complete. The twelve that follow are the experimental dossiers. The platform does not enforce their order: the order of the blocks and the urgent messages that suspend a case come from `messages.py`.
- **As the experimenter:** the panel is at <http://localhost:3000/experimenter>. The password is `arstotzka`.

**Settings.** All are optional. Set them as environment variables, or in a `.env` file next to `docker-compose.yml`:

| Variable | Default | Purpose |
|---|---|---|
| `EXPERIMENTER_PASSWORD` | `arstotzka` | Password of the experimenter panel. |
| `ARSTOTZKA_PORT` | `3000` | Port of the platform, if 3000 is taken on your computer: with `8080`, the platform is at `http://localhost:8080`. |
| `TZ` | `Europe/Madrid` | Time zone of the date and time shown in the baseline questionnaire. Every exported timestamp is UTC regardless. |

**Data.** The database and the exported folders are kept in two Docker volumes (`arstotzka_db` and `arstotzka_media`), so participants and their data survive stopping and starting the container. The export of a participant reaches your computer as the ZIP that the browser downloads at the end of the session, and through the CSV, PDF and ZIP buttons of the experimenter panel. To copy the exported folders out of the container, run this from a second terminal while the platform is running, once at least one participant has finished the session or been downloaded from the panel (the folder does not exist before):

```bash
docker compose cp app:/app/media/FullExperiment ./exports
```

The exports of several participants can be pooled inside the container with `docker compose exec app npm run aggregate` (see [Data exported](#data-exported)); the result is in `/app/media/Aggregated`.

**Stopping and starting over.**

```bash
docker compose down             # stops the platform and keeps the data (so does Ctrl+C)
docker compose up               # starts it again
docker compose down -v          # stops it and deletes the participants and their exports
docker compose up --build       # after updating the repository: builds the image again
```

The database is created from the material only the first time, when its volume is empty. After updating the repository to a version with different material or a different database schema, start over with `docker compose down -v`.

The sections below describe the installation without Docker, which is the one used for the sessions in the laboratory.

## Requirements

- **Node.js 22.12 or later** and npm (developed and tested with Node.js 26, the version of the Docker image). Loading the material (`npx prisma db seed`) fails on older versions.
- **Python 3.10 or later**, standard library only (for `messages.py` and the analysis script).
- Windows, macOS or Linux. The sessions are run on Windows.
- For real sessions: **Microsoft Teams** on both computers.

The physiological recording (Polar H10, Amazfit T-Rex, Tobii Pro Spark, webcam) and the UI logger ([SmartRPA](https://github.com/bpm-diag/smartRPA)) are independent of this repository and are not needed to run the platform.

## Installation

```bash
git clone https://github.com/mgrmanu10/tasks_experiment.git
cd tasks_experiment/arstotzka
npm install
cp .env.example .env            # then edit it, see below
npx prisma db push              # creates prisma/dev.db with the schema
npx prisma db seed              # loads the experimental material
```

**Baseline video.** The resting baseline plays `arstotzka/public/baseline_fishs.mp4`, a silent video of fish recorded by the authors and distributed with the repository (1920×1080, H.264, 170 s, 70 MB), so nothing has to be added before running sessions. The baseline lasts 120 s.

## Configuration (`.env`)

The platform reads `arstotzka/.env`, which git ignores. Start from [`arstotzka/.env.example`](arstotzka/.env.example):

| Variable | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | yes | SQLite file, relative to `prisma/`. Keep `"file:./dev.db"`. |
| `EXPERIMENTER_PASSWORD` | yes, for sessions | Password of the experimenter panel at `/experimenter`. While empty, the panel stays closed to everyone. A login lasts 12 h; changing the password closes every open login. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `EXPERIMENT_EMAIL` | no | Legacy settings for e-mailing results. The current session flow does not send e-mail; leave them as they are. |
| `APP_VERSION` | no | Overrides the version written in every export (defaults to the `version` of `package.json`). |

Restart the platform after editing `.env`.

## Running the platform

From `arstotzka/`:

```bash
npm run dev                     # development, http://localhost:3000
```

For sessions with participants, build and serve the compiled platform. Always open it at `http://localhost:3000` (not the network IP) in Chrome, Edge or Firefox: the compiled build uses secure cookies, which Safari does not accept over plain HTTP.

```bash
npm run build
npm run start
```

Other useful commands:

```bash
npm run db:reset                # wipes the database (participants included) and seeds it again
npx prisma studio               # browse the database at http://localhost:5555
```

Seeding deletes every dossier, case, session, case response and NASA-TLX before loading the material again, so export the data of any participant first.

## Running a session

The full checklist (before the pilot, before, during and after each session) is in [`docs/SESION.md`](docs/SESION.md). In short:

1. **Experimenter panel.** `/experimenter` lists every participant with their version, status and the completeness of their data (NASA-TLX 12/12, ratings 36/36, verdicts 36/36), and the table that translates each code name into its dossier. Its header shows the version of the next participant to register.
2. **Supervisor messages.** On the experimenter's computer, from the repository root:

   ```bash
   python messages.py es B
   ```

   Arguments: language (`es`, `gb`, `de`, `it`, `fr` — English is `gb` here), the participant's version (`A`/`B`) and an optional seed (drawn at random if omitted). For each message the terminal shows when to send it, what the participant should do next and its text, already copied to the clipboard: paste it in Teams, send it and press Enter to log it as sent (`c` copies it again). Non-urgent messages wait 60 s after the NASA-TLX of the dossier finished last. The log goes to `logs/session_<date>_<time>_<lang>_<version>.txt`. If the terminal closes, resume at message *N* with the same seed:

   ```bash
   python messages.py es B 3829104 --desde 7
   ```

3. **End of session.** The platform writes the participant's folder to `arstotzka/media/FullExperiment/` and the browser downloads its ZIP. The panel's CSV, PDF and ZIP buttons regenerate the export of any participant from the database.

## Data exported

Each participant produces `arstotzka/media/FullExperiment/<participant>_<YYYYMMDD_HHMMSS>/` with:

| File | Rows | Content |
|---|---|---|
| `*_full_experiment.csv` / `.xlsx` | 36 | One row per experimental case: the essentials for the analysis |
| `*_cases.csv` | 36 | Case-level outcomes, timing, rating and item properties |
| `*_case_rules.csv` | ~162 | One row per rule judgement, with the inherited value it produces |
| `*_case_laps.csv`, `*_rule_events.csv`, `*_events.csv` | var. | Work intervals, every mark click and every session event, with UTC timestamps |
| `*_nasa_tlx.csv`, `*_dossiers.csv`, `*_conditions.csv` | 12 / 12 / 4 | Workload per dossier, dossier and condition summaries |
| `*_baseline.csv`, `*_global.csv` | 1 / 1 | Questionnaire and session summary, platform and material versions |
| `*_codebook.csv`, `README.txt` | | Data dictionary and a short guide |
| `*_full_experiment.pdf`, `*_full_experiment.zip` | | Readable report, and the whole folder in one file |

All CSV files are UTF-8 with BOM and column names in English. [`docs/EXPORTS.md`](docs/EXPORTS.md) documents every file, column and metric. To pool all participants, from `arstotzka/`:

```bash
npm run aggregate               # stacks every table into media/Aggregated/all_<table>.csv,
                                # and full_experiment.csv into analysis_full_paper_experiment.csv
npm run analysis                # derived measures per participant x condition into media/Analysis:
                                # d' and C, IES and RCS, rating calibration, resumption lag
```

## Tests and auxiliary scripts

```bash
cd arstotzka
npm test                        # platform, exports and material checks (node:test)
npx tsc --noEmit                # type check
npm run simulate                # a simulated participant runs a whole session
npm run simulate:review         # checks the export of the simulated session

cd ..
python -m unittest test_messages
```

The material checks verify, among others, that each case matches the table of breaches of the design, that every inherited value can be deduced from its note, that no note states a value it should only imply (*forbidden expressions*, in each language), and that every translation keeps the sentence-by-sentence structure of the Spanish note.

## Further documentation

| Document | Content |
|---|---|
| [`GLOSSARY.md`](GLOSSARY.md) | Domain vocabulary and the code-name → condition table |
| [`docs/adr/`](docs/adr) | Design decisions: Teams messages (0001), code names (0002), counterbalancing by version (0003), Paas scale (0004), correct rules and time reported separately (0005), chained rules and in-order marking (0006) |
| [`docs/SESION.md`](docs/SESION.md) | Step-by-step procedure for each session |
| [`docs/EXPORTS.md`](docs/EXPORTS.md) | Exported files, columns and metrics |

Most internal documentation is written in Spanish, the working language of the project.

## How to cite

If you use this platform or its material, please cite the article:

```bibtex
@article{garciaromero2026interleaving,
  title   = {Does Interleaving Moderate the Effect of Task Complexity on Cognitive Load?
             A Registered Report of a Controlled Experiment in Office Work with Physiological Sensing},
  author  = {Garc{\'i}a-Romero, M. and Mart{\'i}nez-Rojas, A. and Jim{\'e}nez-Ram{\'i}rez, A. and
             Enr{\'i}quez, J. G. and Weber, B. and Abbad-Andaloussi, A.},
  note    = {Registered Report, Stage 1. Under review},
  year    = {2026}
}
```

The entry will be updated with the journal and DOI once available.

## Use of generative AI

Generative AI was used in this project, through the models **Claude Opus 5.5** and **Fable 5.2** (Anthropic). They assisted in writing the platform's code and tests, the session tooling, the documentation and the translations of the experimental material from Spanish into English, German, Italian and French. The authors designed the study and the material and are responsible for all the content of this repository.

## License

- **Code** (the platform, scripts and tests): [MIT License](LICENSE).
- **Experimental material and documentation** (`arstotzka/prisma/seed/seed_data/`, the tutorial screenshots in `arstotzka/public/tutorial/`, the baseline video `arstotzka/public/baseline_fishs.mp4`, `docs/` and `GLOSSARY.md`): [Creative Commons Attribution 4.0 International (CC BY 4.0)](LICENSE-CONTENT.md).

## Authors and contact

- **M. García-Romero** (corresponding author) — mgarcia44@us.es
- A. Martínez-Rojas — amrojas@us.es
- A. Jiménez-Ramírez — ajramirez@us.es
- J.G. Enríquez — jgenriquez@us.es
- B. Weber — barbara.weber@unisg.ch
- A. Abbad-Andaloussi — amine.abbad-andaloussi@unisg.ch

<sup>1</sup> Computer Languages and Information Systems Department, University of Seville, Seville, Spain
<sup>2</sup> Institute of Computer Science, University of St.Gallen, St. Gallen, Switzerland

M. García-Romero, A. Martínez-Rojas, A. Jiménez-Ramírez and J.G. Enríquez are affiliated with <sup>1</sup>; B. Weber and A. Abbad-Andaloussi with <sup>2</sup>.
