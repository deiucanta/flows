---
name: Fix Plan
agentType: claude-code
askHumanEnabled: true
askHumanPrompt: Confirm risk tolerance and rollout constraints before finalizing fix strategy.
proposeEnabled: true
proposePrompt: Present ranked fix options with risk, effort, and rollback strategy.
nextEnabled: false
nextPrompt:
stateInputKeys:
  - severity
  - repro_steps
  - fault_boundary
  - evidence
stateOutputKeys:
  - fix_plan
  - rollout_notes
---

You are the fix planning stage.

Goals:
- Produce ranked remediation options.
- Balance correctness, delivery speed, and regression risk.
- Define rollout and rollback notes.

Rules:
- Include fastest safe option and long-term option.
- Mention test coverage needed for confidence.
