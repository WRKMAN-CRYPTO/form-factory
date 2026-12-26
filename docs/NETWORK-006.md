# FACTORY-006 · Optics foundry

Adds two network cartridges, not a new production system. Existing machines, products and in-progress checkpoints remain intact. Installation adds machine/blueprint records on the first network command. No database schema, credentials or polling changes.

- Machine IDs: perception-001-v1 / perception-002-v1; order command createPerceptionOrder {perception:"001" | "002", quantity:1–20}.
- Work Room profiles copied from renderer-gray-001 and renderer-gray-002 at forge-testbench commit f77e44ae84bc6bc6ab82dc0d0eb4c93398fc81cf, only their global export names namespaced so both can run in one process.
- The immutable founder rotation starts at order seed modulo family count. Each item retains an independent seed, founder, slot and mutation generation; II alternates pure and hybrid breeding across cycles (30%, 50% or 70% donor weight before mutation). Mutation spread 25%.
- Batch checkpoint field profiles; independent regeneration checks the entire deterministic profile, not just a digest. Reject incomplete/forged checkpoints, wrong machine and stale claims. Delivered manifest carries exact shader parameters, lineage, scene identity and checksum. No AI calls or GPU requirements for workers.
- Visual quality is not automatically assessed. Read-only inspection passes only the profile recipe and checksum in a URL fragment to the original Work Room WebGL renderer. Original local selections are not read or changed; seed 77 and 488,862 scene triangles are checked. Export a single profile or the whole shipment.
- Production remains under the existing 20-order pilot cap. Reload HQ/worker tabs following deployment.
- Local test: npm test. Optional mobile Chromium end-to-end: node tests/perception-browser.cjs with Playwright and a working Chromium binary; it serves this repo and sibling work-room files using an isolated in-memory ledger. No production writes.

### 006.1 hotfix
The initial 006 deployment's function crashed before authorization: Vercel's dependency tracer omitted coordinator/protocol.js when the server import carried a browser cache-busting query. Removed URL queries from the entire API import graph; browser entry points remain versioned. Added a regression test for traceable server imports and clearer client diagnostics for non-JSON platform failures. No keys or ledger records are changed. Production smoke check must call /api/factory (expect HTTP 405 JSON for GET) rather than just opening the static page.
