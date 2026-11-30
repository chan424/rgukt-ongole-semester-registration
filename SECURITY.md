# Security model

| Threat | Control |
|---|---|
| Someone signs in with a non-college account | Google Identity Services button restricted with `hd=rguktong.ac.in`; the **server** re-verifies every ID token with Google (`tokeninfo`): audience = our client ID, issuer, expiry, `email_verified`, and `hd == rguktong.ac.in`. |
| A student calls admin actions from DevTools | Roles are decided on the server from the verified e-mail only (`roleFor` in `src/shared/core.ts`, bundled into `Code.gs`). Students, faculty and HoDs get `FORBIDDEN` for actions outside their role. |
| HoD sees another department | All admin reads/PDFs are filtered server-side with `canSeeDept`; HoD CSE → CSE + AIML, HoD ECE → ECE, etc. |
| Tampered request (other year's subjects, fake credits, bad mobile, no declaration) | Full validation on the server against the *Curriculum* tab; credits are recomputed server-side. |
| Double registration / race | `LockService` script lock + duplicate check per e-mail per term. Only a super admin can re-open. |
| Forged or edited printed form | Each PDF carries a QR + code = HMAC-SHA256(regId, e-mail, credits, subject codes) with a secret that only exists in Script Properties. `/#/verify` checks it. Admin edits re-sign the form. |
| Abuse / flooding | Per-account rate limits (40 req/min, 6 registrations/10 min, 3 resend/hour) and a global limit on public verification. |
| Spreadsheet formula injection in exports | CSV cells starting with `= + - @` are prefixed with `'`. |
| XSS | React escaping; the PDF/HTML template escapes every field; strict Content-Security-Policy (`index.html`). |
| Shared lab computers | Session kept in `sessionStorage` only (cleared on sign-out/tab close); Google ID tokens expire after ~1 h. |
| Secrets in Git | None. The client ID and web-app URL are public identifiers stored as repository *variables*; the verify secret and IDs live in Apps Script *Script Properties*. |

Audit: every admin edit, delete, re-open, resend, roster upload and settings change is appended to the *Audit* sheet with actor, time and before/after values.
