# Security model

The **server (Apps Script) is the only gatekeeper**. Nothing the browser does - hiding buttons, the `hd` hint, the
preview mode - is relied on for security.

| Threat | Control |
|---|---|
| Someone signs in with a non-college account | The server verifies every ID token with Google (`tokeninfo`): audience = our client ID, issuer = Google, not expired, `iat` not in the future, `email_verified`, and `hd == rguktong.ac.in` **with** an `@rguktong.ac.in` e-mail. The only exception is an allow-listed test account from the `TEST_ACCOUNTS` Script Property (hashed seed, fails closed on bad JSON). The Google button's `hd` hint only filters the account chooser and is not a security control. |
| A student calls admin actions from DevTools | Roles come from the verified e-mail on the server (`roleFor`, bundled into `Code.gs`), and the server only accepts actions on a fixed list. Students, faculty and HoDs get `FORBIDDEN` outside their role. A test account can never be an admin. |
| HoD sees another department | Every admin read and PDF is filtered on the server with `canSeeDept`. |
| Tampered request | Full validation on the server against the *Curriculum* tab. Credits are recomputed there, test accounts are pinned to their department, and lengths are capped (name 80, mobile 10, 80 subject ids, body 2.5 MB, roster 20 000 rows, announcement 500, reasons 300). |
| Double registration / race | A `LockService` script lock plus a duplicate check per e-mail per term. Only a super admin can re-open. Registration numbers come from a counter that only goes up, so a delete can never cause a reused number. |
| Forged or edited printed form | The QR code and printed code are an HMAC-SHA256 of (regId, e-mail, credits, subject codes), keyed with `VERIFY_SECRET` (Script Properties only). The public verify endpoint checks the format and is rate-limited. |
| Abuse / flooding | Per-account limits (40 requests/min, 6 registrations/10 min, 3 resends/hour), global limits on the unauthenticated `config` (900/min, cached 60 s) and `verify` (120/min). |
| Spreadsheet formula injection | Every value written to the Sheet (registrations, audit, roster, settings) and every CSV cell that starts with `= + - @ tab CR` gets a leading `'`. The Excel export writes typed string cells, which are never evaluated. |
| Information leaks in errors | Unexpected errors and configuration problems are logged in Apps Script only. The browser gets a generic message. |
| XSS / injection | React escaping; the PDF/e-mail templates escape every field; strict CSP meta tag (`default-src 'self'`, scripts only from self + Google Identity Services, `object-src`/`base-uri`/`form-action` `none`, `upgrade-insecure-requests`). No other third-party scripts or analytics are loaded (Google Fonts CSS/fonts only). |
| Click-jacking | The app refuses to render inside a frame (GitHub Pages cannot send `frame-ancestors`). |
| Shared lab computers | The session lives in `sessionStorage` only and is cleared on sign-out or when the tab closes. Google ID tokens expire after about 1 hour. |
| Secrets in Git / bundle | None. The client ID, web-app URL and public URL are public identifiers (repository *variables*). `VERIFY_SECRET`, `TEST_ACCOUNTS` and the IDs live in Script Properties. CI fails the deploy if source maps or secret-looking strings appear in `dist/`. |

**Audit:** each of these admin actions adds a row to the *Audit* sheet with actor, time and details:
- edit (before/after)
- delete (with a snapshot)
- re-open
- resend
- roster upload
- settings change
- PDF / ZIP download
