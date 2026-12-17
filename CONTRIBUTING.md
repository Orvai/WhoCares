# Contributing to WhoCares

Use invented data throughout development. Leave personal exports, account identifiers, screenshots of real assistants, credentials and private URLs outside the project. Build regression cases from a minimal fictional example.

## Start with a scenario

A useful first change is a test where an attempt succeeds technically and the source check is blocked. The report should show both facts and keep delivery separate. [Comparison tests](test/compare.test.ts) exercise this distinction. Add a check of the final wording in [report tests](test/report.test.ts) or try a different combination of evidence.

1. Choose a baseline in [snapshots.json](fixtures/snapshots.json). For a new observation, use a unique scan ID and a later capture time. Reuse an entity key only for the same fictional entity in the same scope.
2. Add the expected sequence to [scenarios.json](fixtures/scenarios.json). Check references, grouped field pairs, coverage gaps and flags. Rejections should leave state untouched.
3. For a new gallery entry, add its identifier to `gallery` in [fixtures.ts](src/fixtures.ts) and its two titles to [demo.ts](src/demo.ts). Keep user-visible wording in both languages.
4. Include what someone can decide, what evidence supports it and one thing the evidence cannot establish. A coverage gap must remain visible.

## Checks

Use Node.js 24 or newer. The renderer and core tests only need Node. The browser test needs Playwright, Chromium and axe-core.

```sh
npm ci --ignore-scripts
npm run check
npx playwright install chromium
npm run test:browser
```

An existing compatible Chromium executable can be selected using `CHROMIUM_PATH` instead of installing one. Browser tests use a fresh offline context, simulated clipboard and local files. Inspect the English and Hebrew screenshots in `artifacts/`. Test with scripts off and the keyboard, then check the change in Markdown.

The suite compares the four committed reports byte for byte with the renderer. Run `npm run examples` after a change to the checked-in pages. Review the four HTML files in `examples/` against the generated reports. Keep other generated reports under ignored `dist/`. Never add a real snapshot to reproduce a bug.

## Interactive preview

Only two reviewed presentation payloads per locale are accepted. When the *presentation data* intentionally changes, inspect `island(present(example(id), locale))` locally, verify every field and update the corresponding SHA-256 entry in [interactive.ts](src/report/interactive.ts). Changes to presentation text or styles should require no new payload digests. Keep the masked-template equality test and browser tampering tests in place.

## Muse feasibility

Read the [pilot guide](docs/muse/README.md) before testing the [skill bundle](skill/ai-doctor/SKILL.md).
Keep the initial prompt independent of GitHub. Review both languages with
`npm run --silent muse -- first he` and `npm run --silent muse -- first en`.
The link exercise is for a reviewed public revision only. It requires a Git checkout
with committed skill files. Never ask another person to reveal a private account or token.

A change to host behavior needs a synthetic positive case, a case where access is missing,
and the fallback shown to the owner. Describe the evidence for the relevant actor and
keep unverified assumptions in the [integration design](docs/design.md).
Consult the [research and attribution register](docs/references.md) for upstream terms.

## Scope

Read the [architecture](docs/architecture.md) and [privacy boundaries](SECURITY.md) before proposing a new adapter. Provide evidence for each claimed capability separately. This prototype does not request credentials or grant access to assistant accounts.
