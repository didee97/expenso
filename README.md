# Expenso

**Private expense tracking for a small household.** Keep your own ledger, share only the categories you choose, and see exactly who spent what.

Expenso is a self-hosted, mobile-first web app (installable PWA) built with Next.js, Postgres, and Caddy. It runs as one Docker Compose stack, with no paid services, no analytics, and no email required.

[Design preview](design/preview.html) (open the HTML file in a browser) · [Security policy](SECURITY.md) · [MIT License](LICENSE)

## Why another expense app?

Most expense trackers put everyone in one shared pot. Expenso flips that around:

- **Private by default.** Every category belongs to one person. Nothing is visible to anyone else unless you explicitly share it.
- **Share a category, not your whole life.** Give another account **viewer** or **contributor** access to one category. Revoke it at any time.
- **The server enforces it.** Permissions are checked on every page and every action, not just hidden in the UI.
- **No email required.** Username and password, hashed recovery codes, and a server-side reset for the worst case.
- **Built for the currencies you actually use.** MMK, THB, USD, EUR, GBP, CNY, SGD, MYR, AUD, CAD, INR, JPY, and KRW are supported. They are independent: there is no exchange rate, no conversion, and no combined total. The dashboard shows each active currency side by side.

## Features

- Keypad-first expense entry: amount, category, date/time, and an optional note.
- Independent currency ledgers, with each active currency’s total and trend chart shown side by side. No conversion is ever applied.
- Totals for today, this week, and this month, plus one monthly budget in MMK.
- Per-category totals, per-person splits in shared categories, and attribution on every expense.
- Category-level sharing with viewer/contributor roles, invites by username, immediate revocation, and a per-category choice to add or remove other people’s spending from your own totals and budget.
- Combined shared view with a per-member breakdown and an activity feed.
- Username + password accounts (scrypt), server-side sessions, recovery codes, and a CLI emergency reset.
- Light and dark "Ink & Paper" theme, 16px mobile inputs, safe-area support, reduced-motion support, and a PWA manifest with self-hosted icons and fonts.
- No third-party requests at runtime and no analytics.

## Design

The interface follows an "Ink & Paper" direction: warm paper, dark ink, a single terracotta accent, a serif display face, and a keypad-first flow. The original five-screen design study is in [design/preview.html](design/preview.html).

Fraunces and Inter Tight are self-hosted under the SIL Open Font License; their license files are in `src/fonts/`.

## Stack

- Next.js 15 (App Router, React 19, TypeScript)
- Prisma 6 + PostgreSQL 16
- Caddy 2 for HTTPS, security headers, and reverse proxying
- Docker Compose for a single deployable stack
- Plain global CSS for the design system (no UI framework)

## Quick start with Docker

Requirements: Docker Engine and Docker Compose.

```bash
cp .env.example .env
```

Edit `.env` and make `POSTGRES_PASSWORD` and the password inside `DATABASE_URL` match. For a local run you can keep `HOST=localhost`.

```bash
docker compose up -d --build
```

Open **https://localhost** and accept Caddy's local certificate warning once. The first account starts with six private categories; it has no admin access over other accounts.

## Install on your phone

Expenso is a PWA — no app store and no developer account required.

- **iPhone / iPad:** open the site in Safari, tap **Share**, then **Add to Home Screen**.
- **Android:** open the site in Chrome, open the menu, then choose **Install app** or **Add to Home screen**.
- Or sign in and open **You → Install** for the same instructions in the app.

The installed app opens full screen. If the connection drops, a generic offline page appears; private ledger pages and API responses are never cached.

## Local development

Requirements: Node.js 22+ and Docker.

```bash
cp .env.example .env
# set POSTGRES_PASSWORD and DATABASE_URL to the same password
docker compose up -d db
npm install
npx prisma migrate deploy
npm run dev
```

Open **http://localhost:3000**. Use `npm run build` and `npm start` for a production build.

## Configuration

Copy `.env.example` to `.env`. Never commit `.env`.

| Variable | Default | Purpose |
| --- | --- | --- |
| `POSTGRES_PASSWORD` | — | Database password. Required by Compose; keep it alphanumeric. |
| `DATABASE_URL` | — | Local development database URL. Compose builds its own URL in production. |
| `HOST` | `localhost` | Hostname Caddy serves. Leave `localhost` for local use. |
| `APP_TIMEZONE` | `Asia/Yangon` | Timezone for "today/week/month" and date display. |
| `SETUP_TOKEN` | empty | If set, required to create the first account. Recommended. |
| `JOIN_CODE` | empty | If set, allows more people to register with this code. Remove it afterwards. |
| `BOOTSTRAP_USERNAME` / `BOOTSTRAP_PASSWORD` | empty | Optional account created on container start. |

### Currency model

Every supported currency is an **independent ledger**. There is no exchange rate and no combined total.

- Each expense stores its own amount and currency. A 5,000 MMK lunch and a 100 THB coffee remain exactly that.
- The dashboard shows **every active currency side by side**, with a separate trend chart for each currency.
- Category totals, shared totals, and per-person splits are calculated within each currency. They are never added together.
- You choose a **default entry currency** in **You**. The keypad’s currency selector lets you switch currency for an individual expense.
- Supported currencies: **MMK, THB, USD, EUR, GBP, CNY, SGD, MYR, AUD, CAD, INR, JPY, KRW**.
- There is **one monthly budget, in MMK**. Other currencies are tracked independently without their own budget.

This is deliberate: without a rate, adding THB to MMK would be meaningless.

## First account and sharing

1. Create the first account. It receives six private categories. The first account is **not** an admin over anyone else — every account is private by default.
2. To add the other people in your household (three people works fine), set a long temporary `JOIN_CODE` in `.env` and recreate the web container:
   ```bash
   docker compose up -d --force-recreate web
   ```
   The other two open `/register`, enter the code, and create their own accounts.
3. Remove `JOIN_CODE` and recreate the container again to close registration. Do not leave it set: it is a shared secret that allows more accounts.
4. Open a category → **Sharing** → enter their username → choose **Can view** or **Can add**.

You can also create an account from the server:

```bash
docker compose exec web npx tsx scripts/create-user.ts aung 'a-long-password' 'Aung'
```

Contributions post immediately into the shared category. The owner can revoke access at any time; the next request is denied.

Sharing is **all-or-nothing per category**: everyone you grant access to can see every expense in that category. Keep private expenses in a private category; there is no per-expense hiding.

By default, your **Home total and monthly budget include only your own expenses**. Other people’s spending in a shared category is shown on the category page and on **Shared**, but it is **not added to your total**.

On a shared category page, choose **Add other people’s spending to my total** to include it. Choose **Remove other people’s spending from my total** to take it back out. Your own expenses in that category always count. The category page, **Categories**, and **Shared** always show the full category total, with **Added** or **Not added** tags so you can see which shared categories affect your totals. Each person has their own choice; the owner and other recipients are not affected.

## Security and privacy

- Every read and action resolves the signed-in user and checks category access on the server.
- Categories are owner-scoped. A grant exposes one category only; revoking it takes effect on the next request.
- Passwords are scrypt-hashed. Sessions are random 256-bit tokens stored only as SHA-256 hashes in `HttpOnly`, `SameSite=Lax` cookies; cookies are `Secure` in production.
- Login attempts are rate-limited; passwords require at least 10 characters.
- No email addresses are stored. Recovery codes are random, hashed, single-use, and the CLI can reset a locked-out account.
- Caddy provides HTTPS and HSTS when served over a hostname. Security headers are set in `Caddyfile`.
- Postgres is bound to `127.0.0.1`; only Caddy publishes public ports.
- The service worker caches only public build assets and a generic offline page — never pages, API responses, or ledger data.
- Fonts and icons are self-hosted.

For a three-person household: create all three accounts, then remove `SETUP_TOKEN` and `JOIN_CODE`; use long unique passwords; have each person store their recovery codes offline; share only the categories meant to be common; and review grants periodically. The first account has no access to anyone else's private categories.

No self-hosted app can guarantee zero risk. Expenso protects users from each other, but the server operator can access the database. Use HTTPS, strong passwords, closed registration, a patched host, and backups. Two-factor authentication is not built in.

Expenso is a self-hosted project: you are responsible for the server, secrets, updates, and backups.

## Backups

Backups are a single command:

```bash
./scripts/backup.sh
```

Schedule it nightly and copy dumps off the server. The script keeps 14 days.

## Useful commands

```bash
npm run dev                 # local development
npm run build               # production build
npm start                   # run the production build
npx prisma migrate deploy   # apply migrations
npx prisma studio           # inspect the local database
docker compose logs -f web  # application logs
docker compose ps           # stack health
```

## Project layout

```text
src/app/(app)/            signed-in screens: home, add, categories, shared, activity, you
src/app/(auth)/           login, register, reset
src/app/actions/          server actions (auth, expenses, categories, sharing, profile)
src/lib/                  database, auth/session, money, dates, permissions, queries
src/components/           design-system pieces and client forms
prisma/schema.prisma      data model and migrations
scripts/                  user creation, password reset, backups
design/preview.html       original five-screen design study
Caddyfile                 TLS and security headers
docker-compose.yml        db, web, caddy
```

## Limitations and roadmap

Expenso is intentionally small. Not included in v1:

- Receipt images and bank sync
- Email, password reset by email, or two-factor authentication
- Invite links (sharing is by username), groups, or realtime updates
- Offline write queue; the app is online-first, and the service worker caches only static assets — not private pages

Natural next steps are invite links, realtime updates, richer analytics/export, and optional TOTP.

## Contributing

Issues and pull requests are welcome. This is a small personal project, so please open an issue before a large change. Before sending a PR:

```bash
npx tsc --noEmit
npm run build
```

Never commit `.env`, database dumps, backups, or real ledger data.

## Security reports

Please do not open a public issue for a vulnerability. Use GitHub's private vulnerability reporting / Security Advisories. See [SECURITY.md](SECURITY.md).

## License

Released under the **MIT License**. See [LICENSE](LICENSE).

The bundled Fraunces and Inter Tight typefaces are licensed under the SIL Open Font License; their license texts are in `src/fonts/`. Other dependencies retain their own licenses.
