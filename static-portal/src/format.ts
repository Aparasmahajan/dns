import type { AccessLevel, ChangeRequest, CrStatus, MappingType, Me, Operation, RecordType, Snapshot } from './types';

export const isAdmin = (me: Me) => me.level === 'ADMIN';
export const isAuditor = (me: Me) => me.level === 'AUDITOR';
/** The Administration screens: the Admin uses them, the Auditor only views them. */
export const canViewAdministration = (me: Me) => isAdmin(me) || isAuditor(me);
export const isChecker = (me: Me) => me.level === 'CHECKER' || me.level === 'ADMIN';
export const canWrite = (me: Me) => me.level === 'WRITE' || isChecker(me);

export function levelLabel(level: AccessLevel): string {
  switch (level) {
    case 'READ':
      return 'Read only';
    case 'WRITE':
      return 'Read + Write';
    case 'CHECKER':
      return 'Checker';
    case 'ADMIN':
      return 'Admin';
    case 'AUDITOR':
      return 'Auditor';
    default:
      return 'No access';
  }
}

export const mappingLabel: Record<MappingType, string> = {
  SINGLE: 'One-to-one',
  MULTI: 'One-to-many',
  PTR: 'PTR',
};

export interface RecordTypeInfo {
  type: RecordType;
  title: string;
  desc: string;
  /** Label and placeholder for the value inputs of CNAME / MX / TXT / NS / SRV. */
  valueLabel?: string;
  placeholder?: string;
  domainPlaceholder?: string;
}

export const RECORD_TYPES: RecordTypeInfo[] = [
  { type: 'A', title: 'A', desc: 'Domain → IPv4 address(es)' },
  { type: 'AAAA', title: 'AAAA', desc: 'Domain → IPv6 address(es)' },
  { type: 'CNAME', title: 'CNAME', desc: 'Alias → one target name', valueLabel: 'Target name', placeholder: 'app.bank.example', domainPlaceholder: 'www.app.bank.example' },
  { type: 'MX', title: 'MX', desc: 'Mail servers for a domain', valueLabel: 'Preference and mail server', placeholder: '10 mail1.bank.example', domainPlaceholder: 'bank.example' },
  { type: 'TXT', title: 'TXT', desc: 'Text (SPF, DMARC, verification)', valueLabel: 'Text (max 255 characters each)', placeholder: 'v=spf1 mx -all', domainPlaceholder: 'bank.example or _dmarc.bank.example' },
  { type: 'NS', title: 'NS', desc: 'Name servers (delegation)', valueLabel: 'Name server', placeholder: 'ns1.bank.example', domainPlaceholder: 'sub.bank.example' },
  { type: 'SRV', title: 'SRV', desc: 'Service location', valueLabel: 'Priority weight port target', placeholder: '10 5 5060 sip1.bank.example', domainPlaceholder: '_sip._tcp.bank.example' },
  { type: 'PTR', title: 'PTR', desc: 'IPv4 / IPv6 address → domain' },
];

export const usesValues = (t: RecordType) => t !== 'A' && t !== 'AAAA' && t !== 'PTR';

/** What a record points to, as a list: addresses, the PTR target, or the type's values. */
export function pointsTo(r: { recordType?: RecordType; ips?: string[]; values?: string[]; domain?: string }): string[] {
  if (r.recordType === 'PTR') return r.domain ? [r.domain] : [];
  if (r.recordType && usesValues(r.recordType)) return r.values ?? [];
  return r.ips ?? [];
}

export function typeLabel(s: Pick<Snapshot, 'recordType' | 'mappingType'>): string | undefined {
  if (!s.recordType) return s.mappingType && mappingLabel[s.mappingType];
  if (s.recordType === 'A' || s.recordType === 'AAAA') return `${s.recordType} · ${s.mappingType ? mappingLabel[s.mappingType] : ''}`;
  return s.recordType;
}

export const operationLabel: Record<Operation, string> = {
  CREATE: 'Create',
  MODIFY: 'Modify',
  DELETE: 'Delete',
  ROLLBACK: 'Rollback',
};

/** "Modify app.bank.example" style label; a rollback names the version it restores. */
export function changeLabel(cr: Pick<ChangeRequest, 'operation' | 'targetVersion'>): string {
  return cr.operation === 'ROLLBACK' && cr.targetVersion ? `Rollback to v${cr.targetVersion}` : operationLabel[cr.operation];
}

export const statusLabel: Record<CrStatus, string> = {
  PENDING_APPROVAL: 'Pending approval',
  SCHEDULED: 'Scheduled',
  HELD: 'Held for Admin',
  APPLIED: 'Applied',
  REJECTED: 'Rejected',
  CANCELLED: 'Cancelled',
  FAILED: 'Failed',
};

export function fmtDateTime(iso?: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function timeAgo(iso?: string | null): string {
  if (!iso) return '—';
  const diff = Date.now() - new Date(iso).getTime();
  const minutes = Math.round(diff / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  if (days < 8) return `${days} d ago`;
  return fmtDateTime(iso);
}

export function initials(name: string): string {
  const parts = name.replace(/[._-]+/g, ' ').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function ptrNameFor(ip: string): string {
  if (ip.includes(':')) return IPV6_RE.test(ip.trim()) ? 'ip6.arpa name is worked out by the portal' : '';
  const parts = ip.trim().split('.');
  return parts.length === 4 && parts.every((p) => p !== '') ? `${[...parts].reverse().join('.')}.in-addr.arpa` : '';
}

export const DOMAIN_RE = /^(?=.{1,253}$)[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i;
/** Loose IPv6 check for the form; the server validates and normalises. */
export const IPV6_RE = /^(?=.*:)[0-9a-f:.]{2,45}$/i;
/** Domain that may start with underscore labels (TXT, SRV owners such as _dmarc or _sip._tcp). */
export const SERVICE_DOMAIN_RE = /^(?=.{1,253}$)(?:_[a-z0-9](?:[a-z0-9-]{0,60}[a-z0-9])?\.)*[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i;
export const IPV4_RE = /^(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}$/;

/** Toast text after a submit / approve. */
export function resultMessage(cr: ChangeRequest): { kind: 'success' | 'error' | 'info'; text: string } {
  if (cr.status === 'APPLIED') {
    return { kind: 'success', text: `${cr.number} applied${cr.direct ? ' directly' : ''}${cr.resultVersion ? ` · now v${cr.resultVersion}` : ''}.` };
  }
  if (cr.status === 'FAILED') return { kind: 'error', text: `${cr.number} failed: ${cr.errorMessage ?? 'see the request for details.'}` };
  if (cr.status === 'SCHEDULED') return { kind: 'success', text: `${cr.number} scheduled for ${fmtDateTime(cr.scheduledAt)}.` };
  if (cr.status === 'HELD') return { kind: 'info', text: `${cr.number} is held for the Admin: ${cr.errorMessage ?? ''}` };
  if (cr.status === 'PENDING_APPROVAL') {
    return {
      kind: 'info',
      text: cr.scheduledAt
        ? `${cr.number} sent to the Checkers. Once approved it runs at ${fmtDateTime(cr.scheduledAt)}.`
        : `${cr.number} sent to the Checkers for approval.`,
    };
  }
  return { kind: 'info', text: `${cr.number} is ${statusLabel[cr.status].toLowerCase()}.` };
}

const pad = (n: number) => String(n).padStart(2, '0');

/** Date -> value for <input type="datetime-local"> in the browser's time zone. */
export function toLocalInput(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Value of <input type="datetime-local"> -> ISO instant, or null when empty / invalid. */
export function fromLocalInput(value: string): string | null {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

/** Short time zone name of this browser, e.g. "IST". */
export function zoneName(): string {
  const part = new Intl.DateTimeFormat('en-IN', { timeZoneName: 'short' }).formatToParts(new Date()).find((p) => p.type === 'timeZoneName');
  return part?.value ?? 'local time';
}

/** "in 3 h", "in 2 d" for a future time. */
export function timeUntil(iso?: string | null): string {
  if (!iso) return '';
  const minutes = Math.round((new Date(iso).getTime() - Date.now()) / 60000);
  if (minutes <= 0) return 'due now';
  if (minutes < 60) return `in ${minutes} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 48) return `in ${hours} h`;
  return `in ${Math.round(hours / 24)} d`;
}
