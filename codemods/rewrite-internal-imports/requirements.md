# Internal import codemod requirements

## Surfaces

- `rewriteInternalPackageImports`

## Product Requirements

| ID      | Requirement                                                                                                                         | Surfaces                        | Applicability |
| ------- | ----------------------------------------------------------------------------------------------------------------------------------- | ------------------------------- | ------------- |
| PRD-001 | Every import of a listed package is rewritten to the project's own path for it. A type-only import stays type-only.                 | `rewriteInternalPackageImports` | Current       |
| PRD-002 | An import of a listed package that cannot be rewritten in full stops the codemod, with an error that names the import and its file. | `rewriteInternalPackageImports` | Current       |
