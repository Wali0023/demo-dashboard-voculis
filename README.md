# Voculis Partner API Demo Dashboard

Fixture-first Vite + React + TypeScript dashboard for visually testing and demoing supported Voculis Partner API flows.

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
VITE_VOCULIS_API_BASE_URL=https://api.example.com
VITE_VOCULIS_API_KEY=your-api-key
```

Both values are optional. When either value is missing, the dashboard stays in fixture mode. Do not commit real API keys; use `.env.local` for local values.
