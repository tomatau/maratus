---
'@maratus-registry/button': minor
'@maratus/manifest': patch
---

`Button` now checks a React component root's own props more strictly:

- When props can be for one of several roots, each root must have its required props.
- A root with alternative sets of props, such as `to` or `url`, keeps them separate.
- A function or class component root whose props are `any`, such as `FC<any>`, is now a type error, because its props can't be checked. Use the component's own type, such as `typeof RouterButton`.
