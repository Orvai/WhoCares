# WhoCares

Your AI assistant takes care of you. Who takes care of your AI assistant? **WhoCares does.**

[עברית](README.he.md) · [Try the Muse review](docs/muse/README.md) · [Architecture](docs/architecture.md) · [Validation](docs/validation.md) · [Research](docs/references.md)

WhoCares helps you answer **“What changed in my assistant, and what should I check first?”** Its AI Doctor engine compares dated observations and explains which claims the evidence supports.

In the example below, sending email switched from asking every time to standing approval. A personal morning brief is paused. Sharing could not be checked. The two changed settings are worth reviewing. Neither proves that mail was sent or that a delivery was missed.

[![AI Doctor report showing two changes, a missing sharing inventory and an unconfirmed delivery](docs/images/review.png)](examples/hero.en.html)

## Start here

| Goal | How to try it | What works today |
| --- | --- | --- |
| See a report | Download and open the [English](examples/hero.en.html) or [Hebrew](examples/hero.he.html) example in a browser | Standalone offline HTML, even with scripts disabled |
| See how missing data is handled | Compare with the next visit in [English](examples/recover.en.html) or [Hebrew](examples/recover.he.html) | Each area has its own last complete date |
| Explore Muse support | Copy the [English](docs/muse/first.en.txt) or [Hebrew](docs/muse/first.he.txt) question into a private chat | A guided review of documented capabilities without GitHub access |
| Inspect the proposed skill | Read [SKILL.md](skill/ai-doctor/SKILL.md) and the [fictional exercise](skill/ai-doctor/references/example.md) | A small Markdown bundle for a later feasibility trial |

**Current scope** · The code runs on synthetic data. Muse installation, account access, private storage, reusable Spaces and recurring checks are unverified. Keep personal exports and credentials out of this project. There is no backend or telemetry.

## Run locally

From a checkout with Node.js 24 or newer, run these commands. The demo, tests and prompt helper require no package installation.

```sh
npm test
npm run demo
npm run --silent muse -- first en
```

Open `dist/index.html` for 18 scenarios in English and Hebrew, each in standalone HTML and compact Markdown. The gallery includes a failed review, an empty inventory, a change in scope and a long report. The final command prints a question for you to review and copy. It sends nothing.

1. In **How we know**, check the prior and current sending approval.
2. In **Background tasks**, distinguish process completion, source check and delivery.
3. In the recovery report, sharing compares 4 March with 2 March. The other areas compare 4 March with 3 March. The missing day stays visible.

An optional local interactive experiment lives in `dist/hero.interactive.en.html`. Filter changes and preview suggested checks before copying them. The page has no assistant connection. The Instinct label identifies a future rendering experiment.

## Architecture

```mermaid
flowchart LR
  F["Fictional snapshots"] --> V["Validate v1"]
  V --> C["Compare each complete area"]
  C --> P["Remove identity keys"]
  P --> H["Standalone HTML"]
  P --> M["Markdown"]
  P --> I["Local interactive demo"]
```

The proposed Muse integration adds a host adapter in front of validation and an optional private Space after projection. Its first goal is a verifiable answer about one recurring task. [Design decisions and milestones](docs/design.md) explain how automation, memory suggestions and approvals would work.

| Where | Responsibility |
| --- | --- |
| [contract](contract/snapshot.schema.json) · [fixtures](fixtures/) | Versioned observations, ordered scenarios and separate display samples |
| [src/contract.ts](src/contract.ts) · [src/compare.ts](src/compare.ts) | Validation, per-source references, replay, coverage and grouped changes |
| [src/present.ts](src/present.ts) · [src/report](src/report/) | Minimized demonstration views and bilingual rendering |
| [skill/ai-doctor](skill/ai-doctor/) · [docs/muse](docs/muse/) | Read-only pilot instructions and the evidence needed before integration |
| [test](test/) · [workflow](.github/workflows/check.yml) | Contract, comparison, prompt, rendering, accessibility and browser checks |

## Contribute

See the [developer guide](CONTRIBUTING.md) for the pinned tools, browser suite and an example change. Read the [privacy boundaries](SECURITY.md) before proposing any new input. The [research register](docs/references.md) covers design references and attribution.

## License

WhoCares is available under the [MIT License](LICENSE). The npm package stays private to prevent accidental registry publication.
