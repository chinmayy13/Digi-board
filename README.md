# Digiboard

A real-time collaborative whiteboard. Create a board, share the link, and draw together. No sign-up required.

**Features**

- Pen, rectangle, ellipse, eraser, selection (move / copy / delete) and images (upload, paste or drag & drop)
- Live cursors with names, presence avatars and a built-in chat
- Undo / redo, keyboard shortcuts, scroll or <kbd>Space</kbd>+drag to pan, optional minimap and grid
- Light and dark themes (black/white ink adapts, so drawings stay visible for everyone)
- Export the whole board as PNG
- Automatic reconnection: if the connection drops or the server restarts, you are put back in your board

## Tech stack

- **Next.js 14** (App Router) + React 18, Tailwind CSS, Radix UI, Framer Motion, Recoil
- **Express + Socket.IO** custom server (`server/`) for the real-time layer. Next.js serverless routes can't keep WebSocket connections open, so the app runs as a single Node process serving both.

Boards live in server memory. A board is kept for `EMPTY_ROOM_TTL_MINUTES` (default 60) after the last person leaves, then deleted.

## Run locally

Requires Node 20+ and pnpm (`corepack enable`).

```bash
pnpm install
pnpm dev            # http://localhost:3000
```

Production build:

```bash
pnpm build
pnpm start
```

Other scripts: `pnpm lint`, `pnpm typecheck`, `pnpm format:fix`.

## Configuration

All environment variables are optional (see `.env.example`):

| Variable                 | Default | Description                                       |
| ------------------------ | ------- | ------------------------------------------------- |
| `PORT`                   | `3000`  | Port to listen on                                 |
| `EMPTY_ROOM_TTL_MINUTES` | `60`    | How long a board is kept after everyone leaves    |
| `MAX_USERS_PER_ROOM`     | `12`    | Maximum people per board                          |
| `MAX_ROOMS`              | `1000`  | Maximum boards held in memory                     |

`GET /health` returns `{ status, uptime, rooms, connections }` for uptime checks.

## Deploy

The app needs a host that runs a **long-lived Node process with WebSockets**, so Vercel/Netlify functions won't work. Any of these do:

### Render (free, recommended)

1. Push this repository to GitHub.
2. In [Render](https://dashboard.render.com): **New + → Blueprint**, then pick the repository. `render.yaml` configures everything (build, start, health check).
3. Click **Apply**. Your app will be live at `https://digiboard-xxxx.onrender.com`.

On the free plan the service sleeps after 15 minutes without traffic. The first visit after that takes ~30s to wake it up, and boards that were in memory are gone. Use a paid instance to keep it always on.

### Docker (Railway, Fly.io, Koyeb, any VPS…)

```bash
docker build -t digiboard .
docker run -p 3000:3000 digiboard
```

- **Railway**: New Project → Deploy from GitHub repo. It detects the `Dockerfile` automatically.
- **Fly.io**: `fly launch` (detects the Dockerfile, internal port 3000), then `fly deploy`.

Run a **single instance**: board state is held in memory, so multiple replicas would each see different boards.
