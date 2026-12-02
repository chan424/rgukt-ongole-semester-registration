# Going live - owner setup (about 20 minutes)

Until these steps are done the site runs in **preview mode** (sample data, nothing saved or e-mailed).

Below, **SITE** means the address the site is served from: either the GitHub Pages address shown under
**Settings → Pages** of this repository (`https://<account>.github.io/<repo>/`) or your custom domain
(see [Hiding who hosts the site](#hiding-who-hosts-the-site)). **ORIGIN** is the same without the path
(`https://<account>.github.io` or `https://reg.example.in`).
You need two public values at the end: a **Google OAuth Client ID** and the **Apps Script web-app URL**.
Neither is a secret, and nothing secret is ever stored in this repository.

> Sign in to Google as **ncs@rguktong.ac.in** (the official Workspace account) for steps 1 and 2 —
> that account will own the Sheet, the Drive folders and send the confirmation e-mails.
> Do not use a personal Gmail account.
>
> If you are moving an existing project onto this account, follow [docs/MIGRATE-TO-NCS.md](docs/MIGRATE-TO-NCS.md) instead of starting from scratch.

---

## 1. Create the Google Sign-In client ID

1. Open <https://console.cloud.google.com/> → project picker (top bar) → **New project** →
   name `RGUKT Ongole Registration` → **Create**, then select it.
2. Left menu → **APIs & Services → OAuth consent screen** (shown as **Google Auth Platform**) → **Get started**.
   - **App name:** `RGUKT Ongole Semester Registration` · **User support email:** `ncs@rguktong.ac.in` → **Next**
   - **Audience:** **Internal** (only @rguktong.ac.in accounts) → **Next**
   - **Contact e-mail:** `ncs@rguktong.ac.in` → **Next** → tick the policy box → **Create**.
   - Under **Branding** / app links, set **Home page** to your **SITE** and **Privacy policy** to `https://dataong.in/privacy.html` (or `https://<your-site>/privacy.html`).
3. You do **not** need to publish the app to External users. Internal is enough, and only college accounts can sign in.
4. **Clients** (left menu) → **Create client**
   - **Application type:** *Web application* · **Name:** `Semester registration web`
   - **Authorized JavaScript origins → Add URI:** your **ORIGIN**
     (for the live site add `https://dataong.in` and `https://www.dataong.in`; add `http://localhost:5173` too if you will run it locally)
   - **Authorized redirect URIs:** leave empty → **Create**.
5. Copy the **Client ID** (looks like `1234…-abc….apps.googleusercontent.com`). You will paste it twice.

## 2. Create the Apps Script backend

1. Open <https://script.google.com/> → **New project**. Click *Untitled project* and rename it
   `RGUKT Ongole Semester Registration - backend`.
2. **Project Settings** (gear, left) → tick **Show "appsscript.json" manifest file in editor**.
3. **Editor** (`< >`, left) → click `appsscript.json` → select all → paste the whole of
   [`apps-script/appsscript.json`](apps-script/appsscript.json).
4. Click `Code.gs` → select all → delete → paste the whole of
   [`apps-script/Code.gs`](apps-script/Code.gs)
   (open it, click **Raw**, **Ctrl+A**, **Ctrl+C**) → **Save** (Ctrl+S).
5. **Project Settings → Script Properties → Add script property**:

   | Property | Value | Required |
   |---|---|---|
   | `GOOGLE_CLIENT_ID` | the Client ID from step 1.5. Set this whenever you create a new client (do not rely on an old built-in default). | required for a new client |
   | `PUBLIC_URL` | your **SITE** (e.g. `https://dataong.in/`) - used for the QR code and links in PDFs/e-mails. Defaults to `https://dataong.in/`; set `none` to print only the verification code. | optional |

   → **Save script properties**. Do **not** add the others by hand - `setup()` creates
   `SPREADSHEET_ID`, `ROOT_FOLDER_ID`, a random `VERIFY_SECRET` (never share or change that one:
   it signs the QR verification codes).
6. **Editor** → function dropdown (top) → **setup** → **Run**.
   First run asks for permission: **Review permissions** → choose `ncs@rguktong.ac.in` →
   **Allow**. (If Google shows **Advanced** → **Go to … (unsafe)**, that is normal for a new script — click through and **Allow**.)
   The *Execution log* prints the links to the new Sheet and the Drive folder
   `RGUKT Ongole Semester Registration/` (PDFs are filed under `PDFs/<Dept>/<Year>/`).
7. *(Recommended)* Choose **selfTest** → **Run**. Open the `samplePdf` link from the log and check the
   letterhead, subject table, QR and the *Verified by Dean Office* block.
8. **Deploy → New deployment** → gear next to *Select type* → **Web app**
   - **Description:** `v1` · **Execute as:** **Me (ncs@rguktong.ac.in)** · **Who has access:** **Anyone**
   - **Deploy** → copy the **Web app URL** (ends in `/exec`).

   "Anyone" only means the URL is reachable - every private request must carry a valid Google
   sign-in token for an `@rguktong.ac.in` account, checked on the server.

## 3. Connect the website

1. In this repository open **Settings → Secrets and variables → Actions → Variables** tab → **New repository variable**:

   | Name | Value |
   |---|---|
   | `VITE_GOOGLE_CLIENT_ID` | Client ID from step 1.5 |
   | `VITE_APPS_SCRIPT_URL` | Web app URL from step 2.8 |
   | `VITE_PUBLIC_URL` | your **SITE** (optional; same value as `PUBLIC_URL`) |
   | `CUSTOM_DOMAIN` | only to use a domain other than `dataong.in` |

2. **Actions** tab → **Test & deploy to GitHub Pages** → **Run workflow** → **Run workflow**.
3. After ~2 minutes (green tick) open your **SITE**.
   The orange *Preview mode* ribbon is gone and **Continue with Google** appears.

## 4. Check it

- Sign in as a student (e.g. an `o23…` account) → register → the PDF downloads and arrives by e-mail;
  the row appears in the *Registrations* tab.
- Sign in as `ncs@rguktong.ac.in` (or `da@`, `director@`, `ao@`) → full dashboard.
  Sign in as `hodcse@rguktong.ac.in` → CSE (+ AIML) only.
- In the dashboard → **Window & notice**: set the closing date/time and an announcement.
- Optional: **Roster & pending** → upload an Excel with *Student ID, Name, Year, Department* to see who has not registered.
- **Detained student (different year from the ID):** add a row to the *Roster* tab with their *Student ID* and the *Year* they should register for (E2, E3 or E4). Department may be left blank. The site then shows that year's subjects, and the registration and PDF use that year. A later roster upload replaces the whole tab, so include these rows in the file you upload.

## Custom domain: dataong.in

The site is set up for **https://dataong.in/** (the `PUBLIC_URL` default in `Code.gs` and the domain the workflow publishes).
To avoid taking the site offline, the deploy only writes the `CNAME` file (which switches GitHub Pages to the domain)
**once `dataong.in` already points to GitHub Pages**. Until then the site stays on the github.io address.

1. **DNS (Hostinger → Domains → dataong.in → DNS / Nameservers):** delete the existing `A`/`AAAA`/`CNAME` records for `@` and `www`
   (the parking records), then add:

   | Type | Name | Points to |
   |---|---|---|
   | A | @ | 185.199.108.153 |
   | A | @ | 185.199.109.153 |
   | A | @ | 185.199.110.153 |
   | A | @ | 185.199.111.153 |
   | CNAME | www | `<account>.github.io` |

2. **Google Cloud → Google Auth Platform → Clients → the web client:** under *Authorized JavaScript origins*, add
   `https://dataong.in` and `https://www.dataong.in`, then click **Save**.
3. When DNS is live (usually within an hour): **Actions → Test & deploy to GitHub Pages → Run workflow**. Then go to
   **Settings → Pages** and tick **Enforce HTTPS** (it becomes available a few minutes after the certificate is issued).

Old test-account data: run **removeTestData** once in the Apps Script editor (`setup()` also does this). It deletes the
`TEST_ACCOUNTS` Script Property and any test rows. Only `@rguktong.ac.in` accounts can sign in.

## Hiding who hosts the site

Be aware of what can still be seen:

- **A public repository shows its owner.** The repository page, commit authors and the `Code.gs` raw link all name the GitHub account.
- **A `*.github.io` address names the account.** Anyone who opens the site sees it.
- **A custom domain on GitHub Pages hides the name from the address bar, but not completely.** The DNS `CNAME` record still points to
  `<account>.github.io`, and anyone can find it with a DNS lookup (`dig reg.example.in`).

Options, from least to most private:

1. **Custom domain on GitHub Pages:**
   1. Point the domain to GitHub Pages (see [Custom domain](#custom-domain-dataongin)).
   2. Re-run the workflow (it writes the CNAME for `dataong.in`, or for the `CUSTOM_DOMAIN` variable if you set one).
   3. Tick **Enforce HTTPS** under **Settings → Pages**.
   4. Add `https://reg.example.in` to the OAuth client's *Authorized JavaScript origins*.
   5. Set `PUBLIC_URL` / `VITE_PUBLIC_URL` to `https://reg.example.in/`.

   This hides the account from casual visitors, but not from a DNS lookup or from anyone who finds the repository.
2. **Fully separate (recommended for an official portal):**
   1. Create a GitHub (or GitLab) account with an institutional e-mail (an `@rguktong.ac.in` address).
   2. Move the code into a **private** repository there.
   3. Host the built `dist/` on **Cloudflare Pages**, **Netlify** or **Firebase Hosting** under that same account, with a custom domain.
      All three serve private repositories for free. GitHub Pages on a private repository needs a paid plan.
   4. Update the OAuth origin and `PUBLIC_URL`.

   Nothing then links the site to a personal account.

The backend runs as `ncs@rguktong.ac.in`. Confirmation e-mails are sent from that official account, with the display name *RGUKT Ongole Semester Registration* and reply-to `ncs@rguktong.ac.in`.

## Everyday operations

- **Change subjects** without touching code: edit the *Curriculum* tab of the Sheet
  (set *Active* to `FALSE` to hide a row, add rows with a new unique *Subject ID*). Changes show within 5 minutes.
- **Subject changes made in code** (`src/data/curriculum.json`): paste the new `Code.gs`,
  run **syncCurriculum** once (it updates the matching *Curriculum* rows, adds missing ones and sets *Active* = `FALSE` for
  any IDs listed in `RETIRED_SUBJECT_IDS` — currently none; your own extra rows and *Active* flags are kept), then deploy a new version. Or just edit the cells by hand.
- **Correct a student's form:** Dashboard → Registrations → ✎ → edit → *Save & regenerate PDF* (tick *E-mail* to resend).
  **Re-open** lets the student submit again; **Delete** removes the row (snapshot kept in *Audit*).
- **E-mail limits:** the app checks `MailApp.getRemainingDailyQuota()` before each send. A Google Workspace
  account can typically send about **1,500 e-mails/day**. When the remaining quota is 0, confirmations are
  queued (status *Queued*) and a 15-minute trigger sends them as quota frees up, usually the next day.
  Students can always download their PDF from **My registration** immediately.
- **Updating the backend code:** paste the new `Code.gs`, then **Deploy → Manage deployments → ✎ → Version: New version → Deploy**
  (keeps the same URL).

## Next semester / next academic year

1. In `src/shared/core.ts` update `ACADEMIC` (start year, labels, semester, `termKey`). The batch → year
   mapping (o21→E4 …) rolls over automatically from `startYear`.
2. Replace the subject sheets and run `npm run curriculum -- <folder-with-subjects-1..5.xlsx>` (or edit the *Curriculum* tab;
   to reseed it, clear the tab and run `setup()` again).
3. `npm run build:gs`, commit, paste the new `Code.gs` and deploy a new version.
