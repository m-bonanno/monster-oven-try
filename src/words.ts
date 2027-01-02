import type { Appointment } from './appointments.ts';

export type Language = 'it' | 'en';

/** Every word of the page: one that a language misses fails the type check. */
interface Words {
  readonly title: string;
  readonly none: string;
  readonly sameTime: string;
  readonly what: string;
  readonly day: string;
  readonly time: string;
  readonly add: string;
  readonly missing: Readonly<Record<keyof Appointment, string>>;
  readonly many: (many: number) => string;
  readonly choice: string;
}

/** Each language by its own name, whatever the language of the page. */
export const names: Readonly<Record<Language, string>> = { it: 'Italiano', en: 'English' };

/** The page's own words. */
export const words: Readonly<Record<Language, Words>> = {
  it: {
    title: 'Agenda',
    none: 'Non hai ancora appuntamenti.',
    sameTime: 'Alla stessa ora di un altro appuntamento',
    what: 'Cosa',
    day: 'Giorno',
    time: 'Ora',
    add: 'Aggiungi',
    missing: { title: 'Manca cosa', day: 'Manca il giorno', time: 'Manca l’ora' },
    many: (many) => (many === 1 ? '1 appuntamento' : `${String(many)} appuntamenti`),
    choice: 'Lingua',
  },
  en: {
    title: 'Diary',
    none: 'You have no appointments yet.',
    sameTime: 'At the same time as another appointment',
    what: 'What',
    day: 'Day',
    time: 'Time',
    add: 'Add',
    missing: { title: '“What” is missing', day: 'The day is missing', time: 'The time is missing' },
    many: (many) => (many === 1 ? '1 appointment' : `${String(many)} appointments`),
    choice: 'Language',
  },
};
