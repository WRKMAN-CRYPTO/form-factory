# form-factory
The base of operations for WRKMAN's digital manufacturing.

**FACTORY-001 — The Empty Factory.**

- [Headquarters](https://wrkman-crypto.github.io/form-factory/)
- [Worker terminal](https://wrkman-crypto.github.io/form-factory/worker/)
- [Architecture](docs/ARCHITECTURE.md)
- [Protocol](docs/PROTOCOL.md)
- [Factory ledger](docs/LEDGER.md)

Open Headquarters and one or more worker tabs in the same browser profile. Queue a test order, clock in a worker, claim, checkpoint, inspect and deliver. The receipt shelf is a record of successful protocol tests, not a production inventory.

This commissioning build requires no backend, credentials, LLM or paid service. IndexedDB persists a local mock coordinator; separate devices and browser profiles do **not** share it. No production machines are installed.

Local run: `npm start`, open http://localhost:8000. Unit tests: `npm test` (Node 20+). No npm install required for the application.
