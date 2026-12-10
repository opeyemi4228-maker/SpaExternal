/**
 * Local Postgres for development, with no install: PGlite (Postgres compiled to
 * WASM) behind a wire-protocol socket. Data persists in ./.pglite.
 *
 *   npm run db:local         # leave running in its own terminal
 *   DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5433/postgres?sslmode=disable
 *
 * Production uses a real Postgres (Neon pooled URL). PGlite is single-user;
 * the socket server multiplexes connections, which is fine for one developer.
 */
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";

const port = Number(process.env.PGLITE_PORT ?? 5433);
const db = await PGlite.create("./.pglite");
const server = new PGLiteSocketServer({ db, port, host: "127.0.0.1", maxConnections: 20 });
await server.start();
console.log(`PGlite listening on postgresql://postgres:postgres@127.0.0.1:${port}/postgres`);

async function shutdown() {
  await server.stop();
  await db.close();
  process.exit(0);
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
