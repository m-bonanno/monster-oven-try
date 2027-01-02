import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { App } from './app.tsx';

beforeEach(() => {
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
