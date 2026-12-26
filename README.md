# form-factory
The base of operations for WRKMAN's digital manufacturing.

**FACTORY-002 — Prime foundry.** 001 commissioning fixture preserved.

- [Headquarters](https://wrkman-crypto.github.io/form-factory/index.html)
- [Worker terminal](https://wrkman-crypto.github.io/form-factory/worker/)
- [Architecture](docs/ARCHITECTURE.md)
- [Protocol](docs/PROTOCOL.md)
- [Factory ledger](docs/LEDGER.md)

Open Headquarters and one or more worker tabs in the same browser profile. Queue a test order, clock in a worker, claim, checkpoint, inspect and deliver. The receipt shelf is a record of successful protocol tests, not a production inventory.

This commissioning build requires no backend, credentials, LLM or paid service. IndexedDB persists a local mock coordinator; separate devices and browser profiles do **not** share it. Prime foundry is installed in 002.

Local run: `npm start`, open http://localhost:8000. Unit tests: `npm test` (Node 20+). No npm install required for the application.

## FACTORY-002 — Prime foundry

[Prime worker](https://wrkman-crypto.github.io/form-factory/worker/?machine=prime).
Queue an inclusive range (2 to an upper limit from 100 to 100,000) at Headquarters, open a prime worker, and clock in once. It automatically claims matching orders, computes in bounded chunks, saves resumable checkpoints, independently inspects the entire list, and delivers a downloadable JSON product. Clock out to stop and release an in-progress claim.

The manual test fixture remains available at the original worker URL. Local data migrates from protocol v1 to v2 without deleting orders or receipts. Reload old tabs before working. No cross-device coordinator yet. Browser suspension may interrupt work; a new worker can resume a saved checkpoint after lease expiry.

## FACTORY-004 — Grass nursery (network)

- [Network Headquarters](https://form-factory-five.vercel.app/network/index.html)
- [Grass worker](https://form-factory-five.vercel.app/network/worker/?machine=grass)

One shipment order contains 1–20 uniquely seeded colonies, 40–900 tufts per colony, using approved Work Room bloodlines 007, 003, 016. Workers checkpoint in two-colony batches, the coordinator independently regenerates the expected placement manifests, and verified shipments appear on the grass shelf. Inspect each colony in the separate read-only 3D viewer or download fully expanded layout JSON. No intelligence/model inference, no imported art or external service beyond the existing coordinator. Existing Prime and test machines remain available.

## FACTORY-005 — Tree nursery (network)

Three order recipes, one manufacturing workflow. [Headquarters](https://form-factory-five.vercel.app/network/index.html) · [Broadleaf worker](https://form-factory-five.vercel.app/network/worker/?machine=broadleaf) · [Conifer worker](https://form-factory-five.vercel.app/network/worker/?machine=conifer) · [Palm worker](https://form-factory-five.vercel.app/network/worker/?machine=palm).

Each order makes 1–20 seeded descendants (default 20) of its preserved Work Room parent, with 15% genome mutation and fixed recursive depth. Workers use the same bounded checkpoint, lease, independent regeneration and delivery path as grass. Inspect individual delivered forms, toggle foliage and export the full FORM recipe/OBJ/MTL. See [005](docs/NETWORK-005.md).

## FACTORY-006 — Optics foundry (network)

[Headquarters](https://form-factory-five.vercel.app/network/) · [Perception I worker](https://form-factory-five.vercel.app/network/worker/?machine=perception-001) · [Perception II worker](https://form-factory-five.vercel.app/network/worker/?machine=perception-002).

Manufacture 1–20 exact seeded renderer recipes per shipment. Both use the existing production cartridge, checkpoint, lease and independent regeneration path. Perception I rotates four founding looks; Perception II rotates six founding techniques, mutating or crossbreeding at 25% spread. Inspect the delivered profile using its original Perception renderer on fixed First Valley (seed 77). Workers produce recipes rather than screenshots; no GPU or inference is required for manufacture. See [006](docs/NETWORK-006.md).
