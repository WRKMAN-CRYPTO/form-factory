# Factory Ledger

## 2026-12-24 · FACTORY-001
- Founded the separate FORM Factory repository, preserving its initial description.
- Decision: hybrid architecture, local compute and future central coordination; no backend selected.
- Decision: use an IndexedDB transaction for the same-browser mock; this is real atomic storage, but **not** a distributed backend.
- Decision: use a manually advanced, fixed receipt fixture to test the protocol without installing a machine or misrepresenting output. All receipts are explicitly test-only.
- Decision: session heartbeats and attempt-specific claim fencing; preserve checkpoints across release/expiry.
- Production output: zero. First machine remains uninstalled.
- Verification: all six Node protocol tests passed, including exclusive claims, inspection gating, exactly-once receipt delivery, fencing and checkpoint recovery. Chromium integration test could not launch locally: the executable wrapper is installed but its binary is missing. Browser test retained for a suitable environment.

### Published browser commissioning
- Verified the deployed explicit index.html and worker terminal in Chrome. Two worker sessions clocked in to the same station; simultaneous claim requests resulted in one claim and one rejection (`No queued test order`).
- Delivered receipt-8, reloaded Headquarters, and observed the persisted delivered order and receipt. Queued a second order, saved a checkpoint, released it by clocking out, reclaimed it under a second worker (attempt 2, checkpoint retained), and delivered receipt-19. Final observed counts: 0 online, 0 queued, 0 claims, 2 test receipts. These records exist only in the test browser.
- Visually inspected both live rendered interfaces at desktop size. The mobile CSS is implemented but the mobile-sized browser integration run remains unverified because local Chromium is missing its binary. The Pages root still served the earlier README during rollout; explicit `/index.html` served the verified interface.

### Mobile commissioning — operator screen recording
- Observed a complete additional test order on the operator's iPhone, from queued order through worker claim, checkpoint, inspection, delivery and clock-out. Headquarters advanced from 2 to 3 test receipts; final counts were 0 online, 0 queued, 0 active claims, 3 test receipts. An earlier delivered order also displayed attempt 2 with checkpoint saved.
- Both portrait interfaces rendered legibly in the recording, and the controls were usable. This is evidence of one real mobile browser workflow, not a cross-device test or an exhaustive mobile layout audit.
- UX observation: the operator must scroll substantially and switch browser tabs for manual test actions; a production worker should eventually handle its permitted cycle unattended, with headquarters focused on monitoring and exceptions.

## 2026-12-24 · FACTORY-002 — Prime foundry
- Installed the first deterministic machine, a bounded prime-list cartridge. Automatic worker cycle, numeric checkpoints, complete independent sieve acceptance, exact-once product receipt and JSON export. Manual fixture retained.
- Protocol v2 migrates v1 state in place; existing test records remain distinguishable from production. Old tabs must reload.
- Twelve Node tests passed: prior six commissioning tests plus six production tests. Known output: 9,592 primes through 100,000, last prime 99,991; corrupted artifacts rejected; checkpointed work recovered under a second claim; migration preserves old records.
- Same-browser only; no remote backend, no AI, no paid services. Mobile production and multiple physical devices not yet verified.

### Published production commissioning
- Live Chrome migrated the previous station and retained both test receipts. One prime worker clocked in once and autonomously delivered product-29 (5,133 primes through 50,000) and product-37 (1,229 primes through 10,000), with no manual worker steps between orders. Final state after clock-out and HQ reload: 0 workers online, 0 queued, 0 claims, 2 real products and 2 test receipts. Counts match known prime counts.
- The live UI included JSON download controls; export file contents were not independently downloaded/tested. Desktop rendering was inspected. Added a version query to stylesheet links after observing stale cached styling; this cache-busting change is not a fresh UI test. Mobile and cross-device production remain unverified.

### 002.1 — Storage resilience
- Operator reported dim order controls and missing earlier receipts on mobile; desktop reproduction loaded existing products and test receipts. Exact mobile cause remains unconfirmed.
- Kept IndexedDB name, version, and protocol schema unchanged. Idle snapshots are read-only except initialization, migration, or expiry; transactions have bounded timeouts and connection reopen; no write command is automatically replayed. Visible status reports errors, capacity, and app module load failures. Idle tabs poll less frequently; HQ refreshes on foregrounding.
- All twelve protocol tests passed. Mobile retest pending.

### 002.1 mobile retest
- Operator iPhone recording confirmed ledger connected, old orders survived, work advanced from 4% to 78% and delivered a 100,000-limit order; production count increased from five to six. Exact original mobile failure remains unconfirmed.

## 2026-12-24 · FACTORY-003
- Dedicated Neon project form-factory; Atelier untouched. Vercel HTTPS API, server-owned time, atomic revision CAS, role-separated codes, station credentials, bounded retries. Local 002.1 preserved. 14 local tests passed. Live API commissioning verified a two-station claim race, release and checkpoint recovery, independent acceptance, exactly-once delivery of 1,229 primes and product download. One commissioning product retained. Physical-device test pending. See [NETWORK-003](NETWORK-003.md).
