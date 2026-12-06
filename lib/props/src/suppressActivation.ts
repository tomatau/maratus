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

const ACTIVATION_KEYS = new Set(['Enter', ' '])

// Lets a component suppress consumer activation, for example while it is
// loading or disabled. Pointer handlers are dropped, and key handlers skip
// Enter and Space, so other keys can still move focus. `guardKeys` adds both key
// handlers even without consumer ones, so a React root's own never run.
export function suppressActivation<TProps extends ActivationHandlers>(
  props: TProps,
  isSuppressed: true,
  options: { guardKeys: true },
): Omit<TProps, keyof ActivationHandlers> &
  Required<Pick<ActivationHandlers, 'onKeyDown' | 'onKeyUp'>>
export function suppressActivation<TProps extends ActivationHandlers>(
  props: TProps,
  isSuppressed: boolean,
  options?: SuppressionOptions,
): TProps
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
