# Passage Gray 014 — Unified aperture contract

Schema: aperture-contract-001. Each directed aperture has stable id, parentId, destinationId, four ordered local rectangular corners, enabled and independent Boolean view/cargo/player permissions. Parent W and transform come exclusively from spatial-001. Resolve world geometry once for consumers. Destination enabled is required; destination outgoing permission is not required for arrival. No automatic reciprocal connection.

Legacy import is non-destructive: original ledger (including cargo and window camera settings) is retained verbatim as JSON data; synthetic spatial parents and directed apertures are generated. Legacy frames are placeholders, not registered artifacts. One-way outlets retain view permission but cannot send cargo or players. Existing Rift is not modified. Adapter assumes validated legacy saves; it is not a replacement for legacy cargo validation.

Rigid passage currently requires equal rectangular world-space openings. Independent resizing and skew from nonuniform parent scale may make mapping unavailable (throws); do not silently distort velocity or geometry. Legacy windows with different dimensions therefore cannot yet use this mapping; their original camera settings remain in legacy data. No scale-changing passage policy selected. Rendering, crossing, collisions, held cargo, persistence integration and UI remain future work.

Bench: 100 generated legacy pairs cycling three modes, five assertions each (original preservation, reverse cargo permission, player permission, transformed identity/world/centroid, vector speed). These are synthetic fixtures, not actual user saves. No browser test in 014.

Next: 015 consume the same resolved frames for rendering and traversal in isolated gray room.
