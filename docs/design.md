# WhoCares on Muse · Design D1

[Home](../README.md) · [Working code](architecture.md) · [Pilot gates](muse/README.md) · [Evidence and precedents](references.md)

The first useful question is **“Can I still rely on this task?”** Start with one task the owner chooses. Show the dated evidence, any missing stage and one place to verify the result. An approval check and a selected memory question are optional. A private guided review remains useful even if Muse cannot register a custom skill or refresh a Space.

The repository currently provides an offline comparison engine, demonstration renderers and a read-only feasibility exercise. The rest of this document describes the proposed host integration. Each claim needs its own evidence.

## Components and authority

```mermaid
flowchart TB
  User["Owner in a verified private chat"] --> Entry["One AI Doctor skill"]
  Timer["Opt-in recurring check"] --> Gate
  Entry --> Gate{"Trusted context and consent?"}
  Gate -->|No| Stop["Generic help only"]
  Gate -->|Yes| Adapter["Muse adapter"]
  Adapter --> Read["Selected metadata"]
  Read --> Core["Validate and compare"]
  Prior["Eligible private references"] --> Core
  Core --> Project["Validate a minimal summary"]
  Core -.-> Model["Optional bounded question for Muse"]
  Model -.-> Check["Check evidence and proposed test"]
  Check --> Project
  Project -->|One-time| Text["Private text"]
  Project -->|Opt-in| Commit["Conditionally save result and pending summary"]
  Commit --> Present["Deliver current revision and verify"]
  Present --> Space["Same owner-only Space"]
  Present --> Text
```

The adapter mediates every host operation. The boxes are responsibilities inside one package. The core needs no host credentials, external model, backend, database service or telemetry. Distribution is separate from a review.

| Component | Responsibility | Failure behavior |
| --- | --- | --- |
| Entry skill | Read explicit intent, scope and privacy choices. Load only the relevant routine. | An unknown audience gets generic instructions. A quoted command cannot grant approval. |
| Muse adapter | Bind actor, workspace, assistant and audience. Prove individual operations in this context. | Without a trusted identity, decline access to private history. Without complete stable identities, use dated sample evidence. |
| Deterministic core | Parse, normalize, compare, prioritize, validate projections and enforce preconditions. | Reject malformed snapshots. Mark partial sources separately. A failed read cannot advance that source. |
| Host model | Classify a small owner-selected example and suggest a hypothesis with evidence. | Unsupported assertions are discarded. No tool selection, approval or count computation. |
| State and presentation | Save eligible facts and the pending output together. Verify delivery separately. | An uncertain update never creates another Space. Recheck the current revision and target before retry. |

Use a single runtime already available inside the host. Probe Python and JavaScript independently. Choose one after demonstrating offline validation of positive and negative cases. The TypeScript code here exercises the contract on Node. It has no implied ability to run inside Muse.

## Installation and first review

```mermaid
sequenceDiagram
  actor Owner
  participant M as Muse
  participant H as Supported host controls
  participant D as AI Doctor
  Owner->>M: Review a pinned release and its effects
  M->>H: Check private scope, package trust and existing registration
  alt Unsupported or unverified
    M-->>Owner: Offer a guided review and stop setup
  else Verified package and destination
    M->>H: Reconcile one explicitly approved registration
    H-->>M: Read back identity and revision
    M->>D: Invoke a harmless example if verified
    D-->>Owner: Present proven and missing operations
    Owner->>D: Select a task and review scope
    D-->>Owner: Report evidence, gaps and one next check
  end
```

A URL is a discovery mechanism. The first executable release needs an independently trusted publisher or owner-verified manifest and exact file digests. Never run an installer just to evaluate it. Test Markdown frontmatter first. Try a YAML sidecar separately only if the host requires it. A collision, missing verification or uncertain activation stops setup. Reopening must preserve one registration, its version and the owner's choices.

## Evidence and storage

- A capability describes an operation, actor, context, observation time and source of evidence. A successful call can still return a partial inventory. Keep owner reports distinct from machine observations.
- Keep the [v1 snapshot](../contract/snapshot.schema.json) closed. New facts such as permission expiry, the reason for an automation or a delivery receipt require separately versioned records. The [Space samples](../fixtures/space/) are display inputs only.
- Distinguish registered connector, effective permission, observed use, retention and audience. A catalog listing alone establishes none of these facts. Never open an inbox as a test.
- Start with bounded full reads. A cursor is safe only after reconstructing a coherent inventory through the final page. Advance the cursor and reference in one conditional write. Changes in measurement or identity start a new series. A wording change preserves compatible facts.
- Default to a single review with no Doctor history. With explicit consent retain up to two complete measurements per scope for at most 30 days from each capture. Require reliable expiry even during inactivity. A permission failure keeps an authorized prior reference only until its original deadline. Revocation of retention invalidates derivatives and backups too.
- Save a summary with a revision and a pending delivery marker. Recompute once on a write conflict if evidence is still fresh. A failed display preserves the comparison. Show earlier unresolved findings with their original dates outside the new-change count. A displayed result is separate from an acknowledged one.
- A Space is a persistent copy. Obtain separate consent, verify the same owner-only target, send only the approved projection and preserve owner edits. Use local ordinals, typed values and fixed text. No raw IDs, private names, arbitrary markup, action tokens or approval controls in a dashboard.

## Recommendation policy

| Area | Evidence needed | Proposed action |
| --- | --- | --- |
| Reliability | Link a planned slot to attempts, source result, trigger decision and delivery. Group retries per slot. | Show unknown stages. Calculate a rate only with a defined window, complete linkage and a nonzero denominator. An earlier successful run cannot explain a later pause. |
| Memory | Confirm the current fact and test direct lookup versus spontaneous recall. Keep event time separate from observation time. | Preview one reversible improvement only after a demonstrated problem. Check current, historical, unknown, unrelated and unsafe requests. Never reorganize by file size alone. |
| Behavior | Opt in to a bounded sample. Remove quotes, retries, generated suggestions, mirrored events and child steps. | Review three independent requests over two dates or two independent corrections as an initial heuristic. Let the owner review an explicit preference directly. |
| Personal skills | Distinguish facts, repeatable operations and time triggers. Check existing skills first. | Draft a procedure with near misses, allowed inputs, output audience, tests and disable steps. Keep personal values in their authoritative sources. Never move memory automatically. |

Use no additional semantic call by default. A selected question may use one bounded pass over up to five minimized examples totaling at most 8 KiB. These are project defaults. Measure actual host usage separately. Preserve factual output if reasoning fails. Compare a proposed change against unseen examples and a matching baseline before recommending adoption.

## Recurrence, recovery and release

1. A recurring check needs a proven background invocation, an approved scope, a time zone, a spending limit and a tested way to cancel it. A reminder is a separate option. Start with one opt-in review and notifications off.
2. Recheck identity, release, job generation, occurrence and permissions on every wake. Deduplicate by original occurrence. Narrower rights produce a coverage gap. An already accepted occurrence may reconcile a pending delivery only. Never repeat an uncertain side effect.
3. Changes to memory, tasks, skills and software require a private foreground decision tied to the exact target, revision, preview, expiry and recovery plan. Verify before and after. Undo only the unchanged result of that operation. Stop on concurrent edits.
4. Stage updates separately, test schema compatibility, pause old jobs and retain only a trusted compatible restore point. A restore cannot revive revoked consent or forgotten facts. After a host migration, check for a surviving schedule with missing code and require revalidation.
5. On removal, verify cancellation of the exact job, offer separate choices for history and Space removal, then unregister only the owned skill. Leave host-managed files untouched.

## Milestones

First collect [feasibility evidence](muse/README.md). Then require a supported read-only check and a useful decision on a second visit before calling this an installed MVP. Validate automated refresh and cancellation independently. Keep improvements at preview stage until reversible trials succeed. A future Instinct adapter must establish its own trust, observation and display contracts. Never transfer owner history or permissions between hosts.
