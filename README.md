# Shop Shop

Personal shopping list built with Next.js App Router, React 19, Tailwind CSS v4, and Drizzle ORM on Neon Postgres.

## Environment Variables

Create a `.env.local` file with:

```bash
POSTGRES_URL="postgres://..."
# Optional: set to "prod_" to target the prod_items table (defaults to dev_items)
POSTGRES_PREFIX=""
```

## Development

```bash
pnpm install
pnpm dev
```

## Scripts

- `pnpm dev` — start the local Next.js dev server
- `pnpm build` — run a production build
- `pnpm lint` — run Oxlint (with type-aware rules)
- `pnpm typecheck` — run TypeScript type checking (`tsc --noEmit`)
- `pnpm format` / `pnpm format:check` — format or check formatting with Prettier
- `pnpm test` — run unit tests (`node --test`)
- `pnpm db:generate` — generate a new Drizzle migration from `src/db/schema.ts`
- `pnpm db:migrate` — apply pending Drizzle migrations using `.env.local`
