# Security Policy

Expenso is a small self-hosted project. The latest commit on `main` is the supported version.

## Reporting a vulnerability

Please **do not open a public issue** for a security problem. Use GitHub's private vulnerability reporting or open a draft Security Advisory on this repository:

1. Go to the repository's **Security** tab.
2. Choose **Report a vulnerability**.
3. Include the affected version/commit, reproduction steps, and impact.

This is a personal project without a bug bounty. Reports are handled on a best-effort basis. Please give a reasonable amount of time for a fix before any public disclosure.

## Deployment responsibility

Expenso enforces permissions in the app, but the security of your instance also depends on how you run it:

- Serve it over HTTPS (Caddy does this automatically).
- Use strong, unique secrets and keep `.env` private (`chmod 600`).
- Close registration after onboarding (`SETUP_TOKEN`, `JOIN_CODE`).
- Keep the host, Docker, and the app image patched.
- Back up the database and test a restore.
- Do not expose Postgres publicly.

Follow the hardening practices of your host and keep the app, Docker, and the operating system patched.
