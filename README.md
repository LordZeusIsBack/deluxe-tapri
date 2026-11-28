# Deluxe Shop — Pan Tapri Game

A 3D Indian pan-tapri tycoon built with React, Vite, three.js and @react-three/fiber.

```bash
npm install
npm run dev
```

## How to play
- **Brew chai** (click the stove or press `B`) — each chai kit makes 6 cups.
- **Pick items** into your tray: keys `1`–`7`, the bottom bar, or click the goods on the 3D counter.
- **Serve** a customer with their bubble's button, by clicking them, or `Space` (first ready order). Faster service means bigger tips.
- **Mandi** (`M`): buy stock from dealers. Rates change daily; a cargo tempo delivers your crate.
- **Upgrades**: Double Burner, Bada Patila, Purana Radio, Wooden Bench, LED Signboard.
- Rent goes up every night. If the galla is empty when Seth ji comes, the shop closes.

Progress auto-saves to localStorage after each day and purchase. Players who log in also get their progress saved to their account, so they can continue on any device.

## Accounts and cloud saves (Vercel + Neon Postgres)
Login is username + password. The `/api` folder holds Vercel functions (`api/auth.js`, `api/save.js`) that store users and saves in Postgres. The tables are created automatically on the first request.

One-time setup on Vercel:
1. Project → **Storage** → **Create Database** → **Neon (Postgres)** → connect it to this project. This adds `DATABASE_URL`.
2. Project → **Settings → Environment Variables** → add `AUTH_SECRET` (any long random string, e.g. `openssl rand -base64 32`) for all environments.
3. Redeploy.

Local dev: `npm run dev` serves `/api` itself. Without `DATABASE_URL` it uses an in-memory store that resets when the server restarts. To use the real database locally, put `DATABASE_URL` in `.env.local` (`vercel env pull .env.local`).

## Contributing
Contributions are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md) for setup and the pull request process.

## License
[MIT](LICENSE) © Akshay Maru
