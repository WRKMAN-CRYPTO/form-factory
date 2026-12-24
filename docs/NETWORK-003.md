# FACTORY-003 · Network commissioning
Headquarters: https://form-factory-five.vercel.app/network/index.html
Prime station: https://form-factory-five.vercel.app/network/worker/?machine=prime

002.1 continues to use its old IndexedDB and GitHub Pages links. No local receipts are migrated or erased. This is a fresh shared ledger.

## Pilot
- 20 total orders, 32 historical worker sessions. Prime limits unchanged. No cleanup/delete UI yet. Existing independent sieve verifies acceptance server-side. No AI, paid model calls, or remote executable orders.
- Separate operator and worker access codes, supplied privately, held only in a browser session and Vercel environment. Station key is generated per browser installation and held in local storage; only its hash is stored in the ledger. Worker IDs are generated per page session. A worker cannot send operator commands or use another station's worker ID. The worker code is shared enrollment authority for this trusted-device pilot, not a multi-tenant identity system. Revoke by rotating Vercel secrets and redeploying.
- No direct browser-to-database credentials. A Vercel HTTPS function calls the dedicated Neon project. Project default compute configuration retained after custom suspend interval was rejected by the free plan. The Atelier untouched.
- One JSONB ledger row and revision compare-and-swap updates, with DB-owned timestamps, bounded retries and a 30-second lease. Snapshots only write on expiry. Worker responses include only own claim/checkpoint, queue metadata; operator sees summaries; artifacts retrieved individually. This coarse model is for commissioning, not a scalable warehouse.
- Failure pauses the machine rather than endlessly retrying; after three consecutive connection errors the client disables automatic calls. Re-enter the access code to resume. A paused/faulted claim expires, preserving the checkpoint. No guaranteed browser background execution.

## Reproducibility
`npm test` runs protocol, prime, and local concurrency/authorization checks. `tests/live-network.mjs` is an explicit smoke test that creates a real order on an EMPTY shared ledger; never run on a populated factory. Requires private codes in FACTORY_TEST_KEYS and URL in FACTORY_TEST_URL. No credentials in source.
Database setup: `CREATE TABLE factory_ledger (id integer PRIMARY KEY CHECK (id = 1), revision bigint NOT NULL DEFAULT 0, state jsonb NOT NULL CHECK (jsonb_typeof(state) = 'object'), updated_at timestamptz NOT NULL DEFAULT now());`
Production Vercel environment: DATABASE_URL, FACTORY_OPERATOR_KEY, FACTORY_WORKER_KEY. Deploy root as static site with Node function; bundling explicitly includes machines/**. Browser pages require /api/factory; GitHub Pages cannot supply this backend.

## 2026-12-24 commissioning evidence
14 local tests passed. Initial function deployment failed because Vercel did not trace the versioned prime import; explicit inclusion fixed it. Live HTTPS API rejected invalid credentials (401); two independent simulated station identities registered, contested one 10,000-limit order (200, 400), winner checkpointed and released, other station reclaimed attempt 2 at cursor 2,002, completed, inspected and delivered. Duplicate delivery returned same product ID. Download endpoint returned 1,229 primes. Final live count one product (product-12, prime-1), zero active workers. This commissioning product stays on the shelf. The live test used simulated identities in one execution environment, not two physical devices. Actual operator device commissioning still pending.
