import type { HTMLAttributes } from 'react'
import { activateOnEnter } from '@maratus-lib/props'

type LinkHandlers = Pick<
  HTMLAttributes<HTMLElement>,
  | 'onAuxClick'
  | 'onClick'
  | 'onKeyDown'
  | 'onKeyUp'
  | 'onMouseDown'
  | 'onPointerDown'
  | 'onTouchStart'
>

export function getLoadingLinkProps<TProps extends LinkHandlers>(
  props: TProps,
) {
  const { onAuxClick } = props
  const cancelActivation: LinkHandlers = {
    onAuxClick: (event) => {
      if (event.button === 1) event.preventDefault()
      else onAuxClick?.(event)
    },
    onClick: (event) => event.preventDefault(),
    // Present as undefined so a React adapter's own defaults are overridden too.
    onMouseDown: undefined,
    onPointerDown: undefined,
    onTouchStart: undefined,
  }

  return {
    ...activateOnEnter(props, { isSuppressed: true }),
    ...cancelActivation,
  }
}
