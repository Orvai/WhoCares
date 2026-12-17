# Local validation · 0.1.0

This review used invented observations and local browser files. No live assistant or remote artifact participated. The [Muse feasibility guide](muse/README.md) distinguishes documented features from verified operations.

## Results

| Check | Observed |
| --- | --- |
| Strict TypeScript | Passed with TypeScript 5.9.3 |
| Node tests | 73 passed, 0 failed. All 30 ordered scenarios passed, including nine rejection scenarios. |
| Input | All 29 named snapshots checked, including intentionally invalid records. Additional tests cover repeated JSON keys, precision, hostile content, malformed windows, depth, byte and array limits. |
| Pilot kit | First prompts work offline in both languages. Unexpected modes, paths and extra arguments fail. Both synthetic Space samples are rejected as v1 snapshots. The four committed HTML examples match the renderer. |
| Reports | 18 scenarios per language, both script-free HTML and Markdown. Two additional interactive states per language. The long example exposes all 122 decisions on demand. |
| Browser | Chromium 156.0.8078.4 with Playwright 1.58.2. All 40 HTML reports checked at 320, 390, 768 and 1440 CSS pixels. No subrequests, page errors or console errors observed in the report contexts. |
| Accessibility | 38 axe-core audits passed for the configured WCAG A/AA tags. The two stress pages were checked for overflow and counts separately. Tested keyboard navigation, native disclosures, filter announcements in the DOM, 200% root text, dark browser preference, print generation and 320 px reflow. |
| Interactive | Exact two-line copy in both languages with a simulated clipboard. Delayed success, denial, missing API, deselection, reload, report replacement, malformed payloads and blocked scripts were exercised. The system clipboard was untouched. |

## Reproduce

Run `npm run check` and `npm run test:browser` with the tools in [Contributing](../CONTRIBUTING.md). The browser run used an existing executable through `CHROMIUM_PATH`. Run `npm run examples` to refresh the four script-free examples. The gallery build writes a file manifest to `dist/SHA256SUMS`. From `dist/`, run `shasum -a 256 -c SHA256SUMS` to check that local build.

The [test](../test/report.test.ts) replaces the entire presentation script element with the literal `[PAYLOAD]`. It checks identical remaining bytes and verifies the inline script against its CSP hash. The two embedded JSON values must differ. The SHA-256 digests of the masked files were as follows.

| Language | State | SHA-256 |
| --- | --- | --- |
| English | Return | `b9c45e3a652569572c383f495d98eadfaae5c8c242fa87785fc640b79ec861a9` |
| English | Recovery | `b9c45e3a652569572c383f495d98eadfaae5c8c242fa87785fc640b79ec861a9` |
| Hebrew | Return | `aafe48243616d9736ae04a350dc330753f6610fcf5bc046eeddc678d21c98bc0` |
| Hebrew | Recovery | `aafe48243616d9736ae04a350dc330753f6610fcf5bc046eeddc678d21c98bc0` |

## Visual inspection

[Desktop comparison](images/desktop.png) · [English recovery](images/recovery.png) · [Hebrew recovery](images/recovery-he.png)

![Two 390 px views of the same report in English and Hebrew](images/mobile.png)

## Open questions

| Surface | Evidence still needed |
| --- | --- |
| Muse | Read-only inventory, permission scope, durable identity, linked attempts, a second private visit and an owner-confirmed decision. |
| Dot | Authorized metadata-only task access, coverage reporting, a useful text fallback and an independently matched prior observation. |
| Instinct | A new owner-authorized private rendering test, script policy, repeat visit, privacy, cache behavior and retention. |
| All hosts | Authentication, optional private persistence, deletion, pagination faults and concurrent writes. No installer or automatic action has been tested. |

A narrow Chromium viewport exercises layout only. Physical phones, Safari, Firefox, manual screen readers, actual browser zoom at 400%, actual OS clipboard integration and real assistant viewers remain untested. The 320 px viewport models the reflow width of a 1280 px viewport at 400%. Automated checks do not establish accessibility conformance.
