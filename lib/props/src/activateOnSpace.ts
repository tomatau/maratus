import type { ActivationOptions, KeyActivationHandlers } from './keyActivation'
import type { ActivationHandlers } from './suppressActivation'
import {
  activateUnlessSuppressed,
  clickOnSpace,
  preventSpaceScroll,
} from './keyActivation'

// Gives a custom root a native checkbox's Space: no scroll, a click on keyup.
export function activateOnSpace<TProps extends ActivationHandlers>(
  props: TProps,
  options: ActivationOptions,
): TProps & KeyActivationHandlers {
  return preventSpaceScroll(
    activateUnlessSuppressed(props, options, clickOnSpace),
  )
}
