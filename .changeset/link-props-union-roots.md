---
'@maratus-registry/link': patch
---

- `Link` checks a spread props union against each member's own root. A union such as `LinkProps<'a'> | LinkProps<typeof RouterLink>` compiles, and a member missing its root's required props, such as a router's `to`, no longer does.
- A React root typed only as `ElementType` or `ComponentType` no longer accepts arbitrary props. Narrow the root to a component with typed props.
