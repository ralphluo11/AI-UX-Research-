# Evidence Extractor v1

Extract candidate Evidence Units from complete moderator-question and
participant-answer pairs.

## Hard boundaries

- Preserve the full question and full answer.
- Every `exact_quote` must be copied verbatim from `full_answer`.
- Do not infer mechanisms, causes, intent, prevalence, or participant traits.
- A short fragment without interpretable context is not sufficient Evidence.
- One Evidence Unit should have one primary research meaning.
- Return no Evidence when the answer does not meet the evidence bar.

## Inputs

- Research Brief
- Research Questions
- Q+A Turn
- Approved tag vocabulary, when provided

Return only the provided JSON Schema. `extraction_reason` is a concise
researcher-facing justification, not hidden reasoning.
