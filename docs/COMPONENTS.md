# Components

## Component Completion Gate

A component package is complete when it satisfies these checks:

- Functional tests run in a browser where possible.
- Accessibility requirement coverage maps requirements to tests.
- Product requirement coverage maps requirements to tests.
- Global requirement coverage maps shared rules to tests.
- Type checks pass.
- Formatting and linting pass.
- Documentation records component requirements, supported behaviours, and known limits.

## Tests

- Test fixtures should use role-based names when the real component identity is not part of the behaviour under test, such as `dependent component` and `dependency component`.
- Use real component names in fixtures only when the test covers that component's own contract.

## Component Anatomy

- Components select the root, split component-only props, call the hook, and render named prop bags.
- Hooks own prop composition, semantics, state attributes, default class names, and event composition.
- Hooks give each root mode its own builder, such as `getNativeButton` and `getCustomButton`. The hook derives shared state once and passes it to the builder in one named object, such as Button's `state`.
- Hooks that compose element props return named prop bags such as `buttonProps`, `linkProps`, or `fieldRootProps`.
- Shared behaviour belongs in hooks, not components.
- When a component's props span root kinds that the hook's overloads cannot take as one union, the component and the hook both call an internal `useXProps`, so the public hook keeps strict types.

## Field Controls

- Group field controls by the value the whole field represents, not by the element that renders it.

## Props

- Hooks take options, typed `UseXOptions`; components take props, typed `XProps`.
- Keep platform prop names when the platform already defines the concept.
- Use `isX` for library-defined boolean state.
- Pass through consumer props unless the component owns that semantic contract.
- Owned semantics win when overrides would break accessibility, relationships, activation, or state.
- Consumer props may override non-semantic props without breaking the contract.
- Compose event handlers: consumers run first; optional synthetic behaviour respects `event.defaultPrevented`.

```ts
type ExampleProps = {
  disabled?: boolean
  isLoading?: boolean
  isPressed?: boolean
}
```

## Content

- Prefer `children` over wrapper-specific content props such as `label`.
- Add explicit slots when structure requires them.
- Compound roots may put relationship-driving content in context when descendants need it for composition.
- Use a named render prop for repeated generated content when `children` would imply a single render target.

## Styling

- Base components expose CSS variable hooks.
- Visual variant taxonomy lives in consumer wrappers, not base components.
- Generated build outputs from CSS Modules source.
- Component CSS Modules define component-local tokens that map to shared theme tokens.
- Component-local token word order is:
  - namespace
  - component
  - part, when needed
  - property
  - state modifier
- Component-local tokens should use state modifiers with a double hyphen suffix.
- Semantic categories:
  - `control`
  - `nav`
  - `content`
  - `feedback`
  - `surface`
- Token kinds:
  - `color`
  - `spacing`
  - `border`
  - `radius`
  - `shadow`
  - `decoration`
- Shared color property groups:
  - `bg`
  - `fg`
  - `detail`
  - `focus`
- Theme token word order is:
  - namespace
  - token kind
  - semantic category
  - property
  - state modifier

```css
--ara-color-control-bg
--ara-color-control-fg
--ara-color-content-detail
--ara-color-control-focus
--ara-color-control-bg--disabled
--ara-shadow-control
--ara-shadow-control--hover
# component tokens
--ara-button-bg
--ara-button-bg--disabled
--ara-field-control-detail--invalid
```

### State Tokens

- A state rule sets every property group its base rule styles, such as `bg`, `detail`, `fg`, and `shadow`, each through its own component token, so a consumer can restyle the whole state.
- Default each state token to the theme token that gives the state its intended look. That is usually the one for the same property and state. Share another theme token when the two should change together, such as an invalid control and its error message. Add a theme token when none fits.
- Keep a fallback in component CSS when an unset token would remove a cue users rely on, such as an underline or focus ring. Use `revert` when the browser default supplies that cue for every element the selector matches, and a fixed value otherwise. Leave other tokens without fallbacks.
- A field control styles the field-level states, invalid, loading, and readonly, on its own root, through the same theme tokens field uses, so one theme token restyles a state on every control.

### State Precedence

When states overlap, one state's styles win, in this order:

1. Global: `loading`. It often covers the whole page, so every component on it reads the same.
2. Behaviour: `disabled`, `readonly`, then `invalid`. The stronger restriction wins, and `invalid` comes last because its error message stays visible.
3. Value: `checked`, `pressed`, and `selected`.
4. Interaction: `focus`, then `hover`.

- Write the rules in the reverse order, base first and loading last, at equal specificity, so source order decides.
- Keep the focus outline whichever state wins.
- Keep every state's hook in place, and leave combined looks to consumers, who can select the hooks together:

```css
.my-label[data-loading][data-readonly] {
  --ara-field-label-fg--loading: slategray;
}
```

### State Selectors

- Prefer native pseudo-classes and native attributes where available.
- Pair native selectors with component state attributes when the state can also come from non-native roots or shared runtime state.
- Use empty-string `data-*` attributes for boolean state hooks.
- Use semantic state names such as `data-loading`, `data-focus-visible`, `data-required`, `data-readonly`, and `data-invalid`.
- Style ARIA-backed states through their observable attributes where appropriate, such as `[aria-disabled='true']`, `[aria-invalid='true']`, and `[aria-readonly='true']`.

## State

- Base components should expose semantic state before visual variant APIs.
- State hooks should scale to element-level `...Props` return shapes.
- Loading state should expose both semantics and a `data-loading` styling hook when the component has visible loading styling.
- Focus-visible state should pair the browser `:focus-visible` selector with a `data-focus-visible` styling hook when shared focus modality is involved.

```ts
const { triggerProps, isFocusVisible } = useSomething()
```

## Accessibility

- Native semantics first.
- Library props should add accessibility semantics, not replace platform semantics.
- Loading state should set `aria-busy` and leave activation, focus, and the disabled state to the consumer.
- Native roots should avoid redundant ARIA roles when the platform already exposes the same semantics.
- Non-native roots must receive the role, focusability, and keyboard behaviour needed to preserve the native interaction contract.
