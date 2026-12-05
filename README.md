# Postman Reference

A Postman-inspired API workspace reference built for local use. It includes a collection tree, folders, request tabs and builder, environments, response viewer, saved examples, collection-run preview, documentation, a mock-route catalogue, and searchable request history.

## Run locally

Requirements: Node.js 20.9+, npm, and local MongoDB.

```bash
cp .env.example .env.local
npm install
npm run seed
npm run dev
```

The default database is `postman_ref` at `mongodb://127.0.0.1:27017/postman_ref`. The production server binds to `127.0.0.1:4030`:

```bash
npm run build
npm start
```

## Safe local mock routes

The request builder accepts relative paths only. Send and collection-run operations call a fixed in-process route registry; they never execute arbitrary URLs or make outbound network requests.

| Method | Route | Response |
| --- | --- | --- |
| GET | `/users` | Synthetic user fixtures; accepts a `limit` query parameter |
| GET | `/users/:id` | A synthetic user fixture |
| POST | `/users` | Validates JSON and returns a preview response without writing data |
| GET | `/posts` | Synthetic post fixtures; accepts a `limit` query parameter |
| GET | `/health` | Deterministic service-health response |
| GET | `/metrics` | Synthetic metrics |

The matching local HTTP mock paths are available under `/api/mock/*`. Unsupported routes return a local 404; unsupported methods return a local 405. Demo environment variables contain only a display base URL and workspace label—there is no credential store, authentication flow, external API integration, or arbitrary request forwarding.

All collection, folder, request, environment, and request-history records are stored in MongoDB. `npm run seed` uses stable IDs and idempotent upserts; it does not drop collections or clear history.

## Quality checks

```bash
npm run lint
npm run typecheck
npm run build
npm run seed
npm run smoke
```

The smoke check exercises local CRUD, deterministic responses, collection-run preview, docs, history, persistence, and the workspace in a headless browser. It removes its temporary collection when finished; history entries remain as normal request history.
This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
