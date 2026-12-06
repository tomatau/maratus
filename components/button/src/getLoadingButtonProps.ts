import type { ButtonDisabledState } from './Button.types'
import type { HTMLAttributes, KeyboardEvent, MouseEvent } from 'react'
import { suppressActivation } from '@maratus-lib/props'

type ButtonHandlers = Pick<
  HTMLAttributes<HTMLElement>,
  | 'onClick'
  | 'onKeyDown'
  | 'onKeyUp'
  | 'onMouseDown'
  | 'onPointerDown'
  | 'onTouchStart'
  | 'tabIndex'
>

export function getLoadingButtonProps<TProps extends ButtonHandlers>(
  props: TProps,
  disabledState: ButtonDisabledState,
) {
  const { onKeyDown = passKey, onKeyUp = passKey, tabIndex } = props
  const isFocusable = disabledState === 'focusableDisabled'

  return {
    // Both key handlers are always set, so a React adapter's own never run.
    ...suppressActivation({ ...props, onKeyDown, onKeyUp }, true),
    onClick: cancelClick,
    // Present as undefined so a React adapter's own handlers are overridden too.
    onMouseDown: undefined,
    onPointerDown: undefined,
    onTouchStart: undefined,
    // A focusable button stays in the tab order, whatever was authored.
    tabIndex:
      isFocusable && tabIndex !== undefined && tabIndex < 0 ? 0 : tabIndex,
  }
}

export function cancelClick(event: MouseEvent) {
  event.preventDefault()
}

function passKey(_event: KeyboardEvent) {}
