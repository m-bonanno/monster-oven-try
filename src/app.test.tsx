import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { App } from './app.tsx';

beforeEach(() => {
  // What one test adds is not there for the next.
  localStorage.clear();
  vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['it-IT']);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

it('says that there are no appointments yet', () => {
  render(<App appointments={[]} />);
  expect(screen.getByText('Non hai ancora appuntamenti.')).toBeTruthy();
});

it('shows the appointments, the earliest first', () => {
  render(
    <App
      appointments={[
        { title: 'Lunch', day: '2027-02-01', time: '13:00' },
        { title: 'Dentist', day: '2027-02-01', time: '09:30' },
      ]}
    />,
  );
  const shown = screen.getAllByRole('listitem').map((item) => item.textContent);
  expect(shown).toEqual([
    'Dentistlunedì 1 febbraio 2027, 09:30',
    'Lunchlunedì 1 febbraio 2027, 13:00',
  ]);
});

it.each([
  [1, '1 appuntamento'],
  [2, '2 appuntamenti'],
])('says how many there are: %i', (many, said) => {
  const appointments = ['09:30', '13:00']
    .slice(0, many)
    .map((time) => ({ title: 'Dentist', day: '2027-02-01', time }));
  render(<App appointments={appointments} />);
  expect(screen.getByText(said)).toBeTruthy();
});

it('says of two appointments at the same day and time that they are, and of no other', () => {
  render(
    <App
      appointments={[
        { title: 'Dentist', day: '2027-02-01', time: '09:30' },
        { title: 'Call', day: '2027-02-01', time: '09:30' },
        { title: 'Lunch', day: '2027-02-01', time: '13:00' },
        { title: 'Train', day: '2027-02-02', time: '09:30' },
      ]}
    />,
  );
  const saying = screen
    .getAllByRole('listitem')
    .map((item) => item.textContent.includes('Alla stessa ora di un altro appuntamento'));
  expect(saying).toEqual([true, true, false, false]);
});

const field = (label: string) => screen.getByLabelText<HTMLInputElement>(label);
const addButton = () => screen.getByRole('button', { name: 'Aggiungi' });
const listed = () => screen.queryAllByRole('listitem').map((item) => item.textContent);
const written = () => ['Cosa', 'Giorno', 'Ora'].map((label) => field(label).value);

const missing = ['Manca cosa', 'Manca il giorno', 'Manca l’ora'];
const said = () => missing.filter((words) => screen.queryByText(words));

async function add(what: string, day: string, time: string) {
  const user = userEvent.setup();
  if (what) await user.type(field('Cosa'), what);
  if (day) await user.type(field('Giorno'), day);
  if (time) await user.type(field('Ora'), time);
  await user.click(addButton());
}

it('has the fields of what, day and time, and the button to add, above the list', () => {
  render(<App appointments={[{ title: 'Lunch', day: '2027-02-01', time: '13:00' }]} />);
  expect(field('Giorno').type).toBe('date');
  expect(field('Ora').type).toBe('time');
  const list = screen.getByRole('list');
  for (const control of [field('Cosa'), field('Giorno'), field('Ora'), addButton()]) {
    expect(control.compareDocumentPosition(list) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  }
});

it('puts what is added in its place by day and time, and empties the fields', async () => {
  render(
    <App
      appointments={[
        { title: 'Train', day: '2027-01-31', time: '18:15' },
        { title: 'Lunch', day: '2027-02-01', time: '13:00' },
      ]}
    />,
  );
  await add('Dentist', '2027-02-01', '09:30');
  expect(listed()).toEqual([
    'Traindomenica 31 gennaio 2027, 18:15',
    'Dentistlunedì 1 febbraio 2027, 09:30',
    'Lunchlunedì 1 febbraio 2027, 13:00',
  ]);
  expect(written()).toEqual(['', '', '']);
});

it.each([
  ['what', '', '2027-02-01', '09:30', 'Manca cosa'],
  ['what but spaces', '   ', '2027-02-01', '09:30', 'Manca cosa'],
  ['the day', 'Dentist', '', '09:30', 'Manca il giorno'],
  ['the time', 'Dentist', '2027-02-01', '', 'Manca l’ora'],
])('adds nothing without %s, and says so', async (_, what, day, time, words) => {
  render(<App appointments={[]} />);
  await add(what, day, time);
  expect(listed()).toEqual([]);
  expect(said()).toEqual([words]);
  // What was written stays, to be completed.
  expect(written()).toEqual([what, day, time]);
});

it('says each one that is missing, and no more once the appointment is added', async () => {
  render(<App appointments={[]} />);
  await add('', '', '');
  expect(listed()).toEqual([]);
  expect(said()).toEqual(missing);
  await add('Dentist', '2027-02-01', '09:30');
  expect(said()).toEqual([]);
  expect(listed()).toEqual(['Dentistlunedì 1 febbraio 2027, 09:30']);
});

it('takes no day with a year of five digits, and stays as it is', async () => {
  render(<App appointments={[{ title: 'Lunch', day: '2027-02-01', time: '13:00' }]} />);
  fireEvent.change(field('Giorno'), { target: { value: '12027-02-01' } });
  await add('Dentist', '', '09:30');
  expect(said()).toEqual(['Manca il giorno']);
  expect(listed()).toEqual(['Lunchlunedì 1 febbraio 2027, 13:00']);
});

it('goes to the first field that is missing', async () => {
  render(<App appointments={[]} />);
  await add('Dentist', '', '');
  expect(document.activeElement).toBe(field('Giorno'));
});

it('takes the same appointment twice, without the spaces around it', async () => {
  const complaint = vi.spyOn(console, 'error');
  render(<App appointments={[]} />);
  await add(' Dentist ', '2027-02-01', '09:30');
  await add('Dentist', '2027-02-01', '09:30');
  const one = 'Dentistlunedì 1 febbraio 2027, 09:30Alla stessa ora di un altro appuntamento';
  expect(listed()).toEqual([one, one]);
  // React complains of two with the same key.
  expect(complaint).not.toHaveBeenCalled();
});
