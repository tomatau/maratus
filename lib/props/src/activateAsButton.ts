import type { ActivationOptions, KeyActivationHandlers } from './keyActivation'
import type { ActivationHandlers } from './suppressActivation'
import {
  activateUnlessSuppressed,
  clickOnEnter,
  clickOnSpace,
  preventSpaceScroll,
} from './keyActivation'

// Gives a custom root a native button's keys: Enter on keydown, Space on keyup.
export function activateAsButton<TProps extends ActivationHandlers>(
  props: TProps,
  options: ActivationOptions,
): TProps & KeyActivationHandlers {
  return preventSpaceScroll(
    activateUnlessSuppressed(props, options, (activation) =>
      clickOnEnter(clickOnSpace(activation)),
    ),
  )
}
