# @maratus-lib/props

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
