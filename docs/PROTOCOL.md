# Protocol v1

Commands are plain objects addressed to the coordinator. All command results are `{state,result}`; invalid commands reject. State and command inputs are JSON-compatible. Only the coordinator mutates persistent state.

| type | Input fields | Effect |
|---|---|---|
| snapshot | — | Sweep expired leases and sessions; return state |
| register | workerId | Start/restart session |
| heartbeat | workerId | Refresh session and its claim lease |
| clockOut | workerId | Release claim, mark offline |
| createTestOrder | — | Queue a test-only order referencing fixed versions |
| claim | workerId | Atomically claim oldest queued order |
| checkpoint | workerId, orderId, token | Save fixed protocol checkpoint |
| inspect | workerId, orderId, token, receipt | Accept only fixed test receipt after checkpoint |
| deliver | workerId, orderId, token | Create exactly one test receipt after inspection |

Order: queued → claimed → manufacturing (checkpoint) → inspected → delivered. The names describe the future lifecycle; no manufacturing occurs in this build. A worker has at most one lease. Each claim receives an attempt-specific token. The lease expires 30 seconds after claim/heartbeat; neither expired nor superseded tokens can mutate an order. Release/expiry returns it to queued, preserves checkpoint, clears inspection. Delivery retries of the same accepted claim return the original receipt. The token is a fencing identifier, not an authentication secret.

The worker manually advances the test fixture; there is no background manufacturing. A closed/throttled worker stops renewing; the next coordinator transaction reaps expired claims. Event IDs are monotonically increasing within the local ledger. The mock uses local time and browser storage, so it does not protect against a malicious client or the local system clock changing. The test fixture accepts only the literal FORM-001 HANDSHAKE; it proves transition handling, not independent verification of a real artifact.

A network adapter will eventually replace local.js, using authoritative server timestamps, transactions, identity, command validation and durable artifact storage. Cross-device access, recovery on power loss beyond the guarantees of IndexedDB, and production security are not claims of 001.

## Protocol v2 (FACTORY-002)
Version 1 data is migrated additively, preserving the station, workers, orders, events and test receipts. Old loaded v1 scripts reject the v2 state; reload old tabs. The storage database name stays unchanged.

- `register`: optional machineId (defaults to protocol-fixture for backward compatibility). Claims are machine-specific.
- `createPrimeOrder`: integer limit 100–100000, range [2, limit].
- `checkpoint`: for production, sends {next, primes, computeMs}. Cursor advances by at most 5,000; prior prefix stays unchanged. The worker uses 2,000-candidate chunks. Reclaims resume at the persisted cursor. The coordinator rejects malformed or regressed checkpoints.
- `inspect`: for production, require complete cursor and exact equality to the independent sieve result, including ordering, completeness and no composites.
- `deliver`: writes one production record with artifact {format, from, to, primes}, count, provenance and reported computeMs. Same-claim retries are idempotent; test receipts remain distinct.
