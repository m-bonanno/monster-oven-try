import { expect, it } from 'vitest';
import { inOrder } from './appointments.ts';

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
