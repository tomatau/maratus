import type { ActivationOptions, KeyActivationHandlers } from './keyActivation'
import type { ActivationHandlers } from './suppressActivation'
import { activateUnlessSuppressed, clickOnEnter } from './keyActivation'

const ENTER_KEYS = new Set(['Enter'])

// Gives a custom root a native link's Enter: a click on keydown.
export function activateOnEnter<TProps extends ActivationHandlers>(
  props: TProps,
  options: ActivationOptions,
): TProps & KeyActivationHandlers {
  return activateUnlessSuppressed(props, options, clickOnEnter, ENTER_KEYS)
}
