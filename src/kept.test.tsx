import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StrictMode } from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { App } from './app.tsx';

const unreadable = {
  it: 'Gli appuntamenti salvati non si possono leggere: per ora non se ne possono aggiungere.',
  en: 'The saved appointments cannot be read, so none can be added for now.',
};
const unsaved = 'Gli ultimi appuntamenti non sono stati salvati: si perdono se chiudi la pagina.';

beforeEach(() => {
  localStorage.clear();
  vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['it-IT']);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

/** The page as it is opened: with nothing but what the browser has kept. */
function open() {
  cleanup();
  render(
    <StrictMode>
      <App appointments={[]} />
    </StrictMode>,
  );
}

const listed = () => screen.queryAllByRole('listitem').map((item) => item.textContent);

async function add(what: string, day: string, time: string) {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText('Cosa'), what);
  await user.type(screen.getByLabelText('Giorno'), day);
  await user.type(screen.getByLabelText('Ora'), time);
  await user.click(screen.getByRole('button', { name: 'Aggiungi' }));
}

/** Tries to add, whether the page takes the form away or only stops it. */
async function tryToAdd() {
  if (screen.queryByRole('button', { name: 'Aggiungi' })) {
    await add('Call', '2027-02-02', '10:00');
  }
}

const dentist = 'Dentistlunedì 1 febbraio 2027, 09:30';
const lunch = 'Lunchlunedì 1 febbraio 2027, 13:00';
const call = 'Callmartedì 2 febbraio 2027, 10:00';

it('has what was added when the page is opened again, every time', async () => {
  open();
  await add('Lunch', '2027-02-01', '13:00');

  open();
  expect(listed()).toEqual([lunch]);
  await add('Dentist', '2027-02-01', '09:30');

  open();
  expect(listed()).toEqual([dentist, lunch]);
  expect(screen.queryByText(unreadable.it)).toBeNull();
});

const noDay = '[{"title":"Dentist","day":"2027-13-01","time":"09:30"}]';

it.each(['not JSON', '', 'null', '{}', '[null]', '[{"title":"Dentist"}]', noDay])(
  'says that it cannot read %j, adds nothing and leaves it as it is',
  async (kept) => {
    open();
    await add('Dentist', '2027-02-01', '09:30');
    expect(localStorage.length).toBeGreaterThan(0);
    for (const key of Object.keys(localStorage)) localStorage.setItem(key, kept);
    const before = { ...localStorage };

    open();
    expect(screen.getByText(unreadable.it)).toBeTruthy();
    // It does not say that there are none, as it cannot know.
    expect(screen.queryByText('Non hai ancora appuntamenti.')).toBeNull();
    await tryToAdd();
    expect(listed()).toEqual([]);
    expect({ ...localStorage }).toEqual(before);

    await userEvent.setup().click(screen.getByRole('button', { name: 'English' }));
    expect(screen.getByText(unreadable.en)).toBeTruthy();
  },
);

it('says that it cannot read when the browser refuses, and adds nothing', async () => {
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
    throw new DOMException('Refused', 'SecurityError');
  });
  const keeping = vi.spyOn(Storage.prototype, 'setItem');

  open();
  expect(screen.getByText(unreadable.it)).toBeTruthy();
  await tryToAdd();
  expect(listed()).toEqual([]);
  expect(keeping).not.toHaveBeenCalled();
});

it('keeps what another tab has added since the page was opened', async () => {
  open();
  await add('Lunch', '2027-02-01', '13:00');
  const [key = ''] = Object.keys(localStorage);
  const other = { title: 'Dentist', day: '2027-02-01', time: '09:30' };
  const own = { title: 'Lunch', day: '2027-02-01', time: '13:00' };
  localStorage.setItem(key, JSON.stringify([own, other]));
  await add('Call', '2027-02-02', '10:00');

  open();
  expect(listed()).toEqual([dentist, lunch, call]);
});

it('writes nothing over what can no longer be read since the page was opened', async () => {
  open();
  await add('Lunch', '2027-02-01', '13:00');
  const [key = ''] = Object.keys(localStorage);
  localStorage.setItem(key, 'not JSON');
  await add('Call', '2027-02-02', '10:00');
  expect(screen.getByText(unreadable.it)).toBeTruthy();
  expect(localStorage.getItem(key)).toBe('not JSON');
});

it('says what the browser did not save, and has it until it can be saved', async () => {
  open();
  await add('Lunch', '2027-02-01', '13:00');
  expect(screen.queryByText(unsaved)).toBeNull();
  const full = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException('Full', 'QuotaExceededError');
  });
  await add('Dentist', '2027-02-01', '09:30');
  expect(screen.getByText(unsaved)).toBeTruthy();
  await add('Call', '2027-02-02', '10:00');
  expect(listed()).toEqual([dentist, lunch, call]);

  full.mockRestore();
  await add('Train', '2027-02-03', '18:15');
  expect(screen.queryByText(unsaved)).toBeNull();
  open();
  expect(listed()).toEqual([dentist, lunch, call, 'Trainmercoledì 3 febbraio 2027, 18:15']);
});

/** Presses the button that deletes that one, and says yes. */
async function remove(what: string) {
  const user = userEvent.setup();
  await user.click(screen.getByRole('button', { name: new RegExp(`^Elimina ${what},`) }));
  await user.click(await screen.findByRole('button', { name: 'Elimina' }));
}

it('does not bring back what another tab has deleted, even when that was all', async () => {
  open();
  await add('Lunch', '2027-02-01', '13:00');
  const [key = ''] = Object.keys(localStorage);
  localStorage.setItem(key, '[]');
  await add('Call', '2027-02-02', '10:00');
  expect(listed()).toEqual([call]);
});

it('keeps in the list what the browser does not delete, and says so', async () => {
  const notDeleted = 'L’appuntamento non è stato eliminato: il browser non lo permette.';
  open();
  await add('Lunch', '2027-02-01', '13:00');
  const full = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException('Full', 'QuotaExceededError');
  });
  await remove('Lunch');
  expect(await screen.findByText(notDeleted)).toBeTruthy();
  expect(listed()).toEqual([lunch]);

  full.mockRestore();
  await remove('Lunch');
  expect(listed()).toEqual([]);
  expect(screen.queryByText(notDeleted)).toBeNull();
});

it('deletes what the browser never saved, even while it saves nothing', async () => {
  open();
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException('Full', 'QuotaExceededError');
  });
  await add('Lunch', '2027-02-01', '13:00');
  await remove('Lunch');
  expect(listed()).toEqual([]);
  expect(screen.queryByText(unsaved)).toBeNull();
});

it('deletes nothing over what can no longer be read', async () => {
  open();
  await add('Lunch', '2027-02-01', '13:00');
  const [key = ''] = Object.keys(localStorage);
  localStorage.setItem(key, 'not JSON');
  await remove('Lunch');
  expect(await screen.findByText(unreadable.it)).toBeTruthy();
  expect(localStorage.getItem(key)).toBe('not JSON');
});

it('deletes a saved one when there is no room for those not saved, and still has them', async () => {
  open();
  await add('Lunch', '2027-02-01', '13:00');
  const setItem = Reflect.get(Storage.prototype, 'setItem');
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, key, value) {
    if (value.includes('Call')) throw new DOMException('Full', 'QuotaExceededError');
    setItem.call(this, key, value);
  });
  await add('Call', '2027-02-02', '10:00');
  await remove('Lunch');
  await waitFor(() => {
    expect(listed()).toEqual([call]);
  });
  expect(screen.getByText(unsaved)).toBeTruthy();
  open();
  expect(listed()).toEqual([]);
});

it('no longer says that it did not delete once another is added', async () => {
  open();
  await add('Lunch', '2027-02-01', '13:00');
  const full = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException('Full', 'QuotaExceededError');
  });
  await remove('Lunch');
  expect(await screen.findByText(/non è stato eliminato/)).toBeTruthy();
  full.mockRestore();
  await add('Call', '2027-02-02', '10:00');
  expect(screen.queryByText(/non è stato eliminato/)).toBeNull();
});
