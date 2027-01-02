# Agenda

A personal diary for appointments, in the browser. It is developed with [Monster Oven](https://github.com/m-bonanno/monster-oven), which is tried for real here: its issues, branches, pull requests and releases are all part of the trial.

The appointments stay in the browser of whoever writes them. Nothing of them is in this repository or on a server.

## Run it

`npm ci`, then `npm start`.

## How it is made

- `src/appointments.ts`: what an appointment is, and the rules. Without React.
- `src/app.tsx`: the page, made with [ViraUI](https://viraui.dev) as it proposes.
- `src/kept.ts`: how the appointments are kept in the browser.
- `src/words.ts`: the page's own words, in Italian and in English. The code and the docs are in English.
- `src/language.ts`: which of the two the page opens in, and how the choice is kept in the browser.

The checks are `npm run lint`, `npm run typecheck`, `npm test` and `npm run build`. A merge in `develop` makes a beta, one in `main` a version.
