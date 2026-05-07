# Tele2 Demo Dashboard

Fixture-first Vite + React + TypeScript dashboard for visually testing and demoing supported Tele2 flows.

## Scripts

```bash
npm install
npm run dev
npm run typecheck
npm run lint
npm run build
```

## Live API Configuration

The app reads live API settings only from Vite environment variables:

```bash
VITE_VOCULIS_API_BASE_URL=http://localhost:3001
VITE_VOCULIS_API_KEY=your-api-key
```

`VITE_VOCULIS_API_BASE_URL` is required for live mode. `VITE_VOCULIS_API_KEY` is optional (only needed when your API enforces bearer auth). When base URL is missing, the dashboard stays in fixture mode. Do not commit real API keys; use `.env.local` for local values.
