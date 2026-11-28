import type { ActivationHandlers } from './suppressActivation'
import type { KeyboardEvent } from 'react'
import { suppressActivation } from './suppressActivation'

type SpaceActivationHandlers = Pick<ActivationHandlers, 'onKeyDown' | 'onKeyUp'>

// Gives a custom root a native checkbox's Space: no scroll, a click on keyup.
export function activateOnSpace<TProps extends ActivationHandlers>(
  props: TProps,
  isSuppressed: boolean,
): TProps & SpaceActivationHandlers {
  const activation = suppressActivation(props, isSuppressed)
  const { onKeyDown, onKeyUp } = activation

  return {
    ...activation,
    onKeyDown: (event: KeyboardEvent<never>) => {
      if (event.key === ' ') event.preventDefault()
      onKeyDown?.(event)
    },
    onKeyUp: isSuppressed
      ? onKeyUp
      : (event: KeyboardEvent<never>) => {
          onKeyUp?.(event)
          if (event.key !== ' ' || event.defaultPrevented) return
          event.preventDefault()
          // The handler fits any element, so its target is typed as never.
          const element: HTMLElement = event.currentTarget
          element.click()
        },
  }
}
