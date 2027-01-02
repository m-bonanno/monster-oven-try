import type { Appointment } from './appointments.ts';

const key = 'appointments';

function isAppointment(value: unknown): value is Appointment {
  if (typeof value !== 'object' || value === null) return false;
  const { title, day, time } = value as Partial<Record<keyof Appointment, unknown>>;
  return (
    typeof title === 'string' &&
    typeof day === 'string' &&
    typeof time === 'string' &&
    // A day that is none could not be said in words.
    !Number.isNaN(Date.parse(`${day}T00:00:00Z`))
  );
}

/** Those kept in this browser, null if nothing was ever kept; undefined if it cannot be read. */
export function keptAppointments(): readonly Appointment[] | null | undefined {
  try {
    const kept = localStorage.getItem(key);
    if (kept === null) return null;
    const read: unknown = JSON.parse(kept);
    return Array.isArray(read) && read.every(isAppointment) ? read : undefined;
  } catch {
    // The browser refuses the storage, or what is there is not JSON.
    return undefined;
  }
}

/** Whether the browser took them. */
export function keepAppointments(appointments: readonly Appointment[]): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(appointments));
    return true;
  } catch {
    // The browser refuses the storage, or it is full.
    return false;
  }
}
