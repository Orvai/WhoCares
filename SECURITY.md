# Privacy and boundaries

AI Doctor 0.1.0 is a **synthetic, local demonstration**. Do not feed real exports into the fixture files. A combination of counts, dates and task metadata can identify a person even if names are absent.

| Boundary | Current behavior |
| --- | --- |
| Input | The demo selects bundled examples. The contract parser accepts a raw snapshot string and checks size, depth, exact integers, duplicate names, dates, additional properties, source semantics and run windows. A profile key is a partition label, never authentication. |
| Comparison | The caller adopts a proposed in-memory state. Rejected scans leave it untouched. The example uses fixture timestamps and a 30-day comparison horizon. There is no persistent owner store, user-file import, or deletion service. |
| Output | The presenter projects selected observations and demo aliases. The standalone page contains no scripts. Its controls are links within the page and native disclosures. Generated files remain on disk until the reader removes them. |
| Interactive preview | One hash-pinned inline script handles two approved payloads per language. It checks the exact encoded payload digest before parsing, builds elements with text nodes and offers fixed instructions for deliberate copying. It has no action bridge, background fetches or telemetry. |
| Trust | A local checksum can identify a changed file when compared with a trusted copy. Someone able to replace the entire HTML file could also replace its policy and checksums. Inspect the source and build locally from a trusted checkout. |

The browser may retain clipboard contents after a user copies text. The demo has no network client or automated assistant action. A future host may process or store inputs remotely. Test actual host isolation, supported metadata-only interfaces, private retention, withdrawal and recovery before using personal data.

If a test uncovers a potential disclosure, keep the original private. Share only a minimal synthetic reproduction and the affected version with the maintainer through an agreed private channel. Never paste secrets into a public issue.
