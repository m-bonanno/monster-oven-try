import {
  Button,
  Stack,
  Text,
  Textfield,
  Title,
  ToggleGroup,
  ToggleTextButton,
} from '@viraui/react';
import { useEffect, useState, type SubmitEvent } from 'react';
import {
  dayInWords,
  inOrder,
  lastDay,
  missingIn,
  sharesTime,
  type Appointment,
} from './appointments.ts';
import { keepAppointments, keptAppointments } from './kept.ts';
import { keepLanguage, openingLanguage } from './language.ts';
import { names, words, type Language } from './words.ts';

const languages: readonly Language[] = ['it', 'en'];

const empty: Appointment = { title: '', day: '', time: '' };

const fields = [
  { part: 'title', label: 'what', type: 'text' },
  { part: 'day', label: 'day', type: 'date' },
  { part: 'time', label: 'time', type: 'time' },
] as const;

export function App(props: { readonly appointments: readonly Appointment[] }) {
  // Undefined when what is kept cannot be read: then nothing is added, so nothing is written over.
  const [appointments, setAppointments] = useState(() => {
    const kept = keptAppointments();
    return kept?.length === 0 ? props.appointments : kept;
  });
  // Those that the browser did not take: they are only in this page.
  const [unsaved, setUnsaved] = useState<readonly Appointment[]>([]);
  const [written, setWritten] = useState(empty);
  const [tried, setTried] = useState(false);
  const missing = tried ? missingIn(written) : [];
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

  function add(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const [first] = missingIn(written);
    setTried(first !== undefined);
    if (first) {
      // So that who does not see the page is told too.
      event.currentTarget.querySelector<HTMLInputElement>(`[name="${first}"]`)?.focus();
      return;
    }
    // Read again: another tab may have added some since this one was opened.
    const kept = keptAppointments();
    if (!appointments || !kept) {
      setAppointments(undefined);
      return;
    }
    const added = { ...written, title: written.title.trim() };
    const all = [...(kept.length ? [...kept, ...unsaved] : appointments), added];
    setUnsaved(keepAppointments(all) ? [] : [...unsaved, added]);
    setAppointments(all);
    setWritten(empty);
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
      {appointments && (
        <Stack rowGap="m" render={<form noValidate onSubmit={add} />}>
          {fields.map(({ part, label, type }) => (
            <Textfield
              key={part}
              name={part}
              type={type}
              max={type === 'date' ? lastDay : undefined}
              label={said[label]}
              value={written[part]}
              onValueChange={(value) => {
                setWritten((before) => ({ ...before, [part]: value }));
              }}
              invalid={missing.includes(part)}
              // ViraUI shows the error of a field only when it is dirty too.
              dirty={missing.includes(part)}
              error={said.missing[part]}
              fullWidth
            />
          ))}
          <Button type="submit">{said.add}</Button>
        </Stack>
      )}
      {appointments && unsaved.length > 0 && (
        <Text render={<p role="alert" />}>{said.unsaved}</Text>
      )}
      {!appointments ? (
        <Text render={<p role="alert" />}>{said.unreadable}</Text>
      ) : appointments.length === 0 ? (
        <Text tone="muted" render={<p />}>
          {said.none}
        </Text>
      ) : (
        <>
          <Text tone="muted" render={<p />}>
            {said.many(appointments.length)}
          </Text>
          <Stack rowGap="m" render={<ul />}>
            {inOrder(appointments).map((appointment, index) => {
              const { title, day, time } = appointment;
              return (
                <Stack key={`${day} ${time} ${title} ${String(index)}`} rowGap="xs" render={<li />}>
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
