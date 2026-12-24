# Factory architecture · 001

## Founding principles
- The Work Room invents and experiments. The Factory manufactures from approved, versioned blueprints. It does not modify Work Room artifacts.
- The operator's experience can feel like an idle game. Its counters must represent actual measured work, not invented offline progress.
- Worker devices perform computation locally. A future central coordinator handles authoritative orders, leases, storage and receipts. Never trust the browser clock or client permissions in that future coordinator.
- A machine is a replaceable, versioned cartridge; a worker is a session, not an AI model. Intelligence is useful for inventing, reviewing and handling exceptions, not required for ordinary production.
- Simplicity first. No paid service, AI calls, production machinery, external backend, authentication, or arbitrary remote code execution in 001.

## Six objects
| Object | Responsibility |
|---|---|
| Station | Physical browser/device installation identity; local ID today. |
| Worker | Clocked-in execution session, station ID, last heartbeat. |
| Machine | Versioned execution capability (001: test fixture metadata only). |
| Blueprint | Versioned instructions and acceptance requirements for a machine. |
| Order | Immutable machine/blueprint version references, mutable state, checkpoint, attempt and lease. |
| Product | Immutable accepted receipt, order/worker/station and version provenance. In 001 all records have kind=test. |

## Boundaries
Headquarters queues test orders and observes real state. Worker UI sends commands. Both use coordinator/local.js, which serializes commands inside a single IndexedDB read-write transaction. coordinator/protocol.js implements pure state transitions; it does not know about the browser. The mock is authoritative only within one browser storage partition and intentionally not a security boundary. Refreshing a worker creates a new session; the old session expires after 30 seconds without heartbeat. Reloading HQ retains state. IndexedDB deletion/private-mode storage restrictions can erase or block the mock.

A real coordinator must enforce authentication, station identity, server-owned time, atomic claims and receipt integrity. Workers must never receive backend secrets, arbitrary executable orders, or unrestricted access to the operator's files. Production needs bounded work, pause/cancel, artifact validation, immutable content hashes/source ancestry and resource limits. These are requirements, not implemented features.

## Next gate
Install one boring deterministic prime-number machine. Verify deterministic output locally, then introduce a minimal network coordinator and verify exclusivity on two physical devices before committing to production infrastructure. No production throughput until this gate passes.

## 002: local manufacturing
The first machine is Prime foundry, a deterministic, bounded cartridge. Workers select a machine when registering; the coordinator assigns only matching orders. The worker advances up to 2,000 candidates per tick using trial division; inspection checks the entire list against a separate sieve. The accepted artifact includes every prime in the inclusive range and its count, machine/blueprint versions, order, claim attempt, worker and station identity. Compute time is a worker-reported local measurement, not independently verified.

The same browser storage remains authoritative only locally. This UI is not a hostile-client security boundary, nor a guarantee that a sleeping device will continue working. A paused worker retains its claim until clock-out or expiry; its numerical checkpoint resumes under the next claim. A corrupted checkpoint fails inspection and requires operator intervention; no automatic repair is implemented. Storage is bounded to 200 orders total and 50 production orders in this commissioning build.
