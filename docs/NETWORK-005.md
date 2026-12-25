# FACTORY-005 · Tree nursery

Three new recipes, not three new production systems.

- Broadleaf 001: G008 A, 566 triangles.
- Conifer 001: G011 A, 798 triangles.
- Palm 001: G008 A, 990 triangles.

All three exact original export files, the parent catalog, the Tree Gray Room generator and actual FORM engine are vendored from forge-testbench, commit 16b4108778b2a6d83fdb1b64c3f16421b05fc413. The existing Work Room source/assets are untouched. The canonical approved exports are never mutated. Each tree shipment includes 1–20 descendants at 15% variation; depth and geometry seed preserve the parent grammar. The order seed deterministically drives unique specimen seeds. Bounded validation rejects invalid forms; should four deterministic attempts fail, the worker stops instead of shipping bad geometry. No external intelligence or extra database required.

The shared batch module handles repeatable manufacture, checkpoint prefixes, independent regeneration, inspection and delivery for grass and trees. Existing grass checkpoints and manifests retain their original formats. Tree artifacts store compact genomes, parent hashes, exact seeds, topology counts and quantized mesh checksums; actual OBJ/MTL and FORM recipe are reconstructed on export. The 1e-5 m quantization is for the noncryptographic mesh checksum only, not the exported geometry. Machine geometry inspection checks closed shell topology/orientation, nondegenerate triangles and the FORM budget; aesthetic quality is reserved for humans. Read-only inspection runs FORM's actual software renderer, with orbit, zoom and foliage visibility.

001/002 local storage remains separate. Network migration is additive, no schema change, same 20-order total cap and 32-worker cap. Existing access codes and pending grass/prime/test orders remain valid. Reload old worker/HQ tabs before using the new recipes. No production orders are created automatically.
