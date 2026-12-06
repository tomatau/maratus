import type { DisabledState } from './index'
import type { ChangeEvent, KeyboardEvent, MouseEvent } from 'react'
import { preventNativeChange } from './index'

type State = { disabledState: DisabledState; isReadOnly: boolean }

const inputProps: { onClick: undefined; onPointerDown: () => void } = {
  onClick: undefined,
  onPointerDown: () => {},
}

// PRD-020 PRD-021 PRD-022 the result claims only what every branch returns.
export function runtimeProps(state: State) {
  const props = preventNativeChange(inputProps, state)

  // @ts-expect-error The pointer handler may have been dropped.
  props.onPointerDown()
  // @ts-expect-error A cancellation handler may have been added.
  const _onClick: undefined = props.onClick
}

// PRD-022 props that are neither readonly nor focusable disabled keep their type.
export function unchangedProps(
  disabledState: 'enabled' | 'disabled',
): typeof inputProps {
  const props = preventNativeChange(inputProps, {
    disabledState,
    isReadOnly: false,
  })

  props.onPointerDown()
  return props
}

// PRD-020 PRD-021 PRD-022 generated handlers may be read and take React events.
export function generatedHandlers(
  state: State,
  event: MouseEvent<HTMLInputElement>,
) {
  const props = preventNativeChange({}, state)

  props.onClick?.(event)
  props.onChange?.()
}

type AuthoredProps = {
  onChange: (event: ChangeEvent<HTMLInputElement>) => void
  onClick: (event: MouseEvent<HTMLInputElement>) => void
  onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => void
  onPointerDown: () => void
}

// PRD-020 PRD-021 PRD-022 authored handlers keep their event types.
export function authoredHandlers(
  authored: AuthoredProps,
  state: State,
  change: ChangeEvent<HTMLInputElement>,
  click: MouseEvent<HTMLInputElement>,
  key: KeyboardEvent<HTMLInputElement>,
) {
  const props = preventNativeChange(authored, state)

  props.onChange(change)
  props.onClick(click)
  props.onKeyDown?.(key)
  props.onPointerDown?.()
}
