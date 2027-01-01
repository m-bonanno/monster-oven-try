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
