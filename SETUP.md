# Going live - owner setup (about 20 minutes)

Until these steps are done the site runs in **preview mode** (sample data, nothing saved or e-mailed).

Below, **SITE** means the address the site is served from: either the GitHub Pages address shown under
**Settings → Pages** of this repository (`https://<account>.github.io/<repo>/`) or your custom domain
(see [Hiding who hosts the site](#hiding-who-hosts-the-site)). **ORIGIN** is the same without the path
(`https://<account>.github.io` or `https://reg.example.in`).
You need two public values at the end: a **Google OAuth Client ID** and the **Apps Script web-app URL**.
Neither is a secret, and nothing secret is ever stored in this repository.

> Sign in to Google as **dataongole@gmail.com** for steps 1 and 2 - that account will own the
> Sheet, the Drive folders and send the confirmation e-mails.

---

## 1. Create the Google Sign-In client ID

1. Open <https://console.cloud.google.com/> → project picker (top bar) → **New project** →
   name `RGUKT Ongole Registration` → **Create**, then select it.
2. Left menu → **APIs & Services → OAuth consent screen** (shown as **Google Auth Platform**) → **Get started**.
   - **App name:** `RGUKT Ongole Semester Registration` · **User support email:** `dataongole@gmail.com` → **Next**
   - **Audience:** **External** → **Next**
   - **Contact e-mail:** `dataongole@gmail.com` → **Next** → tick the policy box → **Create**.
3. **Audience** (left menu) → under *Publishing status* click **Publish app** → **Confirm**.
   (Only the basic `email`/`profile` scopes are used, so Google does not need to review the app.
   If you skip this, only "test users" can sign in.)
4. **Clients** (left menu) → **Create client**
   - **Application type:** *Web application* · **Name:** `Semester registration web`
   - **Authorized JavaScript origins → Add URI:** your **ORIGIN**
     (add `http://localhost:5173` too if you will run it locally; add your custom domain later if you use one)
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
   | `GOOGLE_CLIENT_ID` | the Client ID from step 1.5 - **already built in** as the default; add it only to use a different client | optional |
   | `PUBLIC_URL` | your **SITE** (e.g. `https://reg.example.in/`) - used for the QR code and links in PDFs/e-mails. Defaults to the GitHub Pages address; set it for a custom domain, or `none` to print only the verification code. | optional |

   → **Save script properties**. Do **not** add the others by hand - `setup()` creates
   `SPREADSHEET_ID`, `ROOT_FOLDER_ID`, a random `VERIFY_SECRET` (never share or change that one:
   it signs the QR verification codes) and `TEST_ACCOUNTS` (see [Test account](#test-account)).
6. **Editor** → function dropdown (top) → **setup** → **Run**.
   First run asks for permission: **Review permissions** → choose `dataongole@gmail.com` →
   **Advanced** → **Go to … (unsafe)** → **Allow**.
   The *Execution log* prints the links to the new Sheet and the Drive folder
   `RGUKT Ongole Semester Registration/` (PDFs are filed under `PDFs/<Dept>/<Year>/`).
7. *(Recommended)* Choose **selfTest** → **Run**. Open the `samplePdf` link from the log and check the
   letterhead, subject table, QR and the *Verified by Dean Office* block.
8. **Deploy → New deployment** → gear next to *Select type* → **Web app**
   - **Description:** `v1` · **Execute as:** **Me (dataongole@gmail.com)** · **Who has access:** **Anyone**
   - **Deploy** → copy the **Web app URL** (ends in `/exec`).

   "Anyone" only means the URL is reachable - every private request must carry a valid Google
   sign-in token for an `@rguktong.ac.in` account (or an allow-listed test account), checked on the server.

## 3. Connect the website

1. In this repository open **Settings → Secrets and variables → Actions → Variables** tab → **New repository variable**:

   | Name | Value |
   |---|---|
   | `VITE_GOOGLE_CLIENT_ID` | Client ID from step 1.5 |
   | `VITE_APPS_SCRIPT_URL` | Web app URL from step 2.8 |
   | `VITE_PUBLIC_URL` | your **SITE** (optional; same value as `PUBLIC_URL`) |
   | `CUSTOM_DOMAIN` | only if you use a custom domain, e.g. `reg.example.in` |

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

## Test account

A test account lets you try the real flow with a normal Gmail address. It is treated as a **CSE E2 (batch O23)**
student with the synthetic ID `TEST-CSE-E2`. Its registration numbers end in `-T001`, `-T002`… so real numbers
are not used up. The row is marked `TEST` in the *Test* column of the Sheet, the dashboard shows a red **TEST** badge and
leaves the record out of every statistic, the PDF has a red *TEST RECORD* bar, and the e-mail subject starts with `[TEST]`.

- **Where the list lives:** Script Property `TEST_ACCOUNTS` (JSON). The first `setup()` creates it with the test account
  stored as a SHA-256 hash, so the address does not appear in the repository. Format, one entry per account:
  `{"tester@gmail.com": {"dept": "CSE", "year": "E2"}}` or `{"sha256:<hash>": {"dept": "CSE", "year": "E2"}}`.
  Malformed JSON switches all test accounts off. Changes apply on the next request; no redeploy is needed.
- **Signing in with it:** on the home page click **Approved test account? Show all Google accounts**, then
  **Continue with Google** and choose the Gmail account. Only accounts in the list get in. Every other non-college account is
  refused by the server.
- **Retesting:** Dashboard → Registrations → open the TEST row → **Delete** (or **Re-open**). The test account can then register again.
- **Before go-live:** delete every TEST row from the dashboard. Then set `TEST_ACCOUNTS` to `{}`. Keep the property; if you delete it,
  the next `setup()` run seeds the test account again. Optionally also clear `SEED_TEST_ACCOUNTS` in `apps-script/server.js`.

## Hiding who hosts the site

Be aware of what can still be seen:

- **A public repository shows its owner.** The repository page, commit authors and the `Code.gs` raw link all name the GitHub account.
- **A `*.github.io` address names the account.** Anyone who opens the site sees it.
- **A custom domain on GitHub Pages hides the name from the address bar, but not completely.** The DNS `CNAME` record still points to
  `<account>.github.io`, and anyone can find it with a DNS lookup (`dig reg.example.in`).

Options, from least to most private:

1. **Custom domain on GitHub Pages:**
   1. Create a DNS `CNAME` record from e.g. `reg.example.in` to `<account>.github.io`.
   2. Add the repository variable `CUSTOM_DOMAIN = reg.example.in` and re-run the workflow.
   3. Tick **Enforce HTTPS** under **Settings → Pages**.
   4. Add `https://reg.example.in` to the OAuth client's *Authorized JavaScript origins*.
   5. Set `PUBLIC_URL` / `VITE_PUBLIC_URL` to `https://reg.example.in/`.

   This hides the account from casual visitors, but not from a DNS lookup or from anyone who finds the repository.
2. **Fully separate (recommended for an official portal):**
   1. Create a GitHub (or GitLab) account with an institutional e-mail (e.g. `dataongole@gmail.com` or an `@rguktong.ac.in` address).
   2. Move the code into a **private** repository there.
   3. Host the built `dist/` on **Cloudflare Pages**, **Netlify** or **Firebase Hosting** under that same account, with a custom domain.
      All three serve private repositories for free. GitHub Pages on a private repository needs a paid plan.
   4. Update the OAuth origin and `PUBLIC_URL`.

   Nothing then links the site to a personal account.

The backend never shows a personal account: it runs as `dataongole@gmail.com`, and e-mails come from that account.

## Everyday operations

- **Change subjects** without touching code: edit the *Curriculum* tab of the Sheet
  (set *Active* to `FALSE` to hide a row, add rows with a new unique *Subject ID*). Changes show within 5 minutes.
- **Correct a student's form:** Dashboard → Registrations → ✎ → edit → *Save & regenerate PDF* (tick *E-mail* to resend).
  **Re-open** lets the student submit again; **Delete** removes the row (snapshot kept in *Audit*).
- **E-mail limits:** Apps Script on a free Gmail account can send about **100 e-mails/day**.
  Beyond that, confirmations are queued (status *Queued*) and a 15-minute trigger sends them as quota frees up,
  usually the next day. Students can always download their PDF from **My registration** immediately.
  For large batches, consider running the backend from a Google Workspace account (1,500/day).
- **Updating the backend code:** paste the new `Code.gs`, then **Deploy → Manage deployments → ✎ → Version: New version → Deploy**
  (keeps the same URL).

## Next semester / next academic year

1. In `src/shared/core.ts` update `ACADEMIC` (start year, labels, semester, `termKey`). The batch → year
   mapping (o21→E4 …) rolls over automatically from `startYear`.
2. Replace the subject sheets and run `npm run curriculum -- <folder-with-subjects-1..5.xlsx>` (or edit the *Curriculum* tab;
   to reseed it, clear the tab and run `setup()` again).
3. `npm run build:gs`, commit, paste the new `Code.gs` and deploy a new version.
