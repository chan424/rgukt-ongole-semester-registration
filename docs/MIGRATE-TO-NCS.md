# Move the Google parts to ncs@rguktong.ac.in

These notes are for the person walking the user through the move, not to paste to her as a single block. Go one step at a time. Stay signed in as **ncs@rguktong.ac.in** for every step. Do not use any personal Gmail account (including dataongole@gmail.com).

**Step 1 — Cloud project and Internal consent screen — is already with the user.** If it is not quite finished, the consent screen should be:

- App name: `RGUKT Ongole Semester Registration`
- User support email and contact email: `ncs@rguktong.ac.in`
- Audience: **Internal**
- Home page: `https://dataong.in`
- Privacy policy: `https://dataong.in/privacy.html`
- Authorised domain: `dataong.in`

Then continue from step 2.

---

## Step 2. Create the OAuth client

1. In the same Cloud project, open **Google Auth Platform → Clients → Create client**.
2. Application type: **Web application**.
3. Name: `Semester registration web`.
4. Under **Authorized JavaScript origins**, add exactly these two, then Save:
   - `https://dataong.in`
   - `https://www.dataong.in`
5. Leave **Authorized redirect URIs** empty, unless Google requires one — in that case add the same two addresses.
6. Click **Create**.

## Step 3. Copy the Client ID

Copy the **Client ID** (it looks like `1234…-abc….apps.googleusercontent.com`). Keep it for steps 6 and 10. This is not a secret.

## Step 4. Create a new Apps Script project

1. Open https://script.google.com/ while signed in as **ncs@rguktong.ac.in**.
2. Click **New project**.
3. Click the title *Untitled project* and rename it `RGUKT Ongole Semester Registration - backend`.

## Step 5. Paste the backend code

1. Left side, click the **gear (Project Settings)** and tick **Show "appsscript.json" manifest file in editor**.
2. Left side, click **Editor (`< >`)**, then `appsscript.json`. Select all, and paste the whole of:

   https://raw.githubusercontent.com/chan424/rgukt-ongole-semester-registration/main/apps-script/appsscript.json

   Save (Ctrl+S).
3. Click `Code.gs`. Select all, delete, and paste the whole of this file (open it, click **Raw**, Ctrl+A, Ctrl+C):

   https://raw.githubusercontent.com/chan424/rgukt-ongole-semester-registration/main/apps-script/Code.gs

   Save (Ctrl+S).

## Step 6. Set Script Properties

1. **Project Settings (gear) → Script Properties → Add script property.**
2. Add exactly these two, then click **Save script properties**:

   | Property name | Value |
   |---|---|
   | `GOOGLE_CLIENT_ID` | the Client ID from step 3 |
   | `PUBLIC_URL` | `https://dataong.in/` |

3. Do **not** add `SPREADSHEET_ID`, `ROOT_FOLDER_ID` or `VERIFY_SECRET`. `setup()` creates those in the ncs@ Drive. Do not copy values from the old (dataongole) project — that would keep the old Sheet and folder, which ncs@ may not own.

   For reference, after `setup()` the project will also have:

   | Property name | Who sets it | What it is |
   |---|---|---|
   | `SPREADSHEET_ID` | `setup()` | the new Google Sheet |
   | `ROOT_FOLDER_ID` | `setup()` | the Drive folder `RGUKT Ongole Semester Registration` |
   | `VERIFY_SECRET` | `setup()` | random key that signs the QR codes — never share or change it |

   `APP_URL` is an old name for `PUBLIC_URL`; you do not need it. `TEST_ACCOUNTS` must not be set.

## Step 7. Run setup()

1. Go back to the **Editor**.
2. In the function dropdown at the top, choose **setup**, then click **Run**.
3. The first run asks for permission:
   - **Review permissions** → choose **ncs@rguktong.ac.in** → **Allow**.
   - If Google shows **Advanced** → **Go to … (unsafe)**, that is normal for a new script. Click through and **Allow**.
   - The script needs Sheet, Drive, Gmail (to send the PDF), and permission to verify Google sign-in tokens and to install a 15-minute e-mail-retry trigger. Allow all of them.
4. When it finishes, the **Execution log** prints two links. Copy both:
   - the new **Spreadsheet**
   - the new **Drive folder** (`RGUKT Ongole Semester Registration`)
5. Optional but useful: in the function dropdown choose **selfTest** → **Run**, then open the `samplePdf` link in the log and check the letterhead and the *Verified by Dean Office* block.

`setup()` creates a fresh Sheet and Drive folder in the ncs@ Drive and fills the Curriculum tab with the current subjects (including the EEE E3 change). Confirmation e-mails will come from ncs@, with the display name **RGUKT Ongole Semester Registration** and reply-to **ncs@rguktong.ac.in**.

## Step 8. Deploy as a web app

1. **Deploy → New deployment**.
2. Click the gear next to *Select type* and choose **Web app**.
3. Fill in:
   - **Description:** `v1`
   - **Execute as:** **Me (ncs@rguktong.ac.in)**
   - **Who has access:** **Anyone**
4. Click **Deploy**, and copy the **Web app URL**. It ends in `/exec`.

"Anyone" only means the browser can reach the URL. Every private request still has to carry a valid Google sign-in token for an `@rguktong.ac.in` account, which the server checks.

## Step 9. What to send back

Please send all of the following (none of these is a secret, except do **not** send `VERIFY_SECRET`):

1. The new **Client ID**.
2. The **Web app URL** (ends in `/exec`).
3. The **Spreadsheet URL** from the setup log.
4. The **Drive folder URL** from the setup log.
5. A note that `setup()` finished without errors.

Once those are in, the site defaults (or the two GitHub Actions variables `VITE_GOOGLE_CLIENT_ID` and `VITE_APPS_SCRIPT_URL`) will be pointed at the new client and URL, and https://dataong.in will be connected again. Until then the site shows “Registration will reopen shortly” rather than a broken sign-in button.
