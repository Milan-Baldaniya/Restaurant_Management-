# Foundations

Tokens, theme and the token → MUI bridge. Built in Phase A.

theme/ at the library root holds the generated token maps and the MUI theme; this folder takes foundation-level primitives (surface, state layer, focus ring) if Phase B needs them.

Phase B writes one folder per component here: `<Component>/` containing the component, all its
variants, and a showcase/stories file. Nothing is built yet — see `../../LEDGER.md` for the queue
and `../../VARIANT-COVERAGE.md` for each component's target matrix.
