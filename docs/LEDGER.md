# Factory Ledger

## 2026-12-24 · FACTORY-001
- Founded the separate FORM Factory repository, preserving its initial description.
- Decision: hybrid architecture, local compute and future central coordination; no backend selected.
- Decision: use an IndexedDB transaction for the same-browser mock; this is real atomic storage, but **not** a distributed backend.
- Decision: use a manually advanced, fixed receipt fixture to test the protocol without installing a machine or misrepresenting output. All receipts are explicitly test-only.
- Decision: session heartbeats and attempt-specific claim fencing; preserve checkpoints across release/expiry.
- Production output: zero. First machine remains uninstalled.
- Verification: all six Node protocol tests passed, including exclusive claims, inspection gating, exactly-once receipt delivery, fencing and checkpoint recovery. Chromium integration test could not launch locally: the executable wrapper is installed but its binary is missing. Browser test retained for a suitable environment.
