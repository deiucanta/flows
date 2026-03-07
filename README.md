# deiucanta/flows

Public, git-backed Nab flow definitions for coding workflows.

## Structure

- `flows/<flow-slug>/flow.md`
- `flows/<flow-slug>/NN-<stage-slug>.md`
- `schemas/*.json`
- `scripts/validate.mjs`

## Refs

Use refs in Nab as:

- `deiucanta/flows:ai-coding-workflow`
- `deiucanta/flows:bug-triage`
- `deiucanta/flows:release-readiness-review`

## Validate

```bash
nab flows validate .
```

Fallback (without Nab CLI installed):

```bash
node scripts/validate.mjs
```
