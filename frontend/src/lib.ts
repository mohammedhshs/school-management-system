import { useCallback, useEffect, useRef, useState, type DependencyList } from 'react';
import type { AttendanceStatus, Gender, Role } from './api';

export const ROLE_LABELS: Record<Role, string> = {
  Admin: 'مدير النظام',
  Teacher: 'معلم',
  Student: 'طالب'
};

export const GENDER_LABELS: Record<Gender, string> = {
  Male: 'ذكر',
  Female: 'أنثى'
};

export const STATUS_LABELS: Record<AttendanceStatus, string> = {
  Present: 'حاضر',
  Absent: 'غائب',
  Late: 'متأخر',
  Excused: 'بعذر'
};

export const STATUSES = Object.keys(STATUS_LABELS) as AttendanceStatus[];

const LOCALE = 'ar-JO-u-nu-latn';

// Date-only API values are parsed as local dates so they can't shift a day across time zones.
function toDate(iso: string) {
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function formatDate(iso: string) {
  return new Intl.DateTimeFormat(LOCALE, { day: 'numeric', month: 'long', year: 'numeric' }).format(toDate(iso));
}

export function formatShortDate(iso: string) {
  return new Intl.DateTimeFormat(LOCALE, { day: 'numeric', month: 'short' }).format(toDate(iso));
}

export function todayIso() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

export function isWeekend(iso: string) {
  const day = toDate(iso).getDay();
  return day === 5 || day === 6;
}

const FIRST_STRONG_ISOLATE = String.fromCodePoint(0x2068);
const POP_ISOLATE = String.fromCodePoint(0x2069);

// Names like "7-A" start with a digit, which an RTL line would otherwise reorder into "A-7".
// <option> and plain strings can't hold <bdi>, so the text carries its own isolate.
export function isolate(text: string) {
  return `${FIRST_STRONG_ISOLATE}${text}${POP_ISOLATE}`;
}

export function blank(value: string) {
  const trimmed = value.trim();
  return trimmed === '' ? null : trimmed;
}

export function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'حدث خطأ غير متوقع. حاول مرة أخرى.';
}

export function useLoad<T>(load: () => Promise<T>, deps: DependencyList) {
  const [state, setState] = useState<{ data?: T; error?: string; loading: boolean }>({ loading: true });
  const latest = useRef(0);

  const reload = useCallback(async () => {
    const id = ++latest.current;
    setState((current) => ({ ...current, loading: true }));
    try {
      const data = await load();
      if (id === latest.current) {
        setState({ data, loading: false });
      }
    } catch (error) {
      if (id === latest.current) {
        setState({ error: errorMessage(error), loading: false });
      }
    }
    // The caller's deps decide when `load` changes, exactly like useEffect.
  }, deps);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { ...state, reload };
}
