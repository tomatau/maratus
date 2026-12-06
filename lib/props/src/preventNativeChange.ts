import type { DisabledState } from './getDisabledState'
import type { ActivationBehaviorHandlers } from './preventActivationBehavior'
import type {
  ActivationHandlers,
  HandlerEvent,
  MaybeSuppressed,
} from './suppressActivation'
import type { MouseEvent } from 'react'
import { preventActivationBehavior } from './preventActivationBehavior'
import { suppressActivation } from './suppressActivation'

// Unchanged, readonly, or focusable disabled, as only the runtime knows which.
type NativeChangeResult<TProps> =
  | Unchanged<TProps>
  | ReadOnly<TProps>
  | FocusableDisabled<TProps>

// Handlers that prevention would add are optional where the props declare none.
type Unchanged<TProps> = TProps extends unknown
  ? TProps & Partial<Omit<PreventionHandlers<TProps>, keyof TProps>>
  : never

type ReadOnly<TProps> = TProps extends unknown
  ? Omit<TProps, keyof ActivationBehaviorHandlers> & PreventionHandlers<TProps>
  : never

// Suppression drops the supplied onClick, so the new one takes any element's.
type FocusableDisabled<TProps> = TProps extends unknown
  ? Omit<MaybeSuppressed<TProps>, keyof ActivationBehaviorHandlers> &
      PreventionHandlers<object>
  : never

type PreventionHandlers<TProps> = {
  onChange: () => void
  onClick: (event: HandlerEvent<TProps, 'onClick', MouseEvent<Element>>) => void
}

type NativeChangeState = { disabledState: DisabledState; isReadOnly: boolean }

// A readonly input keeps the consumer's onClick; a disabled one gets no click.
export function preventNativeChange<
  TProps extends ActivationBehaviorHandlers & ActivationHandlers,
>(
  props: TProps,
  state: { disabledState: 'disabled' | 'enabled'; isReadOnly: false },
): TProps
export function preventNativeChange<
  TProps extends ActivationBehaviorHandlers & ActivationHandlers,
>(props: TProps, state: NativeChangeState): NativeChangeResult<TProps>
export function preventNativeChange(
  props: ActivationBehaviorHandlers & ActivationHandlers,
  { disabledState, isReadOnly }: NativeChangeState,
): ActivationBehaviorHandlers {
  const isFocusableDisabled = disabledState === 'focusableDisabled'

  return preventActivationBehavior(
    suppressActivation(props, isFocusableDisabled),
    isReadOnly || isFocusableDisabled,
  )
}
