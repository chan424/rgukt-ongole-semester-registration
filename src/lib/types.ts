import type { Curriculum, Role, StudentIdentity, ACADEMIC } from '../shared/core';
import type { RegistrationRecord } from '../shared/pdf';

export type { RegistrationRecord };

export interface Settings {
  open: boolean;
  opensAt: string;
  closesAt: string;
  announcement: string;
  tone: 'info' | 'warn' | 'success' | string;
  isOpenNow?: boolean;
}
export interface Session {
  token: string;
  email: string;
  name: string;
  picture?: string;
  exp: number; // seconds
  demo?: boolean;
}
export interface Me {
  email: string;
  name: string;
  picture?: string;
  role: Role;
  depts: string[];
  settings: Settings;
  identity?: StudentIdentity;
  registration?: RegistrationRecord | null;
  /** Most recent Re-opened registration for this term, when there is no active one. Used to prefill the form. */
  priorRegistration?: RegistrationRecord | null;
  reason?: string;
}
export interface RosterRow {
  studentId: string;
  name: string;
  year: string;
  dept: string;
}
export interface AdminData {
  role: Role;
  depts: string[];
  regs: RegistrationRecord[];
  roster: RosterRow[];
  settings: Settings;
  curriculum: Curriculum;
  mailQuota?: number;
}
export interface AuditEntry {
  at: string;
  actor: string;
  action: string;
  regId: string;
  details: string;
}
export interface ConfigFeatures {
  /** When true, students may tick any active subject of their department, from E2, E3 or E4. */
  crossYearSubjects?: boolean;
}
export interface ConfigData {
  term: typeof ACADEMIC;
  settings: Settings;
  curriculum: Curriculum;
  features?: ConfigFeatures;
}
export interface PdfResult {
  fileName: string;
  pdfBase64?: string | null;
}
export interface Verification {
  valid: boolean;
  status?: string;
  regId?: string;
  studentId?: string;
  name?: string;
  year?: string;
  dept?: string;
  totalCredits?: number;
  subjects?: string[];
  createdAt?: string;
  updatedAt?: string;
}
export interface RegistrationPatch {
  name?: string;
  mobile?: string;
  dept?: string;
  subjectIds?: string[];
}

export class ApiError extends Error {
  code: string;
  fields?: Record<string, string> | null;
  constructor(code: string, message: string, fields?: Record<string, string> | null) {
    super(message);
    this.code = code;
    this.fields = fields;
  }
}

export interface Api {
  readonly mode: 'live' | 'preview';
  config(): Promise<ConfigData>;
  verify(regId: string, code: string): Promise<Verification>;
  me(s: Session): Promise<Me>;
  register(
    s: Session,
    r: { dept: string; name: string; mobile: string; subjectIds: string[]; declaration: boolean },
  ): Promise<{ registration: RegistrationRecord; pdfBase64?: string | null }>;
  myPdf(s: Session): Promise<PdfResult>;
  resendMine(s: Session): Promise<{ emailStatus: string }>;
  adminData(s: Session): Promise<AdminData>;
  adminPdf(s: Session, regId: string): Promise<PdfResult>;
  adminZip(s: Session, regIds: string[]): Promise<{ fileName: string; zipBase64: string }>;
  adminUpdate(s: Session, regId: string, patch: RegistrationPatch, resend: boolean): Promise<{ registration: RegistrationRecord }>;
  adminDelete(s: Session, regId: string, reason: string): Promise<{ deleted: string }>;
  adminReopen(s: Session, regId: string, reason: string): Promise<{ registration: RegistrationRecord }>;
  adminResend(s: Session, regId: string): Promise<{ emailStatus: string }>;
  adminSettings(s: Session, settings: Settings): Promise<{ settings: Settings }>;
  adminRoster(s: Session, rows: RosterRow[]): Promise<{ count: number }>;
  adminAudit(s: Session): Promise<{ entries: AuditEntry[] }>;
}
