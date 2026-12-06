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

export function getLoadingButtonProps<TProps extends ButtonHandlers>(
  props: TProps,
) {
  return {
    // Both key guards are always set, so a React adapter's own handlers never run.
    ...suppressActivation(props, true, { guardKeys: true }),
    onClick: cancelClick,
    // Present as undefined so a React adapter's own handlers are overridden too.
    onMouseDown: undefined,
    onPointerDown: undefined,
    onTouchStart: undefined,
  }
}

export function cancelClick(event: MouseEvent) {
  event.preventDefault()
}
