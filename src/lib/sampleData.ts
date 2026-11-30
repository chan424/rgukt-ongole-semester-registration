// Deterministic SAMPLE data for preview mode only (fictional students, generated in the browser).
import curriculumJson from '../data/curriculum.json';
import { ACADEMIC, formatRegId, sumCredits, type Curriculum } from '../shared/core';
import type { RegistrationRecord, RosterRow } from './types';

const curriculum = curriculumJson as Curriculum;

function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}
const SURNAMES = ['BOLLA', 'PALLAPOTHU', 'KOMMINENI', 'GUNTUPALLI', 'MANNAVA', 'CHINTHALA', 'YARLAGADDA', 'POTHURI', 'SHAIK', 'VEMULA',
  'KANDULA', 'MOPARTHI', 'NALLURI', 'GOGINENI', 'BATTULA', 'DASARI', 'KATTA', 'MEDA', 'PONNURU', 'TUMMALA', 'ADDANKI', 'JONNALAGADDA',
  'KOLLI', 'SIRIGIRI', 'MUPPALLA', 'CHERUKURI', 'YELURI', 'GADDAM', 'PULI', 'NARRA'];
const GIVEN = ['SAI KIRAN', 'LAKSHMI PRASANNA', 'VENKATA SURESH', 'HARSHA VARDHAN', 'NAGA SRAVANI', 'MOHAN KRISHNA', 'DIVYA SRI', 'ARUN KUMAR',
  'BHAVANA', 'GOPI CHAND', 'SNEHA LATHA', 'RAMYA', 'PAVAN KALYAN', 'TEJASWINI', 'KARTHIK', 'SIVA PARVATHI', 'ABDUL RAHEEM', 'NANDINI',
  'YASWANTH', 'HEMA LATHA', 'CHARAN TEJA', 'MEGHANA', 'SRINIVAS', 'JYOTHI', 'MAHESH BABU', 'KAVYA', 'NIKHIL', 'SUREKHA', 'VAMSI', 'ANUSHA'];

const PLAN: Record<string, Record<string, number>> = {
  E2: { CSE: 90, AIML: 45, ECE: 90, EEE: 45, CIVIL: 45, MECH: 45 },
  E3: { CSE: 90, ECE: 90, EEE: 45, CIVIL: 45, MECH: 45 },
  E4: { CSE: 90, ECE: 90, EEE: 45, CIVIL: 45, MECH: 45 },
};
const BATCH: Record<string, number> = { E2: 23, E3: 22, E4: 21 };
/** ids reserved for the clickable demo students so they always start un-registered */
export const DEMO_RESERVED = ['O231042', 'O224417', 'O219983'];

export function sampleState(now = Date.now()): { regs: RegistrationRecord[]; roster: RosterRow[] } {
  const r = rng(20261130);
  const roster: RosterRow[] = [];
  const regs: RegistrationRecord[] = [];
  const seqs: Record<string, number> = {};
  for (const year of Object.keys(PLAN)) {
    for (const dept of Object.keys(PLAN[year])) {
      for (let i = 0; i < PLAN[year][dept]; i++) {
        let id = '';
        do id = `O${BATCH[year]}${String(1000 + Math.floor(r() * 8999))}`;
        while (DEMO_RESERVED.includes(id) || roster.some((x) => x.studentId === id));
        const name = `${SURNAMES[Math.floor(r() * SURNAMES.length)]} ${GIVEN[Math.floor(r() * GIVEN.length)]}`;
        roster.push({ studentId: id, name, year, dept });
        if (r() < 0.16) continue; // still pending
        const all = curriculum[year][dept];
        const subs = r() < 0.14 ? all.filter((s, k) => !(k === all.length - 1 || (s.elective && r() < 0.5))) : all;
        const key = `${dept}-${year}`;
        seqs[key] = (seqs[key] || 0) + 1;
        const daysAgo = Math.floor(Math.pow(r(), 0.85) * 9) + (r() < 0.06 ? 0 : 1);
        const created = new Date(now - daysAgo * 86400000 - Math.floor(r() * 8 * 3600000));
        regs.push({
          regId: formatRegId(dept, year, seqs[key]),
          termKey: ACADEMIC.termKey,
          createdAt: created.toISOString(),
          email: `${id.toLowerCase()}@rguktong.ac.in`,
          studentId: id,
          name,
          mobile: `${[9, 8, 7, 6][Math.floor(r() * 4)]}${String(Math.floor(r() * 1e9)).padStart(9, '0')}`,
          year,
          dept,
          subjects: subs.map((s) => ({ code: s.code, name: s.name, credits: s.credits })),
          totalCredits: sumCredits(subs),
          status: 'Registered',
          verifyCode: '',
          emailStatus: r() < 0.04 ? 'Queued (daily mail quota)' : 'Sent',
        });
      }
    }
  }
  regs.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  return { regs, roster };
}
