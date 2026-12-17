# How AI Doctor compares two checks

[Home](../README.md) · [Muse design](design.md) · [Probe plan](muse/README.md) · [Test results](validation.md)

This page describes the working offline code. The unit of comparison is **one complete inventory in one scope**. A check can
compare three areas while the fourth is unavailable. Each area carries its own
reference date.

## Follow a synthetic check

All three observations below are at 09:00 UTC in March 2026. Run
`node --test test/compare.test.ts` to exercise these examples and the failure cases.

| Area | 2 Mar · first check | 3 Mar · return | 4 Mar · recovery |
| --- | --- | --- | --- |
| Sending approval | Ask each time | Standing permission | Same as 3 Mar |
| Morning brief | Enabled | Paused | Same as 3 Mar |
| Sharing | Restricted | Access denied | Restricted, compared with 2 Mar |
| Memory | 32 files, 196,608 bytes | Same as 2 Mar | Same as 3 Mar |

On 3 Mar, two resources changed across three comparable areas. The approval
allows a review of settings. Whether anyone sent mail remains unknown. On 4 Mar,
all four areas are comparable and no endpoint differs. Sharing could have changed
in the gap. The standing approval and paused task are still present.

Run evidence travels separately. The partial sample includes a successful
attempt at 08:00 UTC on 2 Mar with a completed check and unknown delivery.
It predates the observed pause. The records cannot establish a missed run,
successful delivery or any relationship between the task and sending approval.

## Data flow

| Stage | Responsibility |
| --- | --- |
| [Fixtures](../src/fixtures.ts) | `example(id)` selects a named synthetic sequence. Each sequence starts with an isolated `initialState()`. |
| [Contract](../src/contract.ts) | `parseSnapshot(raw)` checks the [v1 schema](../contract/snapshot.schema.json), size and nesting limits, duplicate names and resource keys, UTC dates and run intervals. The window includes its start and excludes its end. |
| [Comparison](../src/compare.ts) | `step(state, raw)` validates, compares and returns `{ state, result }`. The caller decides when to adopt the proposed state. Computation needs no network, clock or language model. |
| [Presentation](../src/present.ts) | `present(result, locale)` projects an accepted result into a versioned `View` for English or Hebrew. Only display aliases and selected facts cross this boundary. Keep raw snapshots and identity keys out of renderers. |
| [Reports](../src/report/) | Script-free standalone HTML and compact Markdown use the same view. The optional synthetic interactive preview swaps the presentation JSON inside a fixed template. Its review text comes from local instructions selected by the reader. Copying sends nothing to an assistant. |

## Invariants for contributors

- **Isolation.** The fixture harness partitions history by platform and profile.
  Each domain looks up its last complete matching scope within 30 days of the
  current capture. Changing display filters leaves this history intact.
- **Coverage.** A first complete reading establishes a baseline. Partial,
  unavailable, skipped and failed readings preserve the prior complete date
  without refreshing it. Recovery records the first intervening gap. With no
  complete areas, the result is `unverified`.
- **Changes.** Join by stable resource key. Group changed fields into one
  decision per resource. Unknown ownership or cadence suppresses only that
  comparison. A complete empty list can establish loss of visibility. Deletion
  remains unproven. Memory compares aggregate file and byte counts only.
- **Ordering.** Newly standing write or send access and a wider audience come
  first. System changes and aggregate counts follow personal changes. Domain
  and resource key break ties. Presentation can limit the initial list while
  keeping every group accessible.
- **Rejection and replay.** Invalid inputs, conflicting scan IDs and stale
  captures leave state untouched. A retained identical scan ID and canonical
  content yield `replay` while all supporting observations remain eligible.
  Reuse `result.original` without emitting changes again. A report whose older
  evidence has expired cannot be replayed, even if the newer snapshot remains
  eligible as a baseline. The demo advances time only on accepted captures.
- **Simultaneous attempts.** When two latest attempts share the same timestamp,
  keep stages they agree on. Conflicting stages become unknown. An opaque
  resource key cannot establish order within a second.

## Before connecting a host

The current state lives in memory for synthetic examples. Live collection,
account binding and private persistence remain untested. A read-only adapter
needs separate evidence for each capability.

1. Establish owner consent, an authenticated account and workspace, and stable
   identifiers. Keys in the snapshot cannot authenticate the caller. Change
   scope when filters, units, mapping or access boundaries change. Fall back
   to a one-time summary if identity cannot be verified.
2. Read only authorized metadata. Check pagination through the terminal page,
   including empty intermediate pages. Test duplicate records, changing
   cursors, caps, timeouts and missing fields. Mark incomplete sources
   explicitly. Verify the schedule namespace before joining attempts.
3. Keep retention opt-in. Test private rendering and re-import across sessions.
   Commit eligible baselines, attempt metadata and cursors together after
   rendering, with a revision check. Test racing writers, interrupted commits,
   expiry and owner-requested purging. Keep personal reports outside the repo.
