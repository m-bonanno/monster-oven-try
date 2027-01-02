import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { App } from './app.tsx';

const dentist = { title: 'Dentist', day: '2027-02-01', time: '09:30' };
const lunch = { title: 'Lunch', day: '2027-02-01', time: '13:00' };

const deleteDentist = 'Elimina Dentist, lunedì 1 febbraio 2027, 09:30';
const deleteLunch = 'Elimina Lunch, lunedì 1 febbraio 2027, 13:00';

beforeEach(() => {
  localStorage.clear();
  vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['it-IT']);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const button = (name: string) => screen.getByRole('button', { name });

/** The titles in the list, also while the question keeps the rest of the page out of reach. */
const listed = () =>
  screen
    .queryAllByRole('listitem', { hidden: true })
    .map((item) => ['Dentist', 'Lunch', 'Call'].find((title) => item.textContent.includes(title)));

const question = () => screen.queryByRole('alertdialog') ?? screen.queryByRole('dialog');

async function asked(): Promise<HTMLElement> {
  return waitFor(() => {
    const shown = question();
    if (!shown) throw new Error('The page does not ask');
    return shown;
  });
}

async function answer(what: 'Elimina' | 'Annulla') {
  const shown = await asked();
  await userEvent.setup().click(within(shown).getByRole('button', { name: what }));
  await waitFor(() => {
    expect(question()).toBeNull();
  });
}

it('has for each appointment a button that deletes it, with a name that says which one', () => {
  render(<App appointments={[lunch, dentist]} />);
  const [first, second] = screen.getAllByRole('listitem');
  if (!first || !second) throw new Error('Two appointments are expected');
  expect(within(first).getByRole('button', { name: deleteDentist })).toBeTruthy();
  expect(within(second).getByRole('button', { name: deleteLunch })).toBeTruthy();
});

it('asks before it deletes, saying which one, and deletes nothing yet', async () => {
  render(<App appointments={[dentist, lunch]} />);
  expect(question()).toBeNull();
  await userEvent.setup().click(button(deleteDentist));
  const shown = await asked();
  expect(shown.textContent).toContain('Dentist');
  expect(shown.textContent).toContain('lunedì 1 febbraio 2027');
  expect(shown.textContent).toContain('09:30');
  expect(listed()).toEqual(['Dentist', 'Lunch']);
});

it('deletes that one alone once the answer is yes, without asking again', async () => {
  render(<App appointments={[dentist, lunch]} />);
  await userEvent.setup().click(button(deleteDentist));
  await answer('Elimina');
  expect(listed()).toEqual(['Lunch']);
});

it('deletes nothing when the answer is no', async () => {
  render(<App appointments={[dentist, lunch]} />);
  await userEvent.setup().click(button(deleteDentist));
  await answer('Annulla');
  expect(listed()).toEqual(['Dentist', 'Lunch']);
});

it('deletes only one of two that are the same', async () => {
  render(<App appointments={[dentist, { ...dentist }]} />);
  const [first] = screen.getAllByRole('button', { name: deleteDentist });
  if (!first) throw new Error('A button to delete is expected');
  await userEvent.setup().click(first);
  await answer('Elimina');
  expect(listed()).toEqual(['Dentist']);
});

it('does not have what was deleted when the page is opened again', async () => {
  localStorage.setItem('appointments', JSON.stringify([dentist, lunch]));
  render(<App appointments={[]} />);
  await userEvent.setup().click(button(deleteDentist));
  await answer('Elimina');

  cleanup();
  render(<App appointments={[]} />);
  expect(listed()).toEqual(['Lunch']);

  await userEvent.setup().click(button(deleteLunch));
  await answer('Elimina');
  cleanup();
  render(<App appointments={[]} />);
  expect(listed()).toEqual([]);
  expect(screen.getByText('Non hai ancora appuntamenti.')).toBeTruthy();
});

it('keeps what another tab has added since the page was opened', async () => {
  localStorage.setItem('appointments', JSON.stringify([dentist, lunch]));
  render(<App appointments={[]} />);
  const call = { title: 'Call', day: '2027-02-02', time: '10:00' };
  localStorage.setItem('appointments', JSON.stringify([dentist, lunch, call]));

  await userEvent.setup().click(button(deleteDentist));
  await answer('Elimina');
  expect(listed()).toEqual(['Lunch', 'Call']);
  cleanup();
  render(<App appointments={[]} />);
  expect(listed()).toEqual(['Lunch', 'Call']);
});

it('names the button and asks in English when the page is in English', async () => {
  vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['en-GB']);
  render(<App appointments={[dentist]} />);
  const user = userEvent.setup();
  await user.click(button('Delete Dentist, Monday 1 February 2027, 09:30'));
  const shown = await asked();
  expect(within(shown).getByRole('button', { name: 'Cancel' })).toBeTruthy();
  await user.click(within(shown).getByRole('button', { name: 'Delete' }));
  await waitFor(() => {
    expect(listed()).toEqual([]);
  });
});

it('moves the focus to what it says of the list once the button is gone', async () => {
  render(<App appointments={[dentist, lunch]} />);
  await userEvent.setup().click(button(deleteDentist));
  await answer('Annulla');
  expect(document.activeElement).toBe(button(deleteDentist));

  await userEvent.setup().click(button(deleteDentist));
  await answer('Elimina');
  await waitFor(() => {
    expect(document.activeElement).toBe(screen.getByText('1 appuntamento'));
  });
  await userEvent.setup().click(button(deleteLunch));
  await answer('Elimina');
  await waitFor(() => {
    expect(document.activeElement).toBe(screen.getByText('Non hai ancora appuntamenti.'));
  });
});

it('deletes one alone when yes is pressed twice while the question closes', async () => {
  render(<App appointments={[dentist, { ...dentist }, { ...dentist }]} />);
  const [first] = screen.getAllByRole('button', { name: deleteDentist });
  if (!first) throw new Error('A button to delete is expected');
  await userEvent.setup().click(first);
  // As long as this runs, the question does not go away.
  let close = () => {};
  const running = new Promise<void>((resolve) => (close = resolve));
  const shown = await asked();
  shown.getAnimations = () => [{ finished: running, pending: false, playState: 'running' } as never];
  const yes = within(shown).getByRole('button', { name: 'Elimina' });
  fireEvent.click(yes);
  expect(yes.isConnected).toBe(true);
  fireEvent.click(yes);
  close();
  expect(listed()).toEqual(['Dentist', 'Dentist']);
});
