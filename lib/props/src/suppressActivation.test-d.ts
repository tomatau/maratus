import type { KeyboardEvent } from 'react'
import { suppressActivation } from './index'

const itemProps: { onClick: () => void; onKeyDown: undefined } = {
  onClick: () => {},
  onKeyDown: undefined,
}

// PRD-011 literal false keeps the type of the given props.
export function unsuppressedProps(): typeof itemProps {
  return suppressActivation(itemProps, false, { guardKeys: true })
}

type ItemProps =
  | { kind: 'link'; href: string; onClick: () => void }
  | { kind: 'action'; onClick: () => void }

// PRD-009 PRD-010 each union member keeps its other props through suppression.
export function unionProps(item: ItemProps, isSuppressed: boolean) {
  const maybe = suppressActivation(item, isSuppressed)
  const guarded = suppressActivation(item, true, { guardKeys: true })

  const _maybeHref: string = maybe.kind === 'link' ? maybe.href : ''
  const _guardedHref: string = guarded.kind === 'link' ? guarded.href : ''
}

// PRD-010 props without handlers keep their other props and gain both guards.
export function plainProps(event: KeyboardEvent<HTMLButtonElement>) {
  const guarded = suppressActivation({ id: 'save' }, true, { guardKeys: true })

  const _id: string = guarded.id
  guarded.onKeyDown(event)
  guarded.onKeyUp(event)
}

// PRD-009 PRD-010 plain props keep their other props, and gain optional guards when suppression is a runtime boolean.
export function plainRuntimeProps(
  isSuppressed: boolean,
  event: KeyboardEvent<HTMLButtonElement>,
) {
  const maybe = suppressActivation({ id: 'save' }, isSuppressed, {
    guardKeys: true,
  })
  const unsuppressed = suppressActivation({ id: 'save' }, false, {
    guardKeys: true,
  })

  const _id: string = maybe.id
  const _unsuppressedId: string = unsuppressed.id
  maybe.onKeyDown?.(event)
  maybe.onKeyUp?.(event)
  // @ts-expect-error Either guard may be absent.
  maybe.onKeyDown(event)
  // @ts-expect-error Either guard may be absent.
  maybe.onKeyUp(event)
  // @ts-expect-error Literal false adds no guards.
  const _unsuppressedOnKeyDown = unsuppressed.onKeyDown
}

// PRD-010 wrapped handlers keep their event type, and added guards take any.
export function keyHandlers(
  authored: { onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => void },
  isSuppressed: boolean,
  event: KeyboardEvent<HTMLButtonElement>,
) {
  const maybe = suppressActivation(authored, isSuppressed)
  const added = suppressActivation({}, isSuppressed, { guardKeys: true })
  const guarded = suppressActivation(authored, true, { guardKeys: true })

  maybe.onKeyDown?.(event)
  added.onKeyDown?.(event)
  added.onKeyUp?.(event)
  guarded.onKeyDown(event)
  guarded.onKeyUp(event)
}

// PRD-010 a handler that ignores its event still gets a wrapper that needs one.
export function looseKeyHandlers(isSuppressed: boolean) {
  const zeroArgument = suppressActivation({ onKeyDown: () => {} }, true, {
    guardKeys: true,
  })
  const unknownParameter = suppressActivation(
    { onKeyDown: (_event: unknown) => {} },
    isSuppressed,
  )

  // @ts-expect-error The wrapper reads the event's key.
  zeroArgument.onKeyDown(undefined)
  // @ts-expect-error The wrapper reads the event's key.
  unknownParameter.onKeyDown?.(undefined)
}

// PRD-009 PRD-010 runtime booleans may drop pointer handlers and add key guards.
export function runtimeProps(isSuppressed: boolean, guardKeys: boolean) {
  const props = suppressActivation(itemProps, isSuppressed, { guardKeys })

  // @ts-expect-error The pointer handler may have been dropped.
  const _onClick: () => void = props.onClick
  // @ts-expect-error The key handler may have been added.
  const _onKeyDown: undefined = props.onKeyDown
}
