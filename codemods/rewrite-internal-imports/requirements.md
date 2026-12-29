# Internal import codemod requirements

## Surfaces

- `rewriteInternalPackageImports`

## Product Requirements

| ID      | Requirement                                                                                                                                                                     | Surfaces                        | Applicability |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------- | ------------- |
| PRD-001 | Imports of listed packages are rewritten in full to the configured project paths, preserving type-only imports. Re-exports and imports of unlisted packages are left unchanged. | `rewriteInternalPackageImports` | Current       |
| PRD-002 | An import of a listed package that cannot be rewritten in full stops the rewrite with an error that names the import and file.                                                  | `rewriteInternalPackageImports` | Current       |
