# Contributing to Deluxe Shop

Thanks for wanting to help with the tapri! Bug fixes, new customers, items, upgrades, art and sound are all welcome.

## Getting started

You need Node.js 18 or newer.

```bash
git clone https://github.com/maruakshay/deluxe-tapri.git
cd deluxe-tapri
npm install
npm run dev
```

Open http://localhost:5173. You do **not** need a database: without `DATABASE_URL`, `npm run dev` keeps accounts and cloud saves in memory, and they reset when the dev server restarts. To test against a real Postgres database, put your own `DATABASE_URL` and `AUTH_SECRET` in `.env.local` (it is git-ignored). Never commit secrets.

## Where things live

| Path | What it is |
| --- | --- |
| `src/store.js` | All game state and rules (zustand): the tick loop, serving, money, saving |
| `src/data.js` | Items, prices, dealers, upgrades, customer types. Start here to add content |
| `src/components/` | The 3D scene (three.js via @react-three/fiber) |
| `src/ui/` | HTML overlays: HUD, menus, title and day-end screens |
| `src/audio.js`, `src/music.js` | Sound effects and the synthesized radio music |
| `api/` | Vercel functions for login (`auth.js`) and cloud saves (`save.js`) |

In dev, `window.__game` exposes the store so you can poke at state from the browser console.

## Making a change

1. For anything bigger than a small fix, open an issue first so we can agree on the idea before you spend time on it.
2. Fork the repo and create a branch from `main` (for example `fix/tray-overflow` or `feat/new-dealer`).
3. Make your change and keep it focused on one thing.
4. Check it:
   - `npm run build` succeeds.
   - Play at least one full day in the browser: brew, serve, buy at the Mandi, reach the day-end screen.
   - If you touched saving or login, check that Continue still loads an existing save.
5. Open a pull request against `main`.

## Pull requests

- Describe what changed and why, and how you tested it.
- Add a screenshot or short clip for anything visual.
- Keep unrelated refactors out of the PR.
- Changes to the save format must still load older saves (`deluxe-shop-save-v1` in localStorage and in the database).

## Code style

There is no linter yet, so follow the code around you:

- Plain JavaScript and React function components with hooks.
- 2-space indentation, single quotes, no semicolons.
- Game logic goes in `src/store.js`; components read state with `useGame(...)` and call store actions.
- Comments explain *why*, not *what*.

## Assets

Only add art, sound, music or fonts that you made yourself or that have a license allowing use in an MIT-licensed project. Say where each asset came from in your PR.

## License

By contributing, you agree that your contributions are licensed under the [MIT License](LICENSE).
