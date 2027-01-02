import {
  Button,
  Dialog,
  IconButton,
  Stack,
  Text,
  Textfield,
  Title,
  ToggleGroup,
  ToggleTextButton,
} from '@viraui/react';
import { useEffect, useRef, useState, type SubmitEvent } from 'react';
import {
  dayInWords,
  inOrder,
  lastDay,
  missingIn,
  sharesTime,
  without,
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

const bin = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
    <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5" />
  </svg>
);

export function App(props: { readonly appointments: readonly Appointment[] }) {
  // Undefined when what is kept cannot be read: then nothing is added, so nothing is written over.
  const [appointments, setAppointments] = useState(() => {
    const kept = keptAppointments();
    return kept === null ? props.appointments : kept;
  });
  // Those that the browser did not take: they are only in this page.
  const [unsaved, setUnsaved] = useState<readonly Appointment[]>([]);
  const [written, setWritten] = useState(empty);
  const [tried, setTried] = useState(false);
  // The one asked about stays while the question closes.
  const [asked, setAsked] = useState<Appointment>();
  const [asking, setAsking] = useState(false);
  const [notDeleted, setNotDeleted] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  // What the page says of the list: how many there are, that there are none, or that it cannot tell.
  const summary = useRef<HTMLParagraphElement>(null);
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
    setNotDeleted(false);
    // Read again: another tab may have added some since this one was opened.
    const kept = keptAppointments();
    if (!appointments || kept === undefined) {
      setAppointments(undefined);
      return;
    }
    const added = { ...written, title: written.title.trim() };
    const all = [...(kept ? [...kept, ...unsaved] : appointments), added];
    setUnsaved(keepAppointments(all) ? [] : [...unsaved, added]);
    setAppointments(all);
    setWritten(empty);
  }

  /** As "Dentist, Monday 1 February 2027, 09:30": what tells one from the others. */
  function which({ title, day, time }: Appointment) {
    return `${title}, ${dayInWords(day, language)}, ${time}`;
  }

  function remove(gone: Appointment) {
    setAsking(false);
    setNotDeleted(false);
    // Read again, as when adding.
    const kept = keptAppointments();
    if (!appointments || kept === undefined) {
      setAppointments(undefined);
      return;
    }
    const left = without(kept ? [...kept, ...unsaved] : appointments, gone);
    const saved = keepAppointments(left);
    const keptLeft = kept && without(kept, gone);
    const wasKept = kept && keptLeft && keptLeft.length < kept.length;
    // When there is no room for the unsaved ones too, it can still be deleted from the kept ones.
    // What the browser still has would be back when the page is opened again.
    if (!saved && wasKept && !keepAppointments(keptLeft)) {
      setNotDeleted(true);
      return;
    }
    if (saved) setUnsaved([]);
    else if (!wasKept) setUnsaved(without(unsaved, gone));
    setAppointments(left);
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
      {appointments && notDeleted && <Text render={<p role="alert" />}>{said.notDeleted}</Text>}
      {!appointments ? (
        <Text render={<p role="alert" ref={summary} tabIndex={-1} />}>{said.unreadable}</Text>
      ) : appointments.length === 0 ? (
        <Text tone="muted" render={<p ref={summary} tabIndex={-1} />}>
          {said.none}
        </Text>
      ) : (
        <>
          <Text tone="muted" render={<p ref={summary} tabIndex={-1} />}>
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
                  <IconButton
                    size="s"
                    variant="secondary"
                    aria-label={said.removeWhich(which(appointment))}
                    icon={bin}
                    style={{ alignSelf: 'flex-start' }}
                    onClick={(event) => {
                      opener.current = event.currentTarget;
                      setAsked(appointment);
                      setAsking(true);
                    }}
                  />
                </Stack>
              );
            })}
          </Stack>
        </>
      )}
      <Dialog
        open={asking}
        onOpenChange={setAsking}
        onOpenChangeComplete={(open) => {
          // The button that asked is gone with its appointment, and the focus would be lost.
          if (!open && !opener.current?.isConnected) summary.current?.focus();
        }}
      >
        <Dialog.Sheet title={said.askRemove} description={asked && which(asked)}>
          <Stack direction="row" columnGap="s" hPadding="l">
            <Button
              variant="destructive"
              onClick={() => {
                // Not again while the question closes: it would delete another that is the same.
                if (asked && asking) remove(asked);
              }}
            >
              {said.remove}
            </Button>
            <Dialog.Close render={<Button variant="secondary">{said.cancel}</Button>} />
          </Stack>
        </Dialog.Sheet>
      </Dialog>
    </Stack>
  );
}
