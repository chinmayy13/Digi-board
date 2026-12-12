# Digiboard

A real-time collaborative whiteboard. Create a board, share the link, and draw together. No sign-up required.

**Live:** https://digiboard-6mfv.onrender.com (it's running on a free plan currently: the first visit after a quiet spell takes up to a minute to load)

## Features

- Pen, rectangle, ellipse, eraser, selection (move / copy / delete) and images (upload, paste or drag & drop)
- Live cursors with names, presence avatars and a built-in chat
- Undo / redo, keyboard shortcuts, scroll or <kbd>Space</kbd>+drag to pan, optional minimap and grid
- Light and dark themes (black/white ink adapts, so drawings stay visible for everyone)
- Export the whole board as PNG
- Automatic reconnection: if the connection drops or the server restarts, you are put back in your board

## Tech stack

- **Next.js 14** (App Router) + React 18, Tailwind CSS, Radix UI, Framer Motion, Recoil
- **Express + Socket.IO** custom server (`server/`) for the real-time layer. Next.js serverless routes can't keep WebSocket connections open, so the app runs as one Node process that serves both the pages and the WebSockets.

Boards are kept in server memory. A board stays for `EMPTY_ROOM_TTL_MINUTES` (default 60) after the last person leaves, then it is deleted.

```
app/        Next.js pages (home, /[roomId] board)
modules/    UI: home page, board, toolbar, chat, modals
common/     shared components, state (Recoil), helpers, types
server/     Express + Socket.IO server and input validation
```

---

## Run locally

### Prerequisites

- **Node.js 20 or newer** (`node -v`)
- **pnpm 9**: run `corepack enable`, or `npm install -g pnpm@9`

### Start the dev server

```bash
git clone https://github.com/chinmayy13/Digi-board.git
cd Digi-board
pnpm install
pnpm dev
```

Open http://localhost:3000. Code changes reload automatically.

**Try it with two people:** open the board link in a second browser window (or a private window). To join from your phone on the same Wi-Fi, use your computer's local IP instead of `localhost`, e.g. `http://192.168.1.20:3000`.

### Run a production build locally

```bash
pnpm build
pnpm start
```

This is the same build the live server runs, so it's useful for checking things before deploying.

### Useful scripts

| Command           | What it does                         |
| ----------------- | ------------------------------------ |
| `pnpm dev`        | Dev server with hot reload           |
| `pnpm build`      | Build the server and the Next.js app |
| `pnpm start`      | Run the production build             |
| `pnpm lint`       | ESLint                               |
| `pnpm typecheck`  | TypeScript check                     |
| `pnpm format:fix` | Format with Prettier                 |

### Troubleshooting

- **`Cannot find module './vendor-chunks/...'`** or other odd build errors after pulling new code: the build cache is stale. Stop the server, run `rm -rf .next build`, then start again.
- **Port 3000 already in use:** run on another port with `PORT=3001 pnpm dev`.

---

## Deploy (live server)

The app needs a host that runs a **long-lived Node.js process with WebSockets**. Vercel and Netlify run serverless functions: they can't keep WebSocket connections open or keep boards in memory between requests, so the pages would load but nothing would sync between people.

### Render (free, recommended)

The repo includes a `render.yaml` with the build command, start command and health check, so there's nothing to configure.

1. Sign in at https://dashboard.render.com (signing in with GitHub is easiest).
2. Click **New + → Blueprint** and select this repository. If it isn't listed, click **Configure GitHub** and give Render access to it.
3. Render shows a **digiboard** web service on the Free plan. Enter a Blueprint name and click **Apply**.
4. Wait for the first deploy (about 3–6 minutes). It's done when the logs show `Digiboard ready` and the status turns **Live**.
5. Open the URL shown at the top of the service page (`https://digiboard-xxxx.onrender.com`). `/health` should return `{"status":"ok",...}`.

**After that:**

- **Updates:** every push to `main` redeploys automatically. Watch progress in the service's **Events** and **Logs** tabs.
- **Custom domain:** service → **Settings → Custom Domains**. Render tells you which DNS record to add and sets up HTTPS for you.
- **Free plan limits:** the service sleeps after 15 minutes without visitors. The next visit takes about 50 seconds to wake it, and boards that were in memory are lost. Boards are also lost on every redeploy or restart. A paid instance (Starter, $7/month) never sleeps.
- **Keeping it awake on the free plan:** have an uptime monitor request `/health` every 5–10 minutes. With [UptimeRobot](https://uptimerobot.com): **+ New monitor**, type **HTTP(s)**, URL `https://<your-app>.onrender.com/health`, interval **5 minutes**. [cron-job.org](https://cron-job.org) works too. A service that never sleeps uses about 744 of the workspace's 750 free hours a month, so this only fits one always-on free service.

### Docker (Railway, Fly.io, Koyeb, any VPS)

```bash
docker build -t digiboard .
docker run -p 3000:3000 digiboard
```

- **Railway:** New Project → Deploy from GitHub repo. It picks up the `Dockerfile` automatically.
- **Fly.io:** `fly launch` (detects the Dockerfile, internal port 3000), then `fly deploy`.

Run **one instance only**: boards are held in memory, so several replicas would each have their own separate boards.

---

## Configuration

All environment variables are optional (see `.env.example`). Locally, set them in the shell (`PORT=3001 pnpm dev`). On Render, set them under the service's **Environment** tab.

| Variable                 | Default | Description                                     |
| ------------------------ | ------- | ----------------------------------------------- |
| `PORT`                   | `3000`  | Port to listen on (set automatically by Render) |
| `EMPTY_ROOM_TTL_MINUTES` | `60`    | How long a board is kept after everyone leaves  |
| `MAX_USERS_PER_ROOM`     | `12`    | Maximum people per board                        |
| `MAX_ROOMS`              | `1000`  | Maximum boards held in memory                   |

`GET /health` returns `{ status, uptime, rooms, connections }` for uptime checks.
