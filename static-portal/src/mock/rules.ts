/** Rules shared with the real portal (ported from the Spring Boot backend so both behave the same). */
import { badRequest } from './errors';
import type { MappingType, RecordType } from '../types';

// ---------------------------------------------------------------- small helpers

/** Like the backend's Maps.of: drops null / undefined values. */
export function m(o: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== null && v !== undefined));
}

export function clean(value: unknown, max: number): string | null {
  if (typeof value !== 'string' || !value.trim()) return null;
  const t = value.trim();
  return t.length > max ? t.slice(0, max) : t;
}

export const contains = (haystack: string | null | undefined, needle: string) => (haystack ?? '').toLowerCase().includes(needle.toLowerCase());

export interface Page<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export function paginate<T>(items: T[], rawPage: unknown, rawSize: unknown, defaultSize: number): Page<T> {
  const page = Math.max(0, Number.parseInt(String(rawPage ?? '0'), 10) || 0);
  const size = Math.min(200, Math.max(1, Number.parseInt(String(rawSize ?? defaultSize), 10) || defaultSize));
  return {
    content: items.slice(page * size, page * size + size),
    page,
    size,
    totalElements: items.length,
    totalPages: Math.ceil(items.length / size),
  };
}

// ---------------------------------------------------------------- versions (10 = v1.0, 11 = v1.1 ...)

export const FIRST_REVISION = 10;

export function formatVersion(revision: number | null | undefined): string | null {
  if (revision === null || revision === undefined) return null;
  return `${Math.floor(revision / 10)}.${revision % 10}`;
}

export function parseVersion(version: string | null | undefined): number | null {
  if (!version) return null;
  const v = version.trim().replace(/^[vV]/, '');
  if (!/^\d{1,6}\.\d$/.test(v)) return null;
  const [major, minor] = v.split('.');
  return Number(major) * 10 + Number(minor);
}

// ---------------------------------------------------------------- names

export const USERNAME_RE = /^[a-z0-9][a-z0-9._-]{2,63}$/;
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
/** F5 BIG-IP partition naming rule. */
export const PARTITION_RE = /^[A-Za-z][A-Za-z0-9_.-]{0,63}$/;

export const normalizeUsername = (u: unknown) => (typeof u === 'string' ? u.trim().toLowerCase() : '');

// ---------------------------------------------------------------- password policy (Bank IS policy placeholder)

export const PASSWORD_MIN_LENGTH = 12;

export function checkPassword(password: unknown, username: string | null): string {
  if (typeof password !== 'string') throw badRequest('Enter a new password.');
  const missing: string[] = [];
  if (password.length < PASSWORD_MIN_LENGTH) missing.push(`at least ${PASSWORD_MIN_LENGTH} characters`);
  if (!/[A-Z]/.test(password)) missing.push('an upper-case letter');
  if (!/[a-z]/.test(password)) missing.push('a lower-case letter');
  if (!/\d/.test(password)) missing.push('a digit');
  if (/^[\p{L}\p{N}]*$/u.test(password)) missing.push('a special character');
  if (missing.length) throw badRequest(`Password needs ${missing.join(', ')}.`);
  if (password.length > 128) throw badRequest('Password can be at most 128 characters.');
  if (username && password.toLowerCase().includes(username.toLowerCase())) throw badRequest('Password must not contain the username.');
  return password;
}

export function temporaryPassword(): string {
  const UPPER = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const LOWER = 'abcdefghijkmnopqrstuvwxyz';
  const DIGITS = '23456789';
  const SPECIAL = '!@#$%^&*-_=+?';
  const rnd = (n: number) => {
    const a = new Uint32Array(1);
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) crypto.getRandomValues(a);
    else a[0] = Math.floor(Math.random() * 2 ** 32);
    return a[0] % n;
  };
  const pick = (s: string) => s[rnd(s.length)];
  const chars = [pick(UPPER), pick(LOWER), pick(DIGITS), pick(SPECIAL)];
  const all = UPPER + LOWER + DIGITS + SPECIAL;
  while (chars.length < 16) chars.push(pick(all));
  for (let i = chars.length - 1; i > 0; i--) {
    const j = rnd(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}

// ---------------------------------------------------------------- DNS record validation (DnsValidator)
//
// Every record type: A, AAAA (one-to-one / one-to-many), PTR (IPv4 or IPv6), CNAME, MX, TXT, NS, SRV.
// Checks against the inventory (duplicates, CNAME exclusivity, zone apex, CNAME loops) are in changes.ts.

export const MIN_TTL = 60;
export const MAX_TTL = 86_400;
export const DEFAULT_TTL = 3_600;
const MAX_IPS = 32;
const MAX_VALUES = 32;
const MAX_NS = 13;
const MAX_TXT_LENGTH = 255;
const RECORD_TYPES: RecordType[] = ['A', 'AAAA', 'CNAME', 'MX', 'TXT', 'NS', 'SRV', 'PTR'];
const LABEL = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
/** TXT and SRV owners may start with underscore labels such as _dmarc or _sip._tcp. */
const SERVICE_LABEL = /^_[a-z0-9](?:[a-z0-9-]{0,60}[a-z0-9])?$/;
const IPV4 = /^(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}$/;
const IPV6_CHARS = /^[0-9a-fA-F:.]{2,45}$/;

/** A and AAAA: the owner name maps to one or more addresses. */
export const isAddress = (t: RecordType) => t === 'A' || t === 'AAAA';
/** Types stored in `values` rather than `ips`. */
export const usesValues = (t: RecordType) => !isAddress(t) && t !== 'PTR';

export interface RecordSpecInput {
  /** May be omitted by older clients: it is then A, or PTR for the PTR mapping. */
  recordType?: RecordType | null;
  mappingType?: MappingType | null;
  domain?: string;
  ips?: string[] | null;
  values?: string[] | null;
  ttl?: number | null;
}

/** A validated, normalised record definition. key: the owner name, or the address for PTR records. */
export interface DnsSpec {
  recordType: RecordType;
  mappingType: MappingType;
  domain: string;
  ips: string[];
  values: string[];
  ttl: number;
  key: string;
  ptrName: string | null;
}

export function validateSpec(input: RecordSpecInput | null | undefined): DnsSpec {
  if (!input || (!input.recordType && !input.mappingType)) throw badRequest('Choose a record type.');
  if (input.recordType && !RECORD_TYPES.includes(input.recordType)) throw badRequest('Choose a record type.');
  if (input.mappingType && !['SINGLE', 'MULTI', 'PTR'].includes(input.mappingType)) throw badRequest('The request is not valid.');
  const type: RecordType = input.recordType ?? (input.mappingType === 'PTR' ? 'PTR' : 'A');
  const errors: string[] = [];
  const ttl = input.ttl === null || input.ttl === undefined ? DEFAULT_TTL : Number(input.ttl);
  if (!Number.isInteger(ttl) || ttl < MIN_TTL || ttl > MAX_TTL) errors.push(`TTL must be between ${MIN_TTL} and ${MAX_TTL} seconds.`);

  const spec = isAddress(type) ? address(type, input, ttl, errors) : type === 'PTR' ? ptr(input, ttl, errors) : valued(type, input, ttl, errors);
  if (errors.length) throw badRequest(errors.join(' '));
  return spec;
}

const strings = (raw: unknown): string[] => (Array.isArray(raw) ? raw.filter((s): s is string => typeof s === 'string' && s.trim() !== '') : []);

// ---- A / AAAA

function address(type: RecordType, input: RecordSpecInput, ttl: number, errors: string[]): DnsSpec {
  let mapping: MappingType = input.mappingType ?? 'SINGLE';
  if (mapping === 'PTR') {
    errors.push(`Choose one-to-one or one-to-many for an ${type} record.`);
    mapping = 'SINGLE';
  }
  const family = type === 'AAAA' ? 'IPv6' : 'IP';
  const domain = hostName(input.domain, 'domain name', false, errors);
  const ips = addresses(input.ips, type === 'AAAA', errors);
  if (mapping === 'SINGLE' && ips.length !== 1) errors.push(`A one-to-one mapping needs exactly one ${family} address.`);
  else if (mapping === 'MULTI' && ips.length < 2) errors.push(`A one-to-many mapping needs at least two ${family} addresses.`);
  else if (ips.length > MAX_IPS) errors.push(`A record can have at most ${MAX_IPS} addresses.`);
  return { recordType: type, mappingType: mapping, domain, ips, values: [], ttl, key: domain, ptrName: null };
}

// ---- PTR (IPv4 or IPv6)

function ptr(input: RecordSpecInput, ttl: number, errors: string[]): DnsSpec {
  const target = hostName(input.domain, 'domain name the PTR record points to', false, errors);
  const raw = strings(input.ips);
  let ip: string | null = null;
  if (raw.length !== 1) errors.push('A PTR record needs exactly one IP address.');
  else {
    const text = raw[0].trim();
    ip = text.includes(':') ? ipv6(text, errors) : ipv4(text, errors);
  }
  return { recordType: 'PTR', mappingType: 'PTR', domain: target, ips: ip ? [ip] : [], values: [], ttl, key: ip ?? '', ptrName: ip ? reverseName(ip) : null };
}

// ---- CNAME, MX, TXT, NS, SRV

function valued(type: RecordType, input: RecordSpecInput, ttl: number, errors: string[]): DnsSpec {
  const serviceOwner = type === 'SRV' || type === 'TXT';
  const before = errors.length;
  const domain = hostName(input.domain, 'domain name', serviceOwner, errors);
  if (type === 'SRV' && errors.length === before) {
    const labels = domain.split('.');
    if (labels.length < 3 || !labels[0].startsWith('_') || !labels[1].startsWith('_')) {
      errors.push('An SRV record name starts with the service and protocol, for example _sip._tcp.bank.example.');
    }
  }
  const values: string[] = [];
  const seen = new Set<string>();
  for (const value of strings(input.values)) {
    let v: string | null;
    switch (type) {
      case 'CNAME':
        v = nonEmpty(hostName(value, 'CNAME target', false, errors));
        break;
      case 'NS':
        v = nonEmpty(hostName(value, 'name server', false, errors));
        break;
      case 'MX':
        v = mx(value, errors);
        break;
      case 'SRV':
        v = srv(value, errors);
        break;
      case 'TXT':
        v = txt(value, errors);
        break;
      default:
        v = value.trim();
    }
    if (v === null) continue;
    // MX: one entry per mail host; SRV: one per target and port; TXT: exact text
    const identity = type === 'MX' ? v.slice(v.indexOf(' ') + 1) : type === 'SRV' ? v.slice(v.indexOf(' ', v.indexOf(' ') + 1) + 1) : v;
    if (seen.has(identity)) errors.push(`'${value.trim()}' is listed more than once.`);
    else {
      seen.add(identity);
      values.push(v);
    }
  }
  if (type === 'CNAME') {
    if (values.length !== 1) errors.push('A CNAME record points to exactly one target name.');
    else if (values[0] === domain) errors.push('A CNAME record cannot point to itself.');
  } else if (type === 'NS') {
    if (!values.length) errors.push('Add at least one name server.');
    else if (values.length > MAX_NS) errors.push(`A name can have at most ${MAX_NS} name servers.`);
  } else if (!values.length) errors.push(`Add at least one ${type} value.`);
  else if (values.length > MAX_VALUES) errors.push(`A record can have at most ${MAX_VALUES} values.`);
  if (type !== 'TXT') values.sort(javaCompare);
  return { recordType: type, mappingType: values.length > 1 ? 'MULTI' : 'SINGLE', domain, ips: [], values, ttl, key: domain, ptrName: null };
}

/** String order as in Java's natural order (UTF-16 code units), not locale order. */
const javaCompare = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

/** "preference exchange", e.g. "10 mail.bank.example". */
function mx(raw: string, errors: string[]): string | null {
  const parts = raw.trim().split(/\s+/);
  if (parts.length !== 2) {
    errors.push(`'${raw.trim()}' is not a valid MX value. Use: preference mail-host, for example 10 mail.bank.example.`);
    return null;
  }
  const pref = numberOf(parts[0]);
  if (pref === null) {
    errors.push(`MX preference '${parts[0]}' must be a number from 0 to 65535.`);
    return null;
  }
  const host = nonEmpty(hostName(parts[1], 'mail host', false, errors));
  return host === null ? null : `${pref} ${host}`;
}

/** "priority weight port target", e.g. "10 5 5060 sip1.bank.example"; target "." means "service not offered". */
function srv(raw: string, errors: string[]): string | null {
  const parts = raw.trim().split(/\s+/);
  if (parts.length !== 4) {
    errors.push(`'${raw.trim()}' is not a valid SRV value. Use: priority weight port target, for example 10 5 5060 sip1.bank.example.`);
    return null;
  }
  const [priority, weight, port] = parts.slice(0, 3).map(numberOf);
  if (priority === null || weight === null || port === null) {
    errors.push(`SRV priority, weight and port must be numbers from 0 to 65535 ('${raw.trim()}').`);
    return null;
  }
  const target = parts[3] === '.' ? '.' : nonEmpty(hostName(parts[3], 'SRV target', false, errors));
  return target === null ? null : `${priority} ${weight} ${port} ${target}`;
}

/** One TXT string: printable ASCII, at most 255 characters (longer texts are split into several values). */
function txt(raw: string, errors: string[]): string | null {
  const v = raw.trim();
  if (v.length > MAX_TXT_LENGTH) {
    errors.push(`A TXT value can be at most ${MAX_TXT_LENGTH} characters. Split longer text into several values.`);
    return null;
  }
  if (!/^[\x20-\x7e]*$/.test(v)) {
    errors.push('A TXT value can contain printable ASCII characters only.');
    return null;
  }
  return v;
}

// ---- names and addresses

/** Normalises a host name (lower case, no trailing dot). With serviceLabels, leading labels may start with _ (_dmarc, _sip._tcp). */
function hostName(raw: unknown, what: string, serviceLabels: boolean, errors: string[]): string {
  if (typeof raw !== 'string' || !raw.trim()) {
    errors.push(`Enter a ${what}.`);
    return '';
  }
  let name = raw.trim().toLowerCase();
  if (name.endsWith('.')) name = name.slice(0, -1);
  if (name.length > 253) {
    errors.push(`A ${what} can be at most 253 characters.`);
    return '';
  }
  const labels = name.split('.');
  if (labels.length < 2) {
    errors.push(`Enter a fully qualified ${what}, for example app.bank.example ('${raw.trim()}').`);
    return '';
  }
  let leading = true;
  for (const label of labels) {
    const service: boolean = serviceLabels && leading && SERVICE_LABEL.test(label);
    if (!service && !LABEL.test(label)) {
      errors.push(`'${raw.trim()}' is not a valid ${what}. Use letters, digits and hyphens; each part is 1–63 characters and cannot start or end with a hyphen.`);
      return '';
    }
    leading = service;
  }
  if (/^\d+$/.test(labels[labels.length - 1])) {
    errors.push(`The last part of a ${what} cannot be only digits.`);
    return '';
  }
  return name;
}

const nonEmpty = (s: string | null) => (s ? s : null);

function addresses(raw: unknown, v6: boolean, errors: string[]): string[] {
  const seen = new Set<string>();
  for (const value of strings(raw)) {
    const text = value.trim();
    const ip = v6 ? ipv6(text, errors) : ipv4(text, errors);
    if (ip !== null) {
      if (seen.has(ip)) errors.push(`${ip} is listed more than once.`);
      seen.add(ip);
    }
  }
  const numeric = (ip: string) => ip.split('.').reduce((n, part) => n * 256 + Number(part), 0);
  return [...seen].sort(v6 ? (a, b) => javaCompare(ipv6Hex(a), ipv6Hex(b)) : (a, b) => numeric(a) - numeric(b));
}

function ipv4(ip: string, errors: string[]): string | null {
  if (!IPV4.test(ip)) {
    errors.push(`'${ip}' is not a valid IPv4 address.`);
    return null;
  }
  if (ip === '0.0.0.0' || ip === '255.255.255.255') {
    errors.push(`${ip} cannot be used as a record address.`);
    return null;
  }
  return ip;
}

/** Validates an IPv6 address and returns it in canonical form (RFC 5952: lower case, longest zero run as ::). */
function ipv6(text: string, errors: string[]): string | null {
  const groups = parseIpv6(text);
  if (!groups) {
    errors.push(`'${text}' is not a valid IPv6 address.`);
    return null;
  }
  if (groups.every((g) => g === 0)) {
    errors.push(':: cannot be used as a record address.');
    return null;
  }
  return canonicalIpv6(groups);
}

/** Eight 16-bit groups, or null when the text is not an IPv6 address. Accepts an embedded IPv4 tail. */
export function parseIpv6(text: string): number[] | null {
  if (!text || !IPV6_CHARS.test(text) || !text.includes(':')) return null;
  let s = text.toLowerCase();
  const lastColon = s.lastIndexOf(':');
  const last = s.slice(lastColon + 1);
  if (last.includes('.')) {
    // ::ffff:10.1.2.3 -> ::ffff:a01:203
    if (!IPV4.test(last)) return null;
    const o = last.split('.').map(Number);
    s = `${s.slice(0, lastColon + 1)}${(o[0] * 256 + o[1]).toString(16)}:${(o[2] * 256 + o[3]).toString(16)}`;
  }
  const dbl = s.indexOf('::');
  if (dbl >= 0 && s.indexOf('::', dbl + 1) >= 0) return null;
  const head: number[] = [];
  const back: number[] = [];
  if (dbl >= 0) {
    if (!groupsInto(s.slice(0, dbl), head) || !groupsInto(s.slice(dbl + 2), back)) return null;
    if (head.length + back.length > 7) return null;
  } else if (!groupsInto(s, head) || head.length !== 8) return null;
  const out = new Array<number>(8).fill(0);
  head.forEach((g, i) => (out[i] = g));
  back.forEach((g, i) => (out[8 - back.length + i] = g));
  return out;
}

function groupsInto(part: string, into: number[]): boolean {
  if (!part) return true;
  for (const g of part.split(':')) {
    if (!/^[0-9a-f]{1,4}$/.test(g)) return false;
    into.push(Number.parseInt(g, 16));
  }
  return true;
}

function canonicalIpv6(g: number[]): string {
  let bestStart = -1;
  let bestLen = 1;
  for (let i = 0; i < 8; ) {
    if (g[i] === 0) {
      let j = i;
      while (j < 8 && g[j] === 0) j++;
      if (j - i > bestLen) {
        bestStart = i;
        bestLen = j - i;
      }
      i = j;
    } else i++;
  }
  let sb = '';
  for (let i = 0; i < 8; i++) {
    if (i === bestStart) {
      sb += '::';
      i += bestLen - 1;
      continue;
    }
    if (sb.length > 0 && !sb.endsWith(':')) sb += ':';
    sb += g[i].toString(16);
  }
  return sb;
}

/** 32 hex digits, used for sorting and reverse names. */
function ipv6Hex(ip: string): string {
  return (parseIpv6(ip) ?? []).map((x) => x.toString(16).padStart(4, '0')).join('');
}

export function reverseName(ip: string): string {
  if (ip.includes(':')) return `${[...ipv6Hex(ip)].reverse().join('.')}.ip6.arpa`;
  const p = ip.split('.');
  return `${p[3]}.${p[2]}.${p[1]}.${p[0]}.in-addr.arpa`;
}

function numberOf(text: string): number | null {
  if (!/^\d{1,5}$/.test(text)) return null;
  const n = Number(text);
  return n > 65_535 ? null : n;
}

// ---- spec <-> snapshot map

export function specToMap(spec: DnsSpec): Record<string, unknown> {
  return m({
    recordType: spec.recordType,
    mappingType: spec.mappingType,
    domain: spec.domain,
    ips: [...spec.ips],
    values: [...spec.values],
    ttl: spec.ttl,
    ptrName: spec.ptrName,
  });
}

export function specFromMap(map: Record<string, unknown>): DnsSpec {
  const recordType = String(map.recordType) as RecordType;
  const mappingType = String(map.mappingType) as MappingType;
  const ips = Array.isArray(map.ips) ? map.ips.map(String) : [];
  const values = Array.isArray(map.values) ? map.values.map(String) : [];
  const domain = String(map.domain);
  return {
    recordType,
    mappingType,
    domain,
    ips,
    values,
    ttl: Number(map.ttl),
    key: recordType === 'PTR' ? ips[0] : domain,
    ptrName: map.ptrName ? String(map.ptrName) : null,
  };
}

const sameSet = (a: string[], b: string[]) => {
  const s = new Set(a);
  const t = new Set(b);
  return s.size === t.size && [...t].every((x) => s.has(x));
};

/** True when the spec would not change the record (order does not matter). */
export function sameAs(
  spec: DnsSpec,
  r: { recordType: RecordType; mappingType: MappingType; domain: string; ips: string[]; values?: string[]; ttl: number },
): boolean {
  return (
    spec.recordType === r.recordType &&
    spec.mappingType === r.mappingType &&
    spec.domain === r.domain &&
    sameSet(spec.ips, r.ips) &&
    sameSet(spec.values, r.values ?? []) &&
    spec.ttl === r.ttl
  );
}
