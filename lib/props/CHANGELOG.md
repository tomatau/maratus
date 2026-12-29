# @maratus-lib/props

## 0.6.0

### Minor Changes

- fdc735d: `getDisabledState` no longer takes `isLoading`, because loading no longer disables a control.

## 0.5.0

### Minor Changes

- f3b1533: `suppressActivation(props, true, { guardKeys: true })` adds both key handlers even when the input supplies neither. The added guards cancel Enter and Space when invoked and skip the supplied key handler for those keys. Without the option, suppression behaves as before.
- f3b1533: `suppressActivation` and `preventNativeChange` return types follow their input. A union of props keeps each member's own props, and key handlers take the event type of any supplied handler. Passing `false` to `suppressActivation` preserves the input type. Passing `true` with `{ guardKeys: true }` makes both key handlers required. The general overload keeps a supplied callable key handler required and types any other as optional. A pointer handler the input required, such as `onClick`, can become optional in the result. `preventNativeChange` returns a union of its unchanged, readonly, and focusable disabled results, so code that relied on `TProps & ActivationBehaviorHandlers` may need to narrow.

## 0.4.1

### Patch Changes

- e92b693: `@maratus-lib/props` depends on `@maratus-lib/development` at an exact version instead of `workspace:*`, which npm could not install.

## 0.4.0

### Minor Changes

- 01d554b: When suppressed, `activateOnEnter` skips consumer Enter handlers and cancels Enter on keydown and keyup, including when a handler is absent. Space and other keys reach consumer handlers with their default behaviour intact. Pointer activation remains suppressed.

## 0.3.0

### Minor Changes

- 4eb8df7: Adds `activateOnEnter(props, { isSuppressed })`, which gives a custom root a native link's `Enter`, a click on keydown after the consumer's `onKeyDown`, and `activateAsButton(props, { isSuppressed })`, which gives it a native button's `Enter` and `Space`. When suppressed, both suppress the consumer's activation as `suppressActivation` does and make no click.
- 4eb8df7: `activateOnSpace` now takes its suppression as a named option: replace `activateOnSpace(props, isSuppressed)` with `activateOnSpace(props, { isSuppressed })`.

### Patch Changes

- 4eb8df7: `mergeRefs` now returns the same callback when given the same refs in the same order, so React no longer detaches and re-attaches merged refs on every render. Callbacks are cached in `WeakMap`s keyed by ref, so a cached callback lasts no longer than its refs.

## 0.2.0

### Minor Changes

- dec3dea: Adds `activateOnSpace(props, isSuppressed)`, which gives a custom root a native checkbox's `Space`: `onKeyDown` prevents the page from scrolling, and `onKeyUp` clicks the element after the consumer's handler, unless that handler prevents default. When suppressed, it also suppresses the consumer's activation, as `suppressActivation` does, and makes no click.
- 5aced24: Adds `getDisabledState({ disabled, disabledBehavior, isLoading })`, which resolves a control's `disabled` option and loading against its `disabledBehavior` into `enabled`, `disabled`, or `focusableDisabled`, with its `DisabledBehavior` and `DisabledState` types.
- 712c6e3: Adds `preventActivationBehavior(props, isPrevented)`, which cancels a click's activation behaviour, such as toggling a checkbox or submitting a form, after the consumer's `onClick` runs. It also replaces `onChange` with a no-op, since React fires `onChange` from a cancelled click on a checkbox or radio.
- 56dd672: Adds `preventNativeChange(props, { disabledState, isReadOnly })`, which refuses a change on a native checkbox or radio. While readonly, it keeps the consumer's `onClick` and cancels the click; while focusable disabled, it drops the consumer's activation and cancels the click.

## 0.1.0

### Minor Changes

- 9e9ec15: Adds `mergeRefs`, `omitProps`, `omitPropWithWarning`, and `suppressActivation` prop composition helpers

### Patch Changes

- Updated dependencies [9e9ec15]
  - @maratus-lib/development@0.1.0
