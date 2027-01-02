export interface Appointment {
  readonly title: string;
  /** As 2027-01-31. */
  readonly day: string;
  /** As 09:30. */
  readonly time: string;
}

/** The earliest first. */
export function inOrder(appointments: readonly Appointment[]): readonly Appointment[] {
  return appointments.toSorted((a, b) =>
    `${a.day} ${a.time}`.localeCompare(`${b.day} ${b.time}`),
  );
}

// The day is read and written in the same zone, so that no computer moves it.
const inWords = new Intl.DateTimeFormat('it-IT', { dateStyle: 'full', timeZone: 'UTC' });

/** As "lunedì 1 febbraio 2027". */
export function dayInWords(day: string): string {
  return inWords.format(new Date(`${day}T00:00:00Z`));
}
