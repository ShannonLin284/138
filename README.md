# 138

LillianXShannon 138 Ways to Have Fun: a loud, cheese-themed home for 138 homemade web games.
Players can make a profile, and their game progress is saved so they can pick up where they left off on any device.

## Run it on your computer

You need **Node.js 22.13 or newer**. The easiest choice is the "LTS" download from [nodejs.org](https://nodejs.org).
Check what you have with `node -v`.

```bash
cd ~/Desktop/Base/138
npm install     # first time only: downloads the two libraries the server uses
npm start       # starts the server
```

Then open **http://localhost:3138** in your browser. Press `Ctrl+C` in the terminal to stop the server.

- `npm run dev` does the same as `npm start` but restarts the server whenever you save a server file.
- `npm test` runs the automated tests.
- Your players and saves live in one file, `data/138.db`. Delete it to start from a clean slate.
  It is in `.gitignore`, so it never gets pushed to GitHub.

## How it fits together

```
 Browser (public/)                         Server (server/)                    Database
 ┌────────────────────────┐   fetch /api   ┌─────────────────────────┐   SQL  ┌────────────┐
 │ index.html + css + js  │ ─────────────▶ │ routes → services       │ ─────▶ │ data/138.db│
 │ games, profile page    │ ◀───────────── │ (Express)               │ ◀───── │ (SQLite)   │
 └────────────────────────┘   JSON         └─────────────────────────┘        └────────────┘
```

- The **frontend** is plain HTML, CSS and JavaScript modules. No build step.
- The **backend** is a small [Express](https://expressjs.com) server. It serves the frontend files and a JSON API.
- The **database** is SQLite, built into Node, so there is no database server to install.

**Guests still work.** If there is no server (you open the page from a plain file host, or the published Claude artifact),
the games still run and progress saves in the browser. When a guest logs in, those saves move into their profile.

## Where things live

```
138/
├── package.json            scripts (npm start / dev / test) and the two dependencies
├── .env.example            optional settings (port, database file)
├── index.html              forwards the old address to public/
├── public/                 everything the browser loads
│   ├── index.html          page markup
│   ├── css/styles.css      all the styles
│   └── js/
│       ├── main.js         sets everything up and starts the router
│       ├── core/           shared helpers: dom, router, sound, toast
│       ├── home/           the poster and the 3-2-1 countdown
│       ├── hub/            the games list and the vault
│       ├── games/whey-off/ the game: rounds, controller, dates, scoring
│       ├── api/client.js   the only file that calls the server
│       ├── progress/       saving progress (to the account or this device)
│       └── profile/        session state, avatars, the profile page
├── server/
│   ├── server.js           starts the server (npm start runs this)
│   ├── app.js              builds the Express app and wires the parts together
│   ├── config.js           settings, read from environment variables
│   ├── db/                 schema.sql (the tables) and database.js (opens the file)
│   ├── routes/             one file per group of API URLs
│   ├── services/           the logic and SQL for users, sessions and saves
│   ├── middleware/         who-is-logged-in, and turning errors into JSON
│   ├── lib/                passwords, input checks, the HttpError class
│   └── test/               API tests
└── test/                   frontend logic tests
```

The rule of thumb: **routes** read the request and check the input, **services** do the work and talk to the database,
and nothing else writes SQL. That keeps each file small and easy to test.

## The API

All answers are JSON. Errors look like `{ "error": { "code": "username_taken", "message": "That username is taken..." } }`.

| Method | URL | What it does |
| --- | --- | --- |
| GET | `/api/auth/session` | Who is logged in (`user` is `null` for guests) |
| POST | `/api/auth/signup` | Make a profile: `username`, `password`, `displayName`, `avatar` |
| POST | `/api/auth/login` | Log in: `username`, `password` |
| POST | `/api/auth/logout` | Log out |
| GET | `/api/me` | Your profile |
| PATCH | `/api/me` | Change `displayName` and/or `avatar` |
| GET | `/api/games/:gameId/saves` | All your saves for a game |
| GET | `/api/games/:gameId/saves/:slot` | One save |
| PUT | `/api/games/:gameId/saves/:slot` | Create or replace a save: `{ "data": { ... } }` |
| DELETE | `/api/games/:gameId/saves/:slot` | Delete a save |

Whey Off uses game id `whey-off` and one slot per day, like `day-20261214`.
A new game just picks its own game id and slot names; the server doesn't need to change.

## Adding saves to a new game

```js
import { progress } from '../../progress/progress-store.js';

await progress.save('cheddar-breaker', 'level-3', { score: 1200, lives: 2 });
const saved = await progress.get('cheddar-breaker', 'level-3'); // null if none yet
```

That works for guests and logged-in players alike.

## Security notes

- Passwords are hashed with scrypt (salted). The plain password is never stored.
- Logins use an `HttpOnly`, `SameSite=Lax` cookie with a random token; only a hash of the token is stored.
- Every input is checked on the server, and saves are capped at 16 KB.
- Before putting this on the internet, set `NODE_ENV=production` (so cookies are only sent over https)
  and consider adding a login rate limit.
