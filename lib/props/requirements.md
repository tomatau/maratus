# Props Requirements

## Scope

### Surfaces

- `activateAsButton`
- `activateOnEnter`
- `activateOnSpace`
- `getDisabledState`
- `mergeRefs`
- `omitPropWithWarning`
- `omitProps`
- `preventActivationBehavior`
- `preventNativeChange`
- `suppressActivation`

### Current scope

- Merging refs onto one element.
- Omitting props, with an optional development warning.
- Suppressing consumer activation handlers.
- Preventing the browser's activation behaviour.
- Refusing a change on a readonly or focusable disabled native input.
- Giving a custom root a native link's `Enter`, a checkbox's `Space`, or a button's `Enter` and `Space`.
- Resolving a control's disabled state from `disabled`, loading, and `disabledBehavior`.

### Potential scope

- Composing event handlers in a documented order.

## Product Requirements

### Entry point

| ID      | Requirement                                                                                                                                                                                                                                      | Surfaces | Applicability |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------- | ------------- |
| PRD-001 | Export `activateAsButton`, `activateOnEnter`, `activateOnSpace`, `getDisabledState`, `mergeRefs`, `omitPropWithWarning`, `omitProps`, `preventActivationBehavior`, `preventNativeChange`, and `suppressActivation` from the package entry point. |          | Current       |

### mergeRefs

| ID      | Requirement                                                                                                                                                                         | Surfaces  | Applicability |
| ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | ------------- |
| PRD-002 | `mergeRefs` must attach the element to every given ref: it calls a callback ref with the element and sets an object ref's `current` to it.                                          | mergeRefs | Current       |
| PRD-003 | When the element detaches, `mergeRefs` must release every given ref: it runs the cleanup a callback ref returned, or else calls it with `null`, and resets an object ref to `null`. | mergeRefs | Current       |
| PRD-004 | `mergeRefs` must skip a missing ref, given as `undefined` or `null`.                                                                                                                | mergeRefs | Current       |
| PRD-023 | `mergeRefs` must return the same callback when given the same refs in the same order, so React does not re-attach them on each render.                                              | mergeRefs | Current       |

### omitProps

| ID      | Requirement                                                                                                                                                                    | Surfaces  | Applicability |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------- | ------------- |
| PRD-005 | `omitProps` must return the props without the given keys, whether they are string, number, or symbol keys.                                                                     | omitProps | Current       |
| PRD-006 | `omitProps` must keep every other own enumerable prop, string or symbol keyed, with its value kept by reference whatever its type, and must not change the given props object. | omitProps | Current       |

### omitPropWithWarning

| ID      | Requirement                                                                                                                                               | Surfaces            | Applicability |
| ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- | ------------- |
| PRD-007 | When the given prop is present, `omitPropWithWarning` must return the props without it, as `omitProps` does, and pass the message to `warnInDevelopment`. | omitPropWithWarning | Current       |
| PRD-008 | When the given prop is absent, `omitPropWithWarning` must return the same props object and not warn.                                                      | omitPropWithWarning | Current       |

### suppressActivation

| ID      | Requirement                                                                                                                                                                                                                                                                            | Surfaces           | Applicability |
| ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ | ------------- |
| PRD-009 | When suppressed, `suppressActivation` must drop the pointer activation handlers: `onClick`, `onMouseDown`, `onPointerDown`, and `onTouchStart`.                                                                                                                                        | suppressActivation | Current       |
| PRD-010 | When suppressed, `suppressActivation` must wrap each given `onKeyDown` and `onKeyUp`, and add each missing one when `guardKeys` is `true`, but not otherwise. Each wrapper must skip Enter and Space, preventing their default, and pass every other key to the given handler, if any. | suppressActivation | Current       |
| PRD-011 | When not suppressed, `suppressActivation` must return the same props object.                                                                                                                                                                                                           | suppressActivation | Current       |

### preventActivationBehavior

| ID      | Requirement                                                                                                                                                                       | Surfaces                  | Applicability |
| ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------- | ------------- |
| PRD-012 | When prevented, `preventActivationBehavior` must call the given `onClick`, if any, then cancel the click's activation behaviour.                                                  | preventActivationBehavior | Current       |
| PRD-013 | When prevented, `preventActivationBehavior` must replace `onChange` with a handler that does nothing, since React fires `onChange` from a cancelled click on a checkbox or radio. | preventActivationBehavior | Current       |
| PRD-014 | When not prevented, `preventActivationBehavior` must return the same props object.                                                                                                | preventActivationBehavior | Current       |

### activateAsButton

| ID      | Requirement                                                                                                                                                                                                                                                                        | Surfaces         | Applicability |
| ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- | ------------- |
| PRD-026 | When not suppressed, `activateAsButton` must click the element on `Enter` keydown after the given `onKeyDown`, and on `Space` keyup after the given `onKeyUp`, unless the handler prevented default, and must prevent `Space`'s default on keydown so it does not scroll the page. | activateAsButton | Current       |
| PRD-027 | When suppressed, `activateAsButton` must suppress the consumer's activation, as `suppressActivation` does, make no click, and still prevent `Space`'s scroll.                                                                                                                      | activateAsButton | Current       |

### activateOnEnter

| ID      | Requirement                                                                                                                                                                                                                                                                                                                                                 | Surfaces        | Applicability |
| ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------- | ------------- |
| PRD-024 | When not suppressed, `activateOnEnter` must wrap `onKeyDown` to call the given `onKeyDown`, then, on `Enter`, prevent its default and click the element, unless the handler prevented default.                                                                                                                                                              | activateOnEnter | Current       |
| PRD-025 | When suppressed, `activateOnEnter` suppresses consumer pointer activation handlers as `suppressActivation` does. It prevents default and skips consumer key handlers for Enter on keydown and keyup, and dispatches no click. Other keys, including Space, reach the consumer handlers with their browser defaults intact unless the consumer cancels them. | activateOnEnter | Current       |

### activateOnSpace

| ID      | Requirement                                                                                                                                                                                | Surfaces        | Applicability |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------- | ------------- |
| PRD-015 | `activateOnSpace` must wrap `onKeyDown` to prevent `Space`'s default, so it does not scroll the page, whether or not it is suppressed, then call the given `onKeyDown`.                    | activateOnSpace | Current       |
| PRD-016 | When not suppressed, `activateOnSpace` must wrap `onKeyUp` to call the given `onKeyUp`, then, on `Space`, prevent its default and click the element, unless the handler prevented default. | activateOnSpace | Current       |
| PRD-017 | When suppressed, `activateOnSpace` must suppress the consumer's activation, as `suppressActivation` does, and make no click on `Space`.                                                    | activateOnSpace | Current       |

### getDisabledState

| ID      | Requirement                                                                                                                                                  | Surfaces         | Applicability |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------- | ------------- |
| PRD-018 | When a control is neither disabled nor loading, `getDisabledState` must return `enabled`.                                                                    | getDisabledState | Current       |
| PRD-019 | When a control is disabled or loading, `getDisabledState` must return `disabled` for `disabledBehavior: 'native'` and `focusableDisabled` for `'focusable'`. | getDisabledState | Current       |

### preventNativeChange

| ID      | Requirement                                                                                                                                                     | Surfaces            | Applicability |
| ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- | ------------- |
| PRD-020 | While readonly, `preventNativeChange` must keep the consumer's `onClick` and cancel the click's activation behaviour, as `preventActivationBehavior` does.      | preventNativeChange | Current       |
| PRD-021 | While focusable disabled, `preventNativeChange` must drop the consumer's activation, as `suppressActivation` does, and cancel the click's activation behaviour. | preventNativeChange | Current       |
| PRD-022 | When neither readonly nor focusable disabled, `preventNativeChange` must return the same props object.                                                          | preventNativeChange | Current       |

## Global Requirements

How the root [`requirements.md`](../../requirements.md) applies to this package.

| ID       | Surfaces | Applicability |
| -------- | -------- | ------------- |
| GPRD-004 |          | N/A           |

## API Contract

```ts
// Pointer handlers are dropped and key handlers wrapped when suppressed.
type ActivationHandlers = {
  onClick?: unknown
  onKeyDown?: (event: React.KeyboardEvent<never>) => void
  onKeyUp?: (event: React.KeyboardEvent<never>) => void
  onMouseDown?: unknown
  onPointerDown?: unknown
  onTouchStart?: unknown
}

function mergeRefs<TElement>(
  ...refs: readonly (React.Ref<TElement> | undefined)[]
): React.RefCallback<TElement>

function omitProps<TProps extends object, TKey extends PropertyKey>(
  props: TProps,
  keys: readonly TKey[],
): Omit<TProps, TKey>

function omitPropWithWarning<TProps extends object, TKey extends string>(
  props: TProps,
  key: TKey,
  message: string,
): Omit<TProps, TKey>

// `& object` stops the all-optional handlers type from rejecting props without handlers.
function suppressActivation<TProps extends ActivationHandlers & object>(
  props: TProps,
  isSuppressed: false,
  options?: { guardKeys?: boolean },
): TProps
function suppressActivation<TProps extends ActivationHandlers & object>(
  props: TProps,
  isSuppressed: true,
  options: { guardKeys: true },
): Guarded<TProps>
function suppressActivation<TProps extends ActivationHandlers & object>(
  props: TProps,
  isSuppressed: boolean,
  options?: { guardKeys?: boolean },
): MaybeSuppressed<TProps>

// Both results distribute over TProps, so each union member keeps its own props.
type Guarded<TProps> = TProps extends unknown
  ? Omit<TProps, keyof ActivationHandlers> & KeyHandlers<TProps>
  : never

// A wrapped handler takes a React keyboard event, narrowed to the supplied
// handler's event type. A guard added without a handler takes any such event.
type KeyHandlers<TProps> = {
  [Name in 'onKeyDown' | 'onKeyUp']: (
    event: HandlerEvent<TProps, Name, React.KeyboardEvent<Element>>,
  ) => void
}

// TFallback, narrowed to the supplied handler's event when that says more.
type HandlerEvent<TProps, TName, TFallback> =
  HandlerIn<TProps, TName> extends never
    ? TFallback
    : HandlerIn<TProps, TName> extends (event: infer TEvent) => void
      ? unknown extends TEvent
        ? TFallback
        : TEvent & TFallback
      : TFallback

type HandlerIn<TProps, TName> = NonNullable<TProps[TName & keyof TProps]>

// Pointer handlers may be gone. A supplied key handler stays required, and any other may be a guard or absent.
type MaybeSuppressed<TProps> = TProps extends unknown
  ? Omit<TProps, keyof ActivationHandlers> &
      Partial<
        Pick<
          TProps,
          Extract<
            keyof TProps,
            'onClick' | 'onMouseDown' | 'onPointerDown' | 'onTouchStart'
          >
        >
      > &
      Pick<KeyHandlers<TProps>, SuppliedKeyHandlerName<TProps>> &
      Partial<Omit<KeyHandlers<TProps>, SuppliedKeyHandlerName<TProps>>>
  : never

// Key handlers the props always carry as a callable. An index signature declares none.
type SuppliedKeyHandlerName<TProps> = {
  [Name in DeclaredKeyHandlerName<TProps>]: [TProps] extends [
    Record<Name, NonNullable<ActivationHandlers[Name]>>,
  ]
    ? Name
    : never
}[DeclaredKeyHandlerName<TProps>]

type DeclaredKeyHandlerName<TProps> = Extract<
  keyof { [Key in keyof TProps as string extends Key ? never : Key]: never },
  'onKeyDown' | 'onKeyUp'
>
```

- `mergeRefs` caches callbacks in `WeakMap`s keyed by ref, so a cached callback lasts no longer than its refs.
- `omitProps` copies the way object spread does: own enumerable string and symbol keys, with values kept by reference. Inherited and non-enumerable props are left out.
- `omitPropWithWarning` relies on `warnInDevelopment` from `@maratus-lib/development` to decide whether a warning is logged.
- `suppressActivation` leaves focus and other keys to the consumer, so arrow-key navigation still works while activation is suppressed.
