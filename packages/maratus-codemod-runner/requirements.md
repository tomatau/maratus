# Codemod runner requirements

## Surfaces

- `maratus-codemod-runner`

## Product Requirements

| ID      | Requirement                                                                                          | Surfaces                 | Applicability |
| ------- | ---------------------------------------------------------------------------------------------------- | ------------------------ | ------------- |
| PRD-001 | It reads one JSON request file, and writes the JSON reply to stdout.                                 | `maratus-codemod-runner` | Current       |
| PRD-002 | When a codemod fails, it exits with an error, and prints the reason to stderr without a stack trace. | `maratus-codemod-runner` | Current       |
