import type { KeyboardEvent } from 'react'

type SpaceActivationHandlers = {
  onKeyDown?: (event: KeyboardEvent<never>) => void
  onKeyUp?: (event: KeyboardEvent<never>) => void
}

// Gives a custom root a native checkbox's Space: no scroll, a click on keyup.
export function activateOnSpace<TProps extends SpaceActivationHandlers>(
  props: TProps,
  isSuppressed: boolean,
): TProps & SpaceActivationHandlers {
  const { onKeyDown, onKeyUp } = props

  return {
    ...props,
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
