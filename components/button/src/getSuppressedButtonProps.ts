import type { HTMLAttributes, MouseEvent } from 'react'
import { suppressActivation } from '@maratus-lib/props'

type ButtonHandlers = Pick<
  HTMLAttributes<HTMLElement>,
  | 'onClick'
  | 'onKeyDown'
  | 'onKeyUp'
  | 'onMouseDown'
  | 'onPointerDown'
  | 'onTouchStart'
>

// Blocks activation on a disabled or loading root.
export function getSuppressedButtonProps<TProps extends ButtonHandlers>(
  props: TProps,
) {
  return {
    // Both key guards are always set, so a React root's own handlers never run.
    ...suppressActivation(props, true, { guardKeys: true }),
    // Cancelling the click also stops a focusable button submitting or resetting.
    onClick: cancelClick,
    // Present as undefined so a React root's own handlers are overridden too.
    onMouseDown: undefined,
    onPointerDown: undefined,
    onTouchStart: undefined,
  }
}

function cancelClick(event: MouseEvent) {
  event.preventDefault()
}
