# Types

Types are part of the public contract. They describe what the code does at runtime, so consumers can rely on them rather than work around them. A reader should understand a type from its name and a top-down read, without evaluating it in their head.

## Names

- Give each concept one name, and use it in types, variables, tests, and docs. Component roots are `native` (the platform element), `custom` (another intrinsic tag given the component's semantics), or a React root (a component passed as `as`).
- Let the suffix say which way a type flows:
  - `Options`: what a hook takes, as in `UseButtonOptions`.
  - `Props`: what a component takes, as in `ButtonProps`.
  - `RootProps`: what a hook puts on a root, as in `NativeButtonRootProps`.
  - `Result`: what a hook returns, as in `UseButtonResult`.
  - `State`: what a hook derives once and passes to its builders, as in `ButtonState`.
- Let the prefix say which root a type is for: `Native`, `Custom`, or `ReactRoot`.
- Give a type a second name only when the new name tells a consumer something, such as a package-specific re-export of a shared type. Otherwise use the original.

## Shape

- Give each case its own named type. A reader looks up "a custom button's options" by name.
- Avoid a generic whose meaning switches on its parameter, such as `[T] extends [never] ? A : B`. Split it into named types instead.
- Write a union out instead of building it from a lookup table indexed by a type parameter, or from a mapped type indexed by its own keys, such as `{ [K in T]: X<K> }[T]`.
- Give a public function one overload per case, each with named types.
- Build a type from named parts. Give a computed piece, such as a mapped type or a `Record` of `never`s, its own name and comment instead of inlining it in an intersection.
- Use a conditional type only where the output really depends on the input type, and keep it to one plain check per case. Before guarding it, as with `[T]` to stop distribution or a check for `never`, look for a shape that needs no guard, such as sharing one type between cases and narrowing with an intersection. When a guard is still needed, give the reason in a one-line comment.
- Order a types file top-down: imports, then shared building blocks, then the types built from them.

## Truthfulness

- Avoid casts. When one is unavoidable, say why in a one-line comment.
- Cover each public type contract with a `.test-d.ts` test that cites its requirement.

## Review

Ask:

- Can a reader tell from a type's name which root it is for and which way it flows?
- Could a plain union or a named type replace this generic?
- Does every type name here stand for one concept, and every concept have one name?
