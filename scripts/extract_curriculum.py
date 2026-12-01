#!/usr/bin/env python3
"""Rebuild src/data/curriculum.json from the department subject sheets (AY 2026-27, Semester 2).

The source workbooks are internal department files (timetables / workloads) and are NOT
committed to this public repository. Each sheet has its own layout, so every table is read
from an explicit cell range below; nothing is typed in by hand except the documented
interpretation notes. Usage:  python3 scripts/extract_curriculum.py <dir-with-subjects-1..5.xlsx>
"""
import json, re, sys, pathlib
import openpyxl

SRC = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'inputs')
OUT = pathlib.Path(__file__).resolve().parent.parent / 'src' / 'data' / 'curriculum.json'


def ws(n, sheet):
    return openpyxl.load_workbook(SRC / f'subjects-{n}.xlsx', data_only=True)[sheet]


def clean(s):
    return re.sub(r'\s+', ' ', str(s or '')).strip()


def code_of(s):
    s = clean(s).replace(' ', '')
    return s.upper()


def kind(name):
    n = name.lower()
    if re.search(r'\b(lab|laboratory)\b', n):
        return 'lab'
    if re.search(r'project|internship|community serv', n):
        return 'project'
    return 'theory'


def num(v):
    f = float(v)
    return int(f) if f.is_integer() else f


def subj(code, name, credits, offered=None):
    code, name = code_of(code), clean(name)
    s = {'code': code, 'name': name, 'credits': num(credits), 'type': kind(name)}
    if 'NPTEL' in (code + ' ' + name + ' ' + clean(offered)).upper():
        s['nptel'] = True
    if re.search(r'elective', name, re.I):
        s['elective'] = True
    if offered:
        s['offeredBy'] = clean(offered)
    return s


def rows(sheet, r1, r2, cols):
    """cols = (code_col, name_col, credit_col, offered_col|None) 1-based."""
    out = []
    for r in range(r1, r2 + 1):
        g = lambda c: sheet.cell(r, c).value if c else None
        if g(cols[1]) is None or g(cols[2]) is None:
            continue
        out.append(subj(g(cols[0]) or '', g(cols[1]), g(cols[2]), g(cols[3]) if len(cols) > 3 else None))
    return out


cur = {}
put = lambda year, dept, items: cur.setdefault(year, {}).setdefault(dept, items)

# subjects-3.xlsx: CSE & AIML (S.NO | COURSE CODE | COURSE TITLE | CREDIT | OFFERED BY)
s = ws(3, 'CSE&AIML_SUBJECTS AND WORKLOADS')
put('E2', 'CSE', rows(s, 4, 11, (2, 3, 4, 5)))
put('E3', 'CSE', rows(s, 17, 24, (2, 3, 4, 5)))
put('E4', 'CSE', rows(s, 30, 34, (2, 3, 4, 5)))   # sheet header reads "FOURTH YEAR ... (AIML)"; see NOTES
put('E2', 'AIML', rows(s, 41, 49, (2, 3, 4, 5)))

# subjects-4.xlsx: ECE (code | name | credits | offered by)
s = ws(4, 'ECE DEPT Workload')
put('E2', 'ECE', rows(s, 3, 11, (1, 2, 3, 4)))
put('E3', 'ECE', rows(s, 14, 21, (1, 2, 3, 4)))
put('E4', 'ECE', rows(s, 24, 27, (1, 2, 3, 4)))   # second "THIRD YEAR" header holds 42XX/Project-II rows => E4

# subjects-2.xlsx: Civil (S.NO | SUBJECT CODE | SUBJECT NAME | CREDITS | OFFERED BY DEPT)
s = ws(2, 'Sheet1')
put('E2', 'CIVIL', rows(s, 7, 14, (3, 4, 5, 6)))
put('E3', 'CIVIL', rows(s, 19, 26, (3, 4, 5, 6)))
put('E4', 'CIVIL', rows(s, 31, 35, (3, 4, 5, 6)))

# subjects-1.xlsx: Mechanical, "Subject details" (COURSE CODE col B, NAME col D, Year col G, Credits col H, Dept col L)
s = ws(1, 'Subject details')
for r in range(7, 27):
    y = clean(s.cell(r, 7).value)
    if y not in ('E2', 'E3', 'E4'):
        continue
    cur.setdefault(y, {}).setdefault('MECH', []).append(
        subj(s.cell(r, 2).value, s.cell(r, 4).value, s.cell(r, 8).value, s.cell(r, 12).value))
for y in ('E2', 'E3', 'E4'):  # sheet lists E4 first; keep theory -> lab -> project order like the others
    cur[y]['MECH'].sort(key=lambda x: {'theory': 0, 'lab': 1, 'project': 2}[x['type']])

# subjects-5.xlsx: EEE, "All Courses" (Course Name | Course Code | Year | Credits); codes missing there are
# taken from the "only EEE Courses" sheet of the same workbook (same course names).
allc, only = ws(5, 'All Courses'), ws(5, 'only EEE Courses')
codes = {clean(only.cell(r, 1).value).split(':')[-1].strip().lower(): clean(only.cell(r, 2).value)
         for r in range(5, 28) if only.cell(r, 1).value and only.cell(r, 2).value}
nptel_names = {clean(only.cell(r, 1).value).split(':')[-1].split('-NPTEL')[0].split('- NPTEL')[0].strip().rstrip(' /').lower()
               for r in range(5, 28) if 'NPTEL' in clean(only.cell(r, 1).value).upper()}
for r in list(range(5, 18)) + list(range(21, 33)):
    name, code, y, cr = allc.cell(r, 1).value, allc.cell(r, 2).value, clean(allc.cell(r, 3).value), allc.cell(r, 4).value
    if not name or y not in ('E2', 'E3', 'E4') or cr is None:
        continue
    name = clean(name).rstrip(' /')
    if not code:
        code = codes.get(name.split(':')[-1].strip().lower(), '')
    offered = 'ECE' if code_of(code).startswith('23EC') else ('S&H' if code_of(code)[2:4] in ('EG', 'HS') and 'Community' not in name else 'EEE')
    item = subj(code, name, cr, offered)
    if name.split(':')[-1].split('-NPTEL')[0].strip().rstrip(' /').lower() in nptel_names:
        item['nptel'] = True
    cur.setdefault(y, {}).setdefault('EEE', []).append(item)

# Unique, stable ids (several rows share placeholder codes like "NPTEL" or "23CE42XX")
for y, depts in cur.items():
    for d, items in depts.items():
        for i, it in enumerate(items, 1):
            it['id'] = f'{y}-{d}-{i:02d}'
            it.setdefault('code', '')
            if not it['code']:
                it['code'] = 'NPTEL' if it.get('nptel') else 'TBA'

# Department-requested changes (Dec 2026) that are not in the source workbooks yet.
OVERRIDES = {
    'E3-EEE-02': {'code': '23EEXX46', 'name': 'Elective-2: Measurement and Instrumentation'},  # was Non Conventional Energy Sources (23EE3205)
    'E3-EEE-04': {'name': 'Open Elective: Smart Grid'},  # Industry 4.0 / IIoT option dropped
}
REMOVED = {'E3-EEE-03'}  # Open Elective-1: The Joy of Computing using Python (keep in sync with RETIRED_SUBJECT_IDS in server.js)
for y, depts in cur.items():
    for d, items in depts.items():
        for it in items:
            it.update(OVERRIDES.get(it['id'], {}))
        depts[d] = [it for it in items if it['id'] not in REMOVED]

ordered = {y: {d: cur[y][d] for d in ['CSE', 'AIML', 'ECE', 'EEE', 'CIVIL', 'MECH'] if d in cur[y]} for y in ['E2', 'E3', 'E4']}
OUT.write_text(json.dumps(ordered, indent=2, ensure_ascii=False) + '\n')
for y, ds in ordered.items():
    for d, it in ds.items():
        print(y, d, len(it), 'subjects', sum(x['credits'] for x in it), 'credits')
