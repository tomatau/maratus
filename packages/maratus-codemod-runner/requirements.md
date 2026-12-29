# Codemod runner requirements

## Surfaces

- `maratus-codemod-runner`

## Product Requirements

| ID      | Requirement                                                                                    | Surfaces                 | Applicability |
| ------- | ---------------------------------------------------------------------------------------------- | ------------------------ | ------------- |
| PRD-001 | The runner reads one JSON request file and writes the JSON reply to stdout.                    | `maratus-codemod-runner` | Current       |
| PRD-002 | If the codemod fails, the runner exits non-zero with the error message on stderr and no stack. | `maratus-codemod-runner` | Current       |
