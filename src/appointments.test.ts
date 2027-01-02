import { afterEach, expect, it, vi } from 'vitest';
import { inOrder, without } from './appointments.ts';

afterEach(() => {
  vi.unstubAllEnvs();
});

const dentist = { title: 'Dentist', day: '2027-02-01', time: '09:30' };
const lunch = { title: 'Lunch', day: '2027-02-01', time: '13:00' };
const train = { title: 'Train', day: '2027-01-31', time: '18:15' };

it('puts the earliest first', () => {
  expect(inOrder([lunch, dentist, train])).toEqual([train, dentist, lunch]);
});

it('leaves the list that it is given as it is', () => {
  const given = [lunch, train];
  inOrder(given);
  expect(given).toEqual([lunch, train]);
});

it.each([
  { ...dentist, title: 'Call' },
  { ...dentist, day: '2027-02-02' },
  { ...dentist, time: '10:00' },
])('takes away only the one that is the same, not %j', (other) => {
  expect(without([other, dentist], dentist)).toEqual([other]);
});

it.each(['Pacific/Pago_Pago', 'Europe/Rome', 'Pacific/Kiritimati'])(
  'says the same day in words in %s',
  async (zone) => {
    vi.stubEnv('TZ', zone);
    // Loaded again, so that what it makes on loading is made in this zone.
    vi.resetModules();
    const { dayInWords } = await import('./appointments.ts');
    expect(dayInWords('2027-02-01', 'it')).toBe('lunedì 1 febbraio 2027');
  },
);
