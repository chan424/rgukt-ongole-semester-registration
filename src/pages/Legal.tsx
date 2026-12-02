import { useEffect } from 'react';
import { CONTACT_EMAIL, SERVICE_NAME } from '../shared/core';
import { useApp } from '../App';

export function LegalPage() {
  const { route } = useApp();
  useEffect(() => {
    if (route.parts[0] === 'terms') document.getElementById('terms')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [route.parts]);
  return (
    <article className="wrap legal">
      <p className="eyebrow" style={{ marginBottom: 8 }}>RGUKT Ongole</p>
      <h1>Privacy</h1>
      <p className="muted">{SERVICE_NAME} is an official service of Rajiv Gandhi University of Knowledge Technologies, Ongole, operated by the institution. It is used by students to register their semester courses.</p>

      <h2>What we collect, and why</h2>
      <ul>
        <li><b>Your college Google account</b> (e-mail, and the name and photo Google shares when you sign in), so we can confirm you are a student or staff member of RGUKT Ongole and show the right screens.</li>
        <li><b>The name and mobile number you type</b>, so they appear on your registration form. Please use your name as on your 10th class marks memo.</li>
        <li><b>Your department and the subjects you tick</b>, which are the registration itself.</li>
        <li><b>The time of registration</b> and a unique registration number, so the form can be verified later.</li>
      </ul>
      <p>Your year of study is read from your college e-mail address (for example o23… is treated as E2). We never ask for, and never see, your Google password.</p>

      <h2>Where it is kept, and who can see it</h2>
      <p>Registrations are stored in a Google Sheet and the signed PDF is stored in a Google Drive folder, both owned by the official university account <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>. A copy of the PDF is e-mailed to you from that same account.</p>
      <p>The Office of the Dean of Academics can see every registration. Your Head of Department can see registrations for their department only. We do not sell this data, and we do not share it with anyone else, except Google, which hosts Sign-In, the Sheet, Drive and e-mail.</p>

      <h2>How long we keep it</h2>
      <p>We keep the registration record and the PDF for the academic year they belong to, and longer if the university still needs them for academic records. You can download your own form at any time from this site while you are signed in.</p>

      <h2>Your choices</h2>
      <p>Signing in is required to register. If a detail on your form is wrong after you submit, write to the Dean office at <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> — they can correct or re-open it. To ask what we hold about you, or to ask for a correction, use the same address.</p>

      <h2 id="terms">Terms of use</h2>
      <ul>
        <li>Use this site only with your own <b>@rguktong.ac.in</b> account, and only to complete or check a genuine semester registration.</li>
        <li>The subjects you tick, and the declaration you accept, are the official record of your registration. Print the form, sign it and hand the hard copy to your HoD office as instructed.</li>
        <li>Do not try to register for another person, or to change someone else's record.</li>
      </ul>

      <h2>Contact</h2>
      <p>Office of the Dean of Academics, RGUKT Ongole<br />
        Santhanuthalapadu (V&amp;M), Prakasam District, Andhra Pradesh - 523225<br />
        E-mail: <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a><br />
        University website: <a href="https://www.rguktong.ac.in" target="_blank" rel="noreferrer">rguktong.ac.in</a>
      </p>
    </article>
  );
}
