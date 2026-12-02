# RGUKT Ongole · Semester Registration

Course registration for **SEM-2, AY 2026-27** (E2-E4) at RGUKT Ongole.
The site address is set by the deployment (GitHub Pages or a custom domain) - see [SETUP.md](SETUP.md).

Students sign in with their `@rguktong.ac.in` Google account, the app reads their year from the ID
(`o21` → E4, `o22` → E3, `o23` → E2), they pick their department, tick their subjects, accept the
declaration and receive the official registration form as a PDF - letterhead, subject table, total
credits, QR verification and a **Verified by Dean Office** block - by e-mail. Every registration is a row
in a Google Sheet owned by the official university account `ncs@rguktong.ac.in`; PDFs are filed in Drive by department and year.

| Who | Can |
|---|---|
| Students (`o/s/n/r` + batch + number) | Register once per semester, re-download / re-email their PDF, see their subjects |
| `da@`, `director@`, `ao@`, `ncs@rguktong.ac.in` | Full dashboard: totals, by year / department / day, credit distribution, roster vs pending, search, **edit**, re-open, delete, Excel / CSV / PDF (zip) downloads, registration window, announcement banner, audit log |
| `hodcse@` (CSE + AIML), `hodece@`, `hodce@` (Civil), `hodme@` (Mech), `hodeee@` | Statistics, list and downloads for their department only |
| Anyone else | Politely refused; anyone can verify a printed form at `/#/verify` |

Until the owner completes **[SETUP.md](SETUP.md)** the site runs in a clearly labelled **preview mode**
(sample students and a sample dashboard; nothing is saved or sent). The current move of the Google parts onto the official Workspace account is in [docs/MIGRATE-TO-NCS.md](docs/MIGRATE-TO-NCS.md).

## Architecture

```
GitHub Pages (React 18 + Vite + TS, hash routes)        Google Apps Script web app (runs as ncs@rguktong.ac.in)
  Google Identity Services button (hd=rguktong.ac.in)  →  verifies ID token (aud, iss, exp, email_verified, hd)
  sends the ID token with every request (text/plain)   →  roles, validation, LockService, rate limits
                                                         →  Sheet: Registrations · Curriculum · Settings · Audit · Roster
                                                         →  HTML → PDF → Drive "RGUKT Ongole Semester Registration/PDFs/<Dept>/<Year>"
                                                         →  MailApp e-mail with the PDF (queued when the daily quota is used up)
```

`src/shared/` (year detection, roles, validation, curriculum, PDF template, QR encoder) is used by the
browser **and** bundled into `apps-script/Code.gs` by `npm run build:gs`, so the server enforces exactly
the rules the UI shows. CI fails if `Code.gs` is out of date. See [SECURITY.md](SECURITY.md).

Subjects: [`src/data/curriculum.json`](src/data/curriculum.json), extracted from the department sheets by
`scripts/extract_curriculum.py`; `setup()` seeds it into the *Curriculum* tab so the Dean office can edit
subjects without a redeploy. Coverage and points to confirm: [docs/CURRICULUM.md](docs/CURRICULUM.md).

## Design

Palette **"Ink & Laterite"** - chosen to feel like the paper the form ends up on, not like a generic dashboard:

| | Colour | Why |
|---|---|---|
| Parchment `#F8F3EA` / card `#FFFDF8` | warm paper base | the registration form is a printed, signed document; cream is calmer than white for long forms on phones |
| Ink-teal `#15524B` | primary | the colour of a fountain-pen / rubber-stamp ink - used for actions, ticks and the *Verified* stamp |
| Terracotta `#B5532C` | accent | the laterite red of Andhra soil and of the RGUKT emblem, without copying the ROSMS maroon |
| Saffron `#E2A33A` | highlights | warm, festive notes for notices and progress |

Type: **Fraunces** (soft serif display, gives the "official but human" voice) with **Source Sans 3** (humanist sans,
very readable at small sizes) and JetBrains Mono for codes. Motion: stepper slide, staggered subject reveal,
live credit ring, a stamp that "presses" onto the success card - all disabled under `prefers-reduced-motion`.
Phone-first layouts, keyboard and screen-reader friendly controls.

Letterhead logo: the RGUKT emblem from the official RGUKT Ongole letterhead; address
*Santhanuthalapadu (V&M), Prakasam District, Andhra Pradesh - 523225* as published on rguktong.ac.in.

## Develop

```bash
npm install
npm run dev          # preview mode unless .env.local has VITE_GOOGLE_CLIENT_ID + VITE_APPS_SCRIPT_URL
npm test             # unit tests + Code.gs run against in-memory Apps Script fakes
npm run build:gs     # regenerate apps-script/Code.gs after changing src/shared or apps-script/server.js
npm run build
```
