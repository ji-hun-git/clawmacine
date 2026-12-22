# Contributing to Roll Call Crane

Contributions that improve classroom reliability, accessibility, projector legibility, or relay robustness are welcome.

## Local development

Serve the repository root with any static HTTP server:

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

Use the standalone preview pages in `tools/` when iterating on visual assets:

- `tools/animals.html` — every animal in every pose
- `tools/cans.html` — can label and physics preview
- `tools/claw.html` — claw close-up preview

## Verification before opening a pull request

Run the automated Node tests for the Last Class relay and state machine:

```bash
node --test server/last-class-relay/relay.test.mjs
node tools/last-class-state.test.cjs
```

If you modify `server/last-class-relay/`, check `server/last-class-relay/README.md` to keep the worker and `schema.sql` synchronized with the deployed Sites checkout.
