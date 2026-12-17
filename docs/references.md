# WhoCares research and attribution

[WhoCares](../README.md) · [Architecture](architecture.md) · [Validation](validation.md)

Reviewed 17 December 2026. AI Doctor is the name of the WhoCares diagnostics engine and proposed Muse skill. These sources explain the design choices and the tests a Muse integration would need to pass.

- **Provider documentation** describes a feature for a specific user or execution context. A custom skill needs its own evidence of access.
- **Community projects** show how their authors packaged or implemented a workflow. Their layouts and tool names can change.
- **Evaluation studies** suggest questions we can test with synthetic examples. Results on other assistants do not predict results on Muse.

## What the Muse documentation establishes

| Source | What it describes | What AI Doctor still needs to verify |
| --- | --- | --- |
| [Muse](https://muse.ai/) · [Engineering overview](https://muse.ai/blog/security-and-safety-for-ai-agents-our-approach-with-muse) | A persistent cloud environment, custom skills, subagents and scheduled work | Which operations a skill can perform in a conversation, a delegated task and a background run |
| [Getting started](https://www.meta.com/help/superintelligence/1331373868832401/) · [Channels](https://ai.meta.com/muse/) | Ongoing conversations, side chats and multiple ways to reach Muse | Whether a new conversation has the same verified owner, agent, workspace and private audience |
| [Built-in skills and Ideas](https://www.meta.com/help/superintelligence/2797651547267109/) · [Gadget SDK community catalog](https://github.com/facebookincubator/muse-gadget-sdk/blob/main/skills/README.md) | Skill discovery, owner-visible Activity and a repository-link workflow for community device skills | Package integrity, custom registration, explicit invocation and natural selection, each tested independently |
| [Spaces](https://about.fb.com/news/2026/11/introducing-spaces-customize-muse-app/) · [Artifacts](https://www.meta.com/help/superintelligence/2074655449783957/) | Conversational Space creation, scheduled appearance, connected data refresh and a separate artifact library | Whether a skill can refresh the same private Space, preserve owner edits and avoid a duplicate update |
| [Connectors](https://www.meta.com/en-gb/help/superintelligence/1687253048996149/) · [Approval controls](https://www.meta.com/en-gb/help/superintelligence/1385290430137537/) · [Privacy](https://muse.ai/security-and-privacy) | Connection settings, action approvals and possible retention after disconnect | Which sources establish account linkage, access scope, approval, observed use and retained information independently |
| [Personalization](https://www.meta.com/help/superintelligence/995796179982326/) · [Data controls](https://www.meta.com/help/superintelligence/2225571704857152/) | Sources of personalization and owner controls for memory | Which owner-selected sources a skill can review and whether a proposed organization improves recall |
| [Scheduling](https://www.meta.com/help/superintelligence/1484325780075655/) · [Product design](https://muse.ai/blog/how-we-designed-muse) | Recurring tasks, upcoming work, edits and cancellation | A supported way to identify personal schedules, link attempts to tasks and confirm outcomes |
| [Confidential VM](https://www.meta.com/help/superintelligence/947796291517569/) · [Usage entitlements](https://www.meta.com/help/subscriptions/28153473374286914/) | Environment transitions can affect installed code and connections. Usage depends on several inputs. | Whether code and state survive a transition and which usage units the host can report for a specific task |

A scheduled appearance can display an old report. A fresh report needs a dated observation and a verified update. When the audience or update path is uncertain, the design falls back to a private text summary in a verified owner conversation.

## Design precedents

The references below inform original work. The license links apply to the cited upstream material. Marketplace listings, hosted services, brands and datasets can have separate terms.

### Packaging and maintenance

- **[Dr Eggbot by Lauren Tan](https://grok.com/marketplace/bots/dr-eggbot-v2)** describes a short intake, explicit limits on the job and verification after creation. Ask only for missing preferences and confirm the installed result. The listing describes Grok behavior. No reuse license was verified for the complete bot definition.
- **[BotKits](https://github.com/botkitsdev/botkits/blob/0c1bfc0eccaf8979086d00bd8f1095d6db5a3dcf/skills/bots/botkits-skill-upgrade-check/SKILL.md)** compares pinned revisions with matched tasks. Include missing inputs, near misses and costly mistakes. Its [event plan](https://github.com/botkitsdev/botkits/blob/0c1bfc0eccaf8979086d00bd8f1095d6db5a3dcf/skills/bots/botkits-event-wake-plan/SKILL.md) adds duplicate and hostile events. [MIT](https://github.com/botkitsdev/botkits/blob/0c1bfc0eccaf8979086d00bd8f1095d6db5a3dcf/LICENSE) · [Third-party notices](https://github.com/botkitsdev/botkits/blob/0c1bfc0eccaf8979086d00bd8f1095d6db5a3dcf/THIRD_PARTY_NOTICES.md).
- **[ExaltedTunic Muse Skills](https://github.com/ExaltedTunic/muse-skills/tree/69edb72f3dd7908e11ec4ac07ca87faeafea0f81)** packages related instructions, configuration examples and scripts together. Review every shipped file for private content and keep owner settings outside the release. [MIT](https://github.com/ExaltedTunic/muse-skills/blob/69edb72f3dd7908e11ec4ac07ca87faeafea0f81/LICENSE).
- **[Anthropic Agent Skills](https://www.anthropic.com/research/equipping-agents-for-the-real-world-with-agent-skills)** uses progressive disclosure. Keep the entry instructions short and load details on demand. Test [selection](https://github.com/anthropics/skills/blob/main/skills/skill-creator/scripts/run_eval.py) separately from output quality. The [skill creator](https://github.com/anthropics/skills/blob/main/skills/skill-creator/LICENSE.txt) uses Apache-2.0. The [format repository](https://github.com/agentskills/agentskills#license) distinguishes Apache-2.0 code and CC BY 4.0 documentation.

### Memory and personalized skills

- **[Memory Curator](https://github.com/Rick-newbit/memory-curator/blob/067267236d187e28af2c4a29425a14fa2b967624/SKILL.md)** organizes information around future retrieval. Test a specific recall problem before recommending a change. Leave conflicts unresolved until evidence or owner confirmation settles them. [MIT](https://github.com/Rick-newbit/memory-curator/blob/067267236d187e28af2c4a29425a14fa2b967624/LICENSE).
- **[Memory Hygiene](https://github.com/ExaltedTunic/muse-skills/blob/69edb72f3dd7908e11ec4ac07ca87faeafea0f81/skills/agent-workflow/memory-hygiene/scripts/memory_audit.py)** in ExaltedTunic’s collection measures structure and Unicode-normalized repetition. Count candidate duplicates without exposing excerpts. Preserve dates and negation, and mark unreadable inputs as gaps. [MIT](https://github.com/ExaltedTunic/muse-skills/blob/69edb72f3dd7908e11ec4ac07ca87faeafea0f81/LICENSE).
- **Skill Miner** has several namesakes. [AltrinaAI](https://github.com/AltrinaAI/skill-miner/blob/f41550883ae40bdef67ef5a36f4c152b77813afe/skills/skill-miner/SKILL.md) checks repeatability and feedback. [xwmxcz](https://github.com/xwmxcz/skill-miner/blob/6c03d9b3f7a7f29de5ea811e26c1640cec46397f/src/skill_miner/miner.py) groups tool sequences. Count independent owner requests and exclude retries, generated suggestions and duplicate observations. [Altrina MIT](https://github.com/AltrinaAI/skill-miner/blob/f41550883ae40bdef67ef5a36f4c152b77813afe/LICENSE) · [xwmxcz MIT](https://github.com/xwmxcz/skill-miner/blob/6c03d9b3f7a7f29de5ea811e26c1640cec46397f/LICENSE). The [commercial listing](https://www.agensi.io/skills/skill-miner) is a separate offering.
- **[Chat2Skill](https://github.com/rxa3c/chat2skill/blob/f84a2c04e3982d6fc25f7321edf2fdd87ab3eaab/scripts/chat2skill/memory_client.py)** separates retrieval, learning and [maintenance](https://github.com/rxa3c/chat2skill/blob/f84a2c04e3982d6fc25f7321edf2fdd87ab3eaab/scripts/chat2skill/maintenance.py). Bound the evidence supplied to the host model and review proposed changes before use. Its cloud client and transcript hooks are outside AI Doctor’s design. [MIT source](https://github.com/rxa3c/chat2skill/blob/f84a2c04e3982d6fc25f7321edf2fdd87ab3eaab/LICENSE).
- **[Hermes Agent](https://github.com/NousResearch/hermes-agent/blob/main/tools/skill_usage.py)** distinguishes skill activity from [curation decisions](https://github.com/NousResearch/hermes-agent/blob/main/skills/AGENTS.md). Track selection, execution and verified benefit separately. [MIT with a credential caveat](https://raw.githubusercontent.com/NousResearch/hermes-agent/main/LICENSE).
- **[Letta MemFS](https://docs.letta.com/concepts/memfs)** separates frequently loaded context from deferred material. After [synchronization](https://github.com/letta-ai/letta-code/blob/main/src/skills/builtin/syncing-memory-filesystem/SKILL.md), test whether a fresh conversation can retrieve the new fact. [Letta Code uses Apache-2.0 with branding exclusions](https://raw.githubusercontent.com/letta-ai/letta-code/main/LICENSE).

### Reliability and evaluation

- **[OpenClaw](https://docs.openclaw.ai/automation/cron-jobs/how-it-works)** models scheduled occurrences and [delivery](https://docs.openclaw.ai/automation/cron-jobs/delivery) separately. Preserve the distinction between a planned check, a successful process and a confirmed delivery. [Cron schema](https://github.com/openclaw/openclaw/blob/main/packages/gateway-protocol/src/schema/cron.ts) · [MIT](https://raw.githubusercontent.com/openclaw/openclaw/main/LICENSE).
- **[SkillsBench](https://arxiv.org/abs/2602.12670)** and its [independent reanalysis](https://arxiv.org/abs/2611.33943) motivate matched tests with and without a skill. Use independent success criteria, count failures and report results per task. The [harness](https://github.com/benchflow-ai/skillsbench) identifies Apache-2.0. No benchmark tasks or graders are bundled.
- **[LongMemEval](https://arxiv.org/abs/2410.10813)** motivates separate checks of retrieval, temporal ordering, corrections, cross-session reasoning and abstention. Use fictional cases that include outdated facts and questions with no known answer. [Original repository](https://github.com/xiaowu0162/LongMemEval) and [cleaned data](https://huggingface.co/datasets/xiaowu0162/longmemeval-cleaned) identify MIT. [V2](https://github.com/xiaowu0162/LongMemEval-V2) identifies Apache-2.0.

## Additional checks for contributors

| Question | Evidence and decision |
| --- | --- |
| Which descriptor does Muse use? | ExaltedTunic’s [Markdown metadata](https://github.com/ExaltedTunic/muse-skills/blob/69edb72f3dd7908e11ec4ac07ca87faeafea0f81/skills/agent-workflow/memory-hygiene/SKILL.md) and [YAML descriptor](https://github.com/ExaltedTunic/muse-skills/blob/69edb72f3dd7908e11ec4ac07ca87faeafea0f81/skills/agent-workflow/memory-hygiene/skill.yaml) use different identifiers. Compare [inuro’s relay](https://github.com/inuro/muse-chat-relay/tree/d4ccea8fb7ec33b8414b7a8faff37c6522953484) and [TScadden’s setup](https://github.com/TScadden/muse-skills/blob/8ac859992e0f5e071d2b0c70e21dd7a524343a5f/SETUP.md). Test one variant at a time and check for duplicate registration. |
| Did a resource disappear? | [Drive change semantics](https://developers.google.com/workspace/drive/api/reference/rest/v3/changes) and [Graph pagination](https://learn.microsoft.com/en-us/graph/delta-query-overview) illustrate lost access and incomplete pages. Require complete comparable scopes before reporting visibility changes. |
| Why show a change? | [Open Agent Passport](https://github.com/laryaa/open-agent-passport) compares deployment settings and permissions. For a personal assistant, explain the consequence for the owner and give one way to verify it. |
| Can a scheduled run repeat? | [Kubernetes scheduling](https://kubernetes.io/docs/concepts/workloads/controllers/cron-jobs/) and [Google SRE monitoring](https://sre.google/sre-book/monitoring-distributed-systems/) motivate deduplication by scheduled occurrence and verification of user-visible outcomes. |
| What can a report reveal or trigger? | [W3C privacy principles](https://www.w3.org/TR/privacy-principles/) and [OWASP guidance on excessive agency](https://genai.owasp.org/llmrisk/llm062025-excessive-agency/) support a minimized display model with no action authority. Use [WCAG 2.2](https://www.w3.org/TR/WCAG22/) for keyboard, contrast and reflow checks. |
| How should an update be checked? | [GitHub immutable releases](https://docs.github.com/en/code-security/concepts/supply-chain-security/immutable-releases) and [The Update Framework](https://theupdateframework.io/docs/security/) inform version pinning, verification of release origin and rejection of stale updates. |

## Reuse and attribution

The proposed Muse package uses original instructions, logic, examples and templates. None of the projects or benchmark datasets above is a proposed runtime dependency. The [development lockfile](../package-lock.json) records tools used for the local demo and tests.

- [TypeScript](https://github.com/microsoft/TypeScript/blob/main/LICENSE.txt) and [Playwright](https://github.com/microsoft/playwright) use Apache-2.0. [axe-core](https://github.com/dequelabs/axe-core) uses MPL-2.0.
- The lockfile lists MIT for [Node type definitions](https://github.com/DefinitelyTyped/DefinitelyTyped), [undici-types](https://github.com/nodejs/undici) and optional [fsevents](https://github.com/fsevents/fsevents).
- A host-provided interpreter remains subject to its own terms. Review the exact [Python](https://docs.python.org/3/license.html) or [Node.js](https://github.com/nodejs/node/blob/main/LICENSE) build and bundled component notices before any redistribution.

Before including external material, record its exact revision, file, copyright holder, license, upstream notices, modifications and distribution format. Check bundled dependencies and assets separately. If the [rights are unclear](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/licensing-a-repository), leave the material out.

| Upstream terms | What to preserve when redistributing covered material |
| --- | --- |
| [MIT](https://opensource.org/license/mit) | Copyright and permission notices for copies or substantial portions |
| [Apache-2.0](https://www.apache.org/licenses/LICENSE-2.0) | The license, applicable notices, attribution from any relevant NOTICE file and a clear indication of modified files |
| [MPL-2.0](https://www.mozilla.org/en-US/MPL/2.0/FAQ/) | File-level notices and access to covered source, including instructions for obtaining it when distributing executable forms |
| [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | Appropriate credit, a license link and an indication of changes |
