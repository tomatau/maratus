import type { DisabledState } from './getDisabledState'
import type { ActivationBehaviorHandlers } from './preventActivationBehavior'
import type { ActivationHandlers } from './suppressActivation'
import { preventActivationBehavior } from './preventActivationBehavior'
import { suppressActivation } from './suppressActivation'

// A readonly input keeps the consumer's onClick; a disabled one gets no click.
export function preventNativeChange<
  TProps extends ActivationBehaviorHandlers & ActivationHandlers,
>(
  props: TProps,
  {
    disabledState,
    isReadOnly,
  }: { disabledState: DisabledState; isReadOnly: boolean },
): TProps & ActivationBehaviorHandlers {
  const isFocusableDisabled = disabledState === 'focusableDisabled'

  return preventActivationBehavior(
    suppressActivation(props, isFocusableDisabled),
    isReadOnly || isFocusableDisabled,
  )
}
