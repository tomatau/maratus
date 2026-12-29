---
'@maratus-codemod/rewrite-internal-imports': minor
'@maratus/codemod-runner': patch
'@maratus/manifest': patch
---

Internal imports now rewrite in full or fail. Missing exports, including default exports, and namespace or side-effect imports without a barrel report the import and its file. The runner prints that message on stderr without a stack trace.

Use `rewriteInternalPackageImports` to rewrite imports from package folders. The unused `rewriteInternalImports` and `resolveInternalImportTargets` exports have been removed.
