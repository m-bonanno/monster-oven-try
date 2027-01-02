import { Stack, Text, Title, ToggleGroup, ToggleTextButton } from '@viraui/react';
import { useEffect, useState } from 'react';
import { dayInWords, inOrder, sharesTime, type Appointment } from './appointments.ts';
import { keepLanguage, openingLanguage } from './language.ts';
import { names, words, type Language } from './words.ts';

const languages: readonly Language[] = ['it', 'en'];

export function App({ appointments }: { readonly appointments: readonly Appointment[] }) {
  const [language, setLanguage] = useState(openingLanguage);
  const said = words[language];

  useEffect(() => {
    document.documentElement.lang = language;
    document.title = said.title;
  }, [language, said]);

  function choose(chosen: Language) {
    setLanguage(chosen);
    keepLanguage(chosen);
  }

  return (
    <Stack rowGap="l" hPadding="l" vPadding="l" maxWidth="60ch" render={<main />}>
      <ToggleGroup
        aria-label={said.choice}
        value={[language]}
        // Pressing the one in use releases nothing: it chooses that one.
        onValueChange={([chosen]) => choose((chosen as Language | undefined) ?? language)}
        style={{ alignSelf: 'flex-end' }}
      >
        {languages.map((one) => (
          <ToggleTextButton key={one} value={one} lang={one} size="s" pressedVariant="primary">
            {names[one]}
          </ToggleTextButton>
        ))}
      </ToggleGroup>
      <Title size="2" render={<h1 />}>
        {said.title}
      </Title>
      {appointments.length === 0 ? (
        <Text tone="muted" render={<p />}>
          {said.none}
        </Text>
      ) : (
        <>
          <Text tone="muted" render={<p />}>
            {said.many(appointments.length)}
          </Text>
          <Stack rowGap="m" render={<ul />}>
            {inOrder(appointments).map((appointment) => {
              const { title, day, time } = appointment;
              return (
                <Stack key={`${day} ${time} ${title}`} rowGap="xs" render={<li />}>
                  <Text weight="bold">{title}</Text>
                  <Text size="s" tone="muted">
                    {dayInWords(day, language)}, {time}
                  </Text>
                  {sharesTime(appointment, appointments) && <Text size="s">{said.sameTime}</Text>}
                </Stack>
              );
            })}
          </Stack>
        </>
      )}
    </Stack>
  );
}
