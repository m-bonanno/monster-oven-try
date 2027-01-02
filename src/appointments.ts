import type { Language } from './words.ts';

export interface Appointment {
  readonly title: string;
  /** As 2027-01-31. */
  readonly day: string;
  /** As 09:30. */
  readonly time: string;
}

/** The last day that can be written: a longer year can be neither read nor put in order. */
export const lastDay = '9999-12-31';

/** What the appointment is still without; only spaces are nothing, and so is a longer year. */
export function missingIn(appointment: Appointment): readonly (keyof Appointment)[] {
  return (['title', 'day', 'time'] as const).filter(
    (part) =>
      !appointment[part].trim() || (part === 'day' && appointment.day.length > lastDay.length),
  );
}

/** The earliest first. */
export function inOrder(appointments: readonly Appointment[]): readonly Appointment[] {
  return appointments.toSorted((a, b) =>
    `${a.day} ${a.time}`.localeCompare(`${b.day} ${b.time}`),
  );
}

/** All but the first of those that are the same as the one that is gone. */
export function without(
  appointments: readonly Appointment[],
  gone: Appointment,
): readonly Appointment[] {
  const at = appointments.findIndex(
    (one) => one.title === gone.title && one.day === gone.day && one.time === gone.time,
  );
  return appointments.filter((_, index) => index !== at);
}

/** Whether another of the appointments has the same day and time. */
export function sharesTime(appointment: Appointment, all: readonly Appointment[]): boolean {
  return all.some(
    (other) =>
      other !== appointment && other.day === appointment.day && other.time === appointment.time,
  );
}

// The day is read and written in the same zone, so that no computer moves it.
const full = { dateStyle: 'full', timeZone: 'UTC' } as const;
const inWords: Readonly<Record<Language, Intl.DateTimeFormat>> = {
  it: new Intl.DateTimeFormat('it-IT', full),
  en: new Intl.DateTimeFormat('en-GB', full),
};

/** As "lunedì 1 febbraio 2027", or "Monday 1 February 2027". */
export function dayInWords(day: string, language: Language): string {
  // Some versions of the English format put a comma after the day of the week.
  return inWords[language].format(new Date(`${day}T00:00:00Z`)).replace(',', '');
}
