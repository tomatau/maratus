import type { KeyboardEvent } from 'react'

export type ActivationHandlers = {
  onClick?: unknown
  onKeyDown?: (event: KeyboardEvent<never>) => void
  onKeyUp?: (event: KeyboardEvent<never>) => void
  onMouseDown?: unknown
  onPointerDown?: unknown
  onTouchStart?: unknown
}

export type SuppressionOptions = {
  guardKeys?: boolean
}

// Both results distribute over TProps, so each union member keeps its own props.
type Guarded<TProps> = TProps extends unknown
  ? Omit<TProps, keyof ActivationHandlers> & KeyHandlers<TProps>
  : never

// Pointer handlers may be gone. A supplied key handler stays required, and any
// other may be a guard or absent.
export type MaybeSuppressed<TProps> = TProps extends unknown
  ? Omit<TProps, keyof ActivationHandlers> &
      Partial<Pick<TProps, Extract<keyof TProps, PointerHandlerName>>> &
      Pick<KeyHandlers<TProps>, SuppliedKeyHandlerName<TProps>> &
      Partial<Omit<KeyHandlers<TProps>, SuppliedKeyHandlerName<TProps>>>
  : never

// TFallback, narrowed to the supplied handler's event when that says more.
export type HandlerEvent<TProps, TName, TFallback> =
  HandlerIn<TProps, TName> extends never
    ? TFallback
    : HandlerIn<TProps, TName> extends (event: infer TEvent) => void
      ? unknown extends TEvent
        ? TFallback
        : TEvent & TFallback
      : TFallback

type HandlerIn<TProps, TName> = NonNullable<TProps[TName & keyof TProps]>

type KeyHandlers<TProps> = {
  [Name in KeyHandlerName]: (
    event: HandlerEvent<TProps, Name, KeyboardEvent<Element>>,
  ) => void
}

type KeyHandlerName = 'onKeyDown' | 'onKeyUp'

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
  KeyHandlerName
>

type PointerHandlerName = Exclude<keyof ActivationHandlers, KeyHandlerName>

const ACTIVATION_KEYS = new Set(['Enter', ' '])

// Lets a component suppress consumer activation, for example while it is
// readonly or disabled. Pointer handlers are dropped, and key handlers skip
// Enter and Space, so other keys can still move focus. `guardKeys` adds both key
// handlers even without consumer ones, so a React root's own never run.
// `& object` stops the all-optional handlers type from rejecting props without handlers.
export function suppressActivation<TProps extends ActivationHandlers & object>(
  props: TProps,
  isSuppressed: false,
  options?: SuppressionOptions,
): TProps
export function suppressActivation<TProps extends ActivationHandlers & object>(
  props: TProps,
  isSuppressed: true,
  options: { guardKeys: true },
): Guarded<TProps>
export function suppressActivation<TProps extends ActivationHandlers & object>(
  props: TProps,
  isSuppressed: boolean,
  options?: SuppressionOptions,
): MaybeSuppressed<TProps>
export function suppressActivation<TProps extends ActivationHandlers>(
  props: TProps,
  isSuppressed: boolean,
  { guardKeys = false }: SuppressionOptions = {},
): TProps {
  if (!isSuppressed) return props
  return suppressActivationForKeys(
    props,
    guardKeys ? ACTIVATION_KEYS : undefined,
  )
}

// Supplied keys are cancelled even without a consumer handler; omitted keys need one.
export function suppressActivationForKeys<TProps extends ActivationHandlers>(
  props: TProps,
  keys?: ReadonlySet<string>,
): TProps {
  const {
    onClick: _onClick,
    onKeyDown,
    onKeyUp,
    onMouseDown: _onMouseDown,
    onPointerDown: _onPointerDown,
    onTouchStart: _onTouchStart,
    ...otherProps
  } = props

  return {
    ...otherProps,
    ...(onKeyDown || keys
      ? { onKeyDown: skipActivationKeys(onKeyDown, keys) }
      : {}),
    ...(onKeyUp || keys ? { onKeyUp: skipActivationKeys(onKeyUp, keys) } : {}),
  } as TProps
}

function skipActivationKeys<TEvent extends KeyboardEvent<never>>(
  handler: ((event: TEvent) => void) | undefined,
  keys: ReadonlySet<string> = ACTIVATION_KEYS,
): (event: TEvent) => void {
  return (event) => {
    if (keys.has(event.key)) {
      event.preventDefault()
      return
    }

    handler?.(event)
  }
}
