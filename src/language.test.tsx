import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './app.tsx';

const dentist = { title: 'Dentist', day: '2027-02-01', time: '09:30' };
const lunch = { title: 'Pranzo con Anna', day: '2027-02-01', time: '13:00' };

beforeEach(() => {
  localStorage.clear();
  document.documentElement.lang = '';
  document.title = '';
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

function browserPrefers(...languages: string[]) {
  vi.spyOn(navigator, 'languages', 'get').mockReturnValue(languages);
  vi.spyOn(navigator, 'language', 'get').mockReturnValue(languages[0] ?? '');
}

/** One of the two of the choice, whether it is made of radios or of toggle buttons. */
function choice(name: 'Italiano' | 'English'): HTMLElement {
  return screen.queryByRole('radio', { name }) ?? screen.getByRole('button', { name });
}

function inUse(name: 'Italiano' | 'English'): boolean {
  const element = choice(name);
  return (
    element.getAttribute('aria-checked') === 'true' ||
    element.getAttribute('aria-pressed') === 'true' ||
    (element instanceof HTMLInputElement && element.checked)
  );
}

function expectPageIn(language: 'it' | 'en') {
  const title = language === 'it' ? 'Agenda' : 'Diary';
  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(title);
  expect(document.title).toBe(title);
  expect(document.documentElement.lang).toBe(language);
  expect(inUse('Italiano')).toBe(language === 'it');
  expect(inUse('English')).toBe(language === 'en');
}

describe('the first time', () => {
  it.each([
    [['it-IT'], 'it'],
    [['it-CH'], 'it'],
    [['en-US'], 'en'],
    [['fr-FR'], 'en'],
    [[], 'en'],
    [['fr-FR', 'it-CH', 'en-US'], 'it'],
    [['fr-FR', 'en-GB', 'it-IT'], 'en'],
  ] as const)('follows a browser that prefers %j', (languages, shown) => {
    browserPrefers(...languages);
    render(<App appointments={[]} />);
    expectPageIn(shown);
  });
});

it('has the choice at the top, before the rest of the page', () => {
  browserPrefers('it-IT');
  render(<App appointments={[]} />);
  const rest = screen.getByText('Non hai ancora appuntamenti.');
  for (const name of ['Italiano', 'English'] as const) {
    expect(choice(name).compareDocumentPosition(rest)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  }
});

it('changes the empty page at once, both ways', async () => {
  browserPrefers('it-IT');
  const user = userEvent.setup();
  render(<App appointments={[]} />);

  await user.click(choice('English'));
  expectPageIn('en');
  expect(screen.queryByText('Non hai ancora appuntamenti.')).toBeNull();
  expect(screen.getByText(/appointments/i)).toBeTruthy();

  await user.click(choice('Italiano'));
  expectPageIn('it');
  expect(screen.getByText('Non hai ancora appuntamenti.')).toBeTruthy();
});

it('stays as it is when the language in use is pressed', async () => {
  browserPrefers('it-IT');
  const user = userEvent.setup();
  render(<App appointments={[]} />);

  await user.click(choice('Italiano'));
  expectPageIn('it');
});

it.each([
  [[dentist], '1 appuntamento', '1 appointment'],
  [[dentist, lunch], '2 appuntamenti', '2 appointments'],
])('says how many there are in both languages', async (appointments, italian, english) => {
  browserPrefers('it-IT');
  const user = userEvent.setup();
  render(<App appointments={appointments} />);
  expect(screen.getByText(italian)).toBeTruthy();

  await user.click(choice('English'));
  expect(screen.getByText(english)).toBeTruthy();
  expect(screen.queryByText(italian)).toBeNull();
});

it('says in English that two appointments are at the same time', () => {
  browserPrefers('en-US');
  render(<App appointments={[dentist, { ...lunch, time: dentist.time }]} />);
  expect(screen.getAllByText('At the same time as another appointment')).toHaveLength(2);
});

it.each(['Pacific/Pago_Pago', 'Europe/Rome', 'Pacific/Kiritimati'])(
  'says the day in English in %s, and leaves what was written as it is',
  async (zone) => {
    vi.stubEnv('TZ', zone);
    // Loaded again, so that what the page makes on loading is made in this zone.
    vi.resetModules();
    const { App: AppInZone } = await import('./app.tsx');
    browserPrefers('en-US');
    render(<AppInZone appointments={[lunch, dentist]} />);
    const shown = screen.getAllByRole('listitem').map((item) => item.textContent);
    expect(shown).toEqual([
      'DentistMonday 1 February 2027, 09:30',
      'Pranzo con AnnaMonday 1 February 2027, 13:00',
    ]);
  },
);

it('can be changed with the keyboard', async () => {
  browserPrefers('it-IT');
  const user = userEvent.setup();
  render(<App appointments={[]} />);

  await user.tab();
  expect(document.activeElement).toBe(choice('Italiano'));
  await user.keyboard('{ArrowRight}');
  if (document.activeElement !== choice('English')) await user.tab();
  expect(document.activeElement).toBe(choice('English'));
  if (!inUse('English')) await user.keyboard(' ');
  expectPageIn('en');
});

it.each([
  ['it-IT', 'English', 'en'],
  ['en-US', 'Italiano', 'it'],
] as const)(
  'remembers the choice, which wins over a browser in %s',
  async (browser, name, chosen) => {
    browserPrefers(browser);
    const user = userEvent.setup();
    render(<App appointments={[]} />);
    await user.click(choice(name));
    cleanup();

    render(<App appointments={[]} />);
    expectPageIn(chosen);
  },
);

it.each(['fr', 'toString', ''])(
  'uses the language of the browser when what is kept is %j',
  async (kept) => {
    browserPrefers('it-IT');
    const user = userEvent.setup();
    render(<App appointments={[]} />);
    await user.click(choice('English'));
    cleanup();
    expect(localStorage.length).toBeGreaterThan(0);
    for (const key of Object.keys(localStorage)) localStorage.setItem(key, kept);

    render(<App appointments={[]} />);
    expectPageIn('it');
  },
);

function refuse(): never {
  throw new DOMException('Refused', 'SecurityError');
}

it.each([
  [
    'nothing can be read or kept',
    () => {
      vi.spyOn(Storage.prototype, 'getItem').mockImplementation(refuse);
      vi.spyOn(Storage.prototype, 'setItem').mockImplementation(refuse);
    },
  ],
  [
    'the storage itself is refused',
    () => {
      vi.spyOn(window, 'localStorage', 'get').mockImplementation(refuse);
    },
  ],
])('still works when %s', async (_, breakStorage) => {
  breakStorage();
  browserPrefers('it-IT');
  const user = userEvent.setup();
  render(<App appointments={[]} />);
  expectPageIn('it');

  await user.click(choice('English'));
  expectPageIn('en');
});
