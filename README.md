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

## FACTORY-003 — network commissioning
[Network Headquarters](https://form-factory-five.vercel.app/network/index.html) · [Network prime station](https://form-factory-five.vercel.app/network/worker/?machine=prime) · [Commissioning notes](docs/NETWORK-003.md).
The local Pages version remains unchanged. Network pilot uses a dedicated Neon database and Vercel API. Access codes are supplied privately.
