# Shop Shop

Personal shopping list built with Next.js App Router, React 19, Tailwind CSS v4, and Drizzle ORM on Neon Postgres.

## Environment Variables

Create a `.env.local` file with:

```bash
POSTGRES_URL="postgres://..."
# Optional: set to "prod_" to target the prod_items table (defaults to dev_items)
POSTGRES_PREFIX=""
# Optional: protect /api/mcp with Bearer token auth (recommended on Vercel)
MCP_API_KEY=""
```

## Agent Compatibility (WebMCP & Remote MCP)

- **WebMCP (in-browser agents):** The shopping list automatically registers tools via `document.modelContext` (falling back to `navigator.modelContext`) when supported by the browser.
- **Remote MCP Server (`/api/mcp`):** A stateless Streamable HTTP MCP endpoint hosted directly by Next.js / Vercel. Configure any MCP client (Cursor, Claude Desktop, VS Code, etc.) with:

```json
{
  "mcpServers": {
    "shopshop": {
      "url": "https://<your-deployment>.vercel.app/api/mcp",
      "headers": {
        "Authorization": "Bearer <your-MCP_API_KEY>"
      }
    }
  }
}
```

Available tools on both WebMCP and `/api/mcp`: `list_items`, `add_item`, `set_item_checked`, `set_item_recurring`, `rename_item`, `delete_item`, and `restore_recurring_items`.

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
