# WhoCares

Your AI assistant takes care of you. Who takes care of your AI assistant? **WhoCares does.**

[עברית](README.he.md) · [Architecture](docs/architecture.md) · [Test results](docs/validation.md)

**What changed in your AI assistant since the last check?**

Email approval changed from asking every time to standing permission. A morning brief is paused. The assistant couldn’t check sharing. AI Doctor puts the two changes, the missing evidence and the next checks on one page.

**Offline prototype · Synthetic data only.** No account, API key, server, hosted model or browser extension required. No live assistant is connected.

[![Review showing two changes, the missing sharing inventory and an unconfirmed delivery](docs/images/review.png)](examples/hero.en.html)

## Try it in a minute

Download the project and open one of the files below in a browser. Each HTML file stands alone and works with JavaScript disabled.

| Start here | English | עברית |
| --- | --- | --- |
| 3 March · Two changes, sharing unavailable | [Review](examples/hero.en.html) | [סקירה](examples/hero.he.html) |
| 4 March · Sharing visible again | [Recovery](examples/recover.en.html) | [חזרת הגישה](examples/recover.he.html) |

1. Expand **How we know** on the sending approval. The prior setting asked every time. The report cannot tell whether mail was sent.
2. Open **Background tasks**. The last observed run completed its source check. Delivery is still unconfirmed.
3. In the recovery report, compare the dates beside sharing and permissions. The gap on 3 March remains visible. The unchanged audience on 2 and 4 March tells us nothing about the intervening day.

## Build the gallery

With Node.js 24 or newer, from the project directory, run the following command. No packages need to be installed to generate the reports.

```sh
npm run demo
```

Open `dist/index.html` for 18 scenarios in English and Hebrew. Every scenario has an HTML report and a compact Markdown version. The gallery also includes first use, partial results, verified empty lists, a failed scan, a scope change and a long list.

For the **optional interactive preview**, open `dist/hero.interactive.en.html`. Filter changes, select checks and review the exact text before copying. The page never sends a message. Open `dist/recover.interactive.en.html` to see the same template with different data and no carried-over selections. The name Instinct identifies an experiment in local rendering. Host support is unverified.

## How it works

The [v1 contract](contract/snapshot.schema.json) describes inventories of schedules, grants, sharing and memory totals. Run records are separate observations. The [comparison engine](src/compare.ts) matches complete records within a single platform, profile and scope. It retains a separate reference date for each area while processing the example.

The [presentation layer](src/present.ts) removes internal identifiers. A shared set of [localized descriptions](src/report/copy.ts) supplies the standalone page, text summary and optional interactive page. The demo accepts only named synthetic examples. Do not put personal exports in this directory.

## Develop

```sh
npm test
npm ci --ignore-scripts
npm run check
npx playwright install chromium
npm run test:browser
```

`npm test` runs without dependencies. The remaining commands install the pinned development tools, type-check the project, rebuild the reports and run browser checks. See [Contributing](CONTRIBUTING.md) for a small first change and [Privacy and boundaries](SECURITY.md) for the constraints on future adapters.

## Status

Local review build 0.1.0. Account access, recurring collection, private storage and assistant installation remain unverified. An open-source license and public release are pending an owner decision.
