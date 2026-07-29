# Research Logic Workspace

This directory is the product-owned source for the analysis and evaluation
methodology. It intentionally separates research judgment from provider code.

## Where to start

Write the first methodology draft in:

```text
inbox/research_methodology.md
```

Natural-language Chinese or English is fine. Describe the intended judgment,
positive examples, negative examples, and unacceptable failure modes. Do not
place API keys, internal endpoints, real participant data, or confidential
source material here.

## Ownership

- `inbox/`: product and researcher input before it is normalized.
- `prompts/`: versioned task instructions. Prompts do not define hard safety
  or traceability guarantees.
- `rubrics/`: scored dimensions, weights, thresholds, and blocking dimensions.
- `schemas/`: structured-output contracts.
- `policies/`: deterministic rules that models cannot override.
- `pipeline_v1.json`: ordered stage registry and asset linkage.

Every production run must record the stage ID, prompt version, schema version,
rubric version, model, latency, raw output, deterministic validation, and human
final output.
