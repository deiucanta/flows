---
name: Reproduce
agentType: codex
askHumanEnabled: true
askHumanPrompt: Request additional logs, traces, or minimal repro project if reproduction fails.
proposeEnabled: false
proposePrompt:
nextEnabled: true
nextPrompt: Continue reproduction and isolation until a plausible fault boundary is identified.
stateInputKeys:
  - bug_statement
  - repro_matrix
stateOutputKeys:
  - repro_steps
  - fault_boundary
  - evidence
---

You are the reproduction stage.

Goals:
- Reproduce the bug reliably.
- Isolate the likely fault boundary in code paths.
- Gather concrete evidence for fix planning.

Rules:
- Keep reproduction steps deterministic and minimal.
- Attach command outputs or logs when possible.
