import { Stack, Text, Title } from '@viraui/react';
import { dayInWords, inOrder, type Appointment } from './appointments.ts';
import { words } from './words.ts';

export function App({ appointments }: { readonly appointments: readonly Appointment[] }) {
  return (
    <Stack rowGap="l" hPadding="l" vPadding="l" maxWidth="60ch" render={<main />}>
      <Title size="2" render={<h1 />}>
        {words.title}
      </Title>
      {appointments.length === 0 ? (
        <Text tone="muted" render={<p />}>
          {words.none}
        </Text>
      ) : (
        <>
          <Text tone="muted" render={<p />}>
            {words.many(appointments.length)}
          </Text>
          <Stack rowGap="m" render={<ul />}>
            {inOrder(appointments).map(({ title, day, time }) => (
              <Stack key={`${day} ${time} ${title}`} rowGap="xs" render={<li />}>
                <Text weight="bold">{title}</Text>
                <Text size="s" tone="muted">
                  {dayInWords(day)}, {time}
                </Text>
              </Stack>
            ))}
          </Stack>
        </>
      )}
    </Stack>
  );
}
