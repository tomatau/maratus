import type { ActivationHandlers } from './suppressActivation'
import type { KeyboardEvent } from 'react'
import { suppressActivationForKeys } from './suppressActivation'

export type ActivationOptions = {
  isSuppressed: boolean
}

export type KeyActivationHandlers = Pick<
  ActivationHandlers,
  'onKeyDown' | 'onKeyUp'
>

// Passing keys limits suppression to them, even without a consumer handler.
export function activateUnlessSuppressed<TProps extends ActivationHandlers>(
  props: TProps,
  { isSuppressed }: ActivationOptions,
  activate: (props: TProps) => TProps,
  keys?: ReadonlySet<string>,
): TProps {
  return isSuppressed ? suppressActivationForKeys(props, keys) : activate(props)
}

export function clickOnEnter<TProps extends KeyActivationHandlers>(
  props: TProps,
): TProps {
  const { onKeyDown } = props

  return {
    ...props,
    onKeyDown: (event: KeyboardEvent<never>) => {
      onKeyDown?.(event)
      clickOnKey(event, 'Enter')
    },
  }
}

export function clickOnSpace<TProps extends KeyActivationHandlers>(
  props: TProps,
): TProps {
  const { onKeyUp } = props

  return {
    ...props,
    onKeyUp: (event: KeyboardEvent<never>) => {
      onKeyUp?.(event)
      clickOnKey(event, ' ')
    },
  }
}

export function preventSpaceScroll<TProps extends KeyActivationHandlers>(
  props: TProps,
): TProps & KeyActivationHandlers {
  const { onKeyDown } = props

  return {
    ...props,
    onKeyDown: (event: KeyboardEvent<never>) => {
      if (event.key === ' ') event.preventDefault()
      onKeyDown?.(event)
    },
  }
}

function clickOnKey(event: KeyboardEvent<never>, key: string) {
  if (event.key !== key || event.defaultPrevented) return
  event.preventDefault()
  // The handler fits any element, so its target is typed as never.
  const element: HTMLElement = event.currentTarget
  element.click()
}
