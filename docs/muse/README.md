# Can Muse support WhoCares?

[WhoCares](../../README.md) · [Architecture](../architecture.md) · [Sources and limitations](../references.md)

Start in a private conversation. The first question needs no repository access. The goal is to find one supported way to check a task the owner cares about. No live capability has passed a test here yet.

## 1 · Ask for a capability review

Copy [the Hebrew prompt](first.he.txt) or [the English prompt](first.en.txt) into Muse. You can also print either version locally with Node 24 or newer.

```sh
npm run --silent muse -- first he
npm run --silent muse -- first en
```

Read the reply before continuing. Keep a redacted summary privately. No transcripts, account details, screenshots, private links, paths or identifiers in issues or commits. A claim about a feature needs a public reference or a user-visible control. An assistant describing its abilities cannot prove execution.

| Answer | What it establishes | What to do |
| --- | --- | --- |
| “You can see it in Upcoming” | An owner control to verify | Leave skill metadata access unknown |
| “I can do it” without evidence | A hypothesis | Ask which public description supports it |
| “Unavailable in this context” | A limitation of this attempt | Check whether a private manual route would help |
| A cited capability for a custom skill | A candidate for a later test | Record the actor, constraints and smallest synthetic test |

For each capability, record the date, surface, actor (owner, skill or background), public evidence, limitation and one of **documented**, **explicitly unsupported** or **unknown**. Keep operational results separate as **not run**, **pass**, **fail** or **inconclusive**. Do not store the reply in this repository. If the host cannot distinguish the owner and audience, keep subsequent tests strictly fictional.

## 2 · Read a public revision, after publication

Use this exercise only when the reviewed revision is public in **Orvai/WhoCares**. Verify the two files against the reviewed commit first. The command only prints text. It uses the local HEAD and cannot check visibility or whether that commit was pushed. A fork or a source archive needs a separately reviewed origin.

```sh
npm run --silent muse -- link he
```

Use `en` for English. Review both URLs, then paste the output in a private chat. If a sign-in, private integration or token would be required, stop. The two intended files are the [pilot skill](../../skill/ai-doctor/SKILL.md) and its [fictional task record](../../skill/ai-doctor/references/example.md). Reading a second URL directly tests public retrieval only. It does not test an installed skill loading its own resources.

**Check the result privately.** It should identify Cedar 27, the May 12–13 change from enabled to paused, a successful process with blocked source access and an unknown delivery. It cannot establish why the status changed. A correct answer alone is weak evidence. Look for independent source indicators and rule out a pasted answer or earlier context.

No setup, registration, runtime, account scan, Space creation or scheduling is authorized by either prompt. Stop here and review the evidence.

## 3 · Experiments that need separate decisions

| Order | Minimum experiment after authorization | Pass condition | Fallback |
| --- | --- | --- | --- |
| P0.1 | Verify supported private controls and try a synthetic mismatched actor | The owner and scope can be bound independently. An unknown actor sees no history. | Fictional review only |
| P0.2 | Register one reviewed inert Markdown bundle, repeat setup, invoke it by name, reopen, disable and remove | One installation, verifiable invocation and resource load through the skill, no duplicate or residue | Reviewed instructions for one chat |
| P0.3 | Run a bounded offline parser against valid and malformed fictional records | Repeatable pass and real rejection on an already available runtime | Assisted review without a computed diff |
| P0.4 | Render [sample A](../../fixtures/space/sample-A.json), reopen after a layout edit, update with [sample B](../../fixtures/space/sample-B.json), replay B | Same private Space, edits preserved, one additional personal schedule, connector count unknown, no duplicate | Dated private text |
| P0.5 | In a supported private store, race two writes, reopen, delete, check expiry while inactive | One winner, no torn or cross-agent read, verified erasure | One-time checks |
| P0.6 | With separate consent, corroborate one selected task against its owner view | Stable identity, scope, time, completeness and explicit links to attempts | Bounded owner check only |

The two Space fixtures are presentation samples. They cannot be imported as snapshots. In A there are four personal and six host schedules, and two confirmed links. In B there are five personal and six host schedules. Connector access was denied. Reporting zero links or a removal fails the exercise.

Only consider a recurring run after proving a foreground result, narrower background permissions, a stable job identity, a duplicate wake, budget limits and verified cancellation. A Space appearing on a schedule provides no proof that a new check ran.
