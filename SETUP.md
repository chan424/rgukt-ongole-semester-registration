# Going live - owner setup (about 20 minutes)

Until these steps are done the site runs in **preview mode** (sample data, nothing saved or e-mailed).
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
   - **Authorized JavaScript origins → Add URI:** `https://chan424.github.io`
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
   [`apps-script/Code.gs`](https://raw.githubusercontent.com/chan424/rgukt-ongole-semester-registration/main/apps-script/Code.gs)
   (open the *raw* link, **Ctrl+A**, **Ctrl+C**) → **Save** (Ctrl+S).
5. **Project Settings → Script Properties → Add script property**:

   | Property | Value | Required |
   |---|---|---|
   | `GOOGLE_CLIENT_ID` | the Client ID from step 1.5 | **yes** |
   | `APP_URL` | `https://chan424.github.io/rgukt-ongole-semester-registration/` (change only for a custom domain) | optional |

   → **Save script properties**. Do **not** add the others by hand - `setup()` creates
   `SPREADSHEET_ID`, `ROOT_FOLDER_ID` and a random `VERIFY_SECRET` (never share or change that one:
   it signs the QR verification codes).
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
   sign-in token for an `@rguktong.ac.in` account, checked on the server.

## 3. Connect the website

1. Open <https://github.com/chan424/rgukt-ongole-semester-registration/settings/variables/actions>
   (**Settings → Secrets and variables → Actions → Variables** tab) → **New repository variable**:

   | Name | Value |
   |---|---|
   | `VITE_GOOGLE_CLIENT_ID` | Client ID from step 1.5 |
   | `VITE_APPS_SCRIPT_URL` | Web app URL from step 2.8 |

2. **Actions** tab → **Test & deploy to GitHub Pages** → **Run workflow** → **Run workflow**.
3. After ~2 minutes (green tick) open <https://chan424.github.io/rgukt-ongole-semester-registration/>.
   The orange *Preview mode* ribbon is gone and **Continue with Google** appears.

## 4. Check it

- Sign in as a student (e.g. an `o23…` account) → register → the PDF downloads and arrives by e-mail;
  the row appears in the *Registrations* tab.
- Sign in as `ncs@rguktong.ac.in` (or `da@`, `director@`, `ao@`) → full dashboard.
  Sign in as `hodcse@rguktong.ac.in` → CSE (+ AIML) only.
- In the dashboard → **Window & notice**: set the closing date/time and an announcement.
- Optional: **Roster & pending** → upload an Excel with *Student ID, Name, Year, Department* to see who has not registered.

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
