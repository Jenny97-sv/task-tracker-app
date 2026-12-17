# Task Tracker

A task tracker with several lists, built with TypeScript and Vite and no framework. Tasks have statuses, every list can be shown as a list or as a drag-and-drop board, and the whole app can be themed.

**Live demo:** https://task-tracker-app-42nj.netlify.app

![The board view](docs/board.gif)

## Features

- Several task lists, with rename, delete (with a confirm step) and a progress bar on every list card
- Four statuses: To do, In progress, Done and Scrapped
- Each list can be shown as a **list** or as a **board**, and the choice is remembered per list
- Drag a card between board columns, or use the status dropdown on any card (works with keyboard and touch)
- Edit task titles and list names in place, with checks for empty and duplicate names
- A short celebration (animation and sound) when a task is completed
- A settings page with colour presets, individual colour pickers, font, text size and sound
- Text colours are calculated from the chosen background, and the settings page warns when a combination is hard to read
- Export and import your lists as a JSON file
- Everything is saved in the browser with `localStorage`, with no account or server

## Tech

- TypeScript in strict mode, Vite, plain HTML and CSS
- CSS custom properties and `color-mix()` for theming and progress colours
- No runtime dependencies

## Running it locally

Requires a recent version of Node.js (22 or newer).

```bash
npm install
npm run dev        # development server
npm run typecheck  # type checking without building
npm run build:web  # production build into dist-web/
```

## Project structure

```text
src/
├── models/     types, constants and colour presets
├── services/   the rules for tasks and lists, with no DOM code
├── ui/         message text
└── web/        everything that touches the browser
    └── pages/  one module per page: all lists, one list, settings
```

## Design decisions

- **Logic is kept apart from the page.** The code in `services/` never touches the DOM, so it is easy to reuse and to test.
- **Results are typed unions** such as `"added" | "duplicate" | "empty"`, so the compiler forces every case to be handled.
- **Saved data is validated when it is loaded**, and older formats are upgraded, instead of trusting `JSON.parse`.
- **Pages are routed with the URL hash**, so the back button works and no server setup is needed.
- **One function builds a task** for both views, and **one function changes a status**, so the dropdown and drag and drop always behave the same.

## Accessibility

- Checked with the WAVE extension during development
- Controls have accessible names, and drag and drop always has a keyboard alternative
- Text colours are calculated for contrast, and the text size can be changed in the settings

## Roadmap

- Deadlines (a date or a timer) with reminders
- An overview page with statistics across all lists
- An installable version (PWA)
- Sharing lists with other people, which needs a backend
- Tests for the services

## What I learned

<!-- Write 2-3 sentences in your own words, for example what was hardest and what you would do differently. -->
- Typescript syntax, variables, types and interfaces and structure behind a website
- Design choices between visual feedback and functionality, for example whether to show if users edited colors show enough contrast or not