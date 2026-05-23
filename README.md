# AlumFab — Costing, Quotation & Schedule App

React + Vite frontend · Express backend · Single `npm run dev` startup

---

## Project Structure

```
alum-fab-app/
├── client/                  # React + Vite frontend  (port 5173)
│   ├── src/
│   │   ├── components/      # Reusable UI components
│   │   ├── pages/           # One file per route/section
│   │   │   ├── Dashboard.jsx
│   │   │   ├── Jobs.jsx
│   │   │   ├── Costing.jsx
│   │   │   ├── Quotations.jsx
│   │   │   ├── Schedule.jsx
│   │   │   └── Settings.jsx
│   │   ├── hooks/           # Custom React hooks
│   │   ├── utils/           # Helper functions (calculations, formatting)
│   │   ├── data/            # Static data, constants, default configs
│   │   ├── context/         # React context (global state)
│   │   ├── App.jsx          # Router + sidebar shell
│   │   ├── main.jsx         # Entry point
│   │   └── index.css        # Global styles + CSS variables
│   ├── index.html
│   ├── vite.config.js       # Proxy /api → localhost:3001
│   └── package.json
│
├── server/                  # Express backend  (port 3001)
│   ├── routes/
│   │   ├── jobs.js
│   │   ├── costing.js
│   │   ├── quotations.js
│   │   └── schedule.js
│   ├── controllers/         # Business logic (separated from routes)
│   ├── middleware/          # Auth, error handling, logging
│   ├── utils/               # Server-side helpers
│   └── server.js            # Entry point
│
├── .env                     # Environment variables (git-ignored)
├── .env.example             # Template — commit this
├── .vscode/                 # VS Code settings, extensions, debugger
│   ├── settings.json
│   ├── extensions.json
│   └── launch.json
└── package.json             # Root — runs both with `npm run dev`
```

---

## First-time Setup

```bash
# 1. Install all dependencies (root + client + server)
npm run install:all

# 2. Copy env template
cp .env.example .env

# 3. Start both dev servers
npm run dev
```

| Service  | URL                       |
|----------|---------------------------|
| Frontend | http://localhost:5173     |
| Backend  | http://localhost:3001     |
| Health   | http://localhost:3001/api/health |

---

## API Calls from React

The Vite proxy forwards any `/api/*` call from the frontend to the Express server — no CORS issues in dev:

```js
// In any React component or hook:
const res  = await fetch('/api/jobs')
const data = await res.json()
```

---

## Modules Planned

| Module      | Description                                      |
|-------------|--------------------------------------------------|
| Dashboard   | KPI cards, job status overview, revenue summary  |
| Jobs        | Create/manage jobs, client details, status flow  |
| Costing     | Materials, labour, hidden costs, markup          |
| Quotations  | Generate & send professional quotes/invoices     |
| Schedule    | Timeline view, job scheduling, deadlines         |
| Settings    | Company info, branding, markup defaults          |
