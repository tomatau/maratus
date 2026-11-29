import type {
  ButtonMode,
  UseButtonOptions,
  UseButtonResult,
} from './Button.types'
import { useIsFocusVisible } from '@maratus-lib/focus-modality'
import { getDisabledState } from '@maratus-lib/props'
import { getCustomButton } from './getCustomButton'
import { getNativeButton } from './getNativeButton'

export function useButton(
  options: UseButtonOptions<'native'>,
): UseButtonResult<'native'>
export function useButton<TMode extends ButtonMode>(
  options: UseButtonOptions<TMode>,
): UseButtonResult<TMode>
export function useButton(
  options: UseButtonOptions<ButtonMode>,
): UseButtonResult<ButtonMode> {
  const { disabled, disabledBehavior = 'native', isLoading = false } = options
  const state = {
    disabledState: getDisabledState({ disabled, disabledBehavior, isLoading }),
    isFocusVisible: useIsFocusVisible(),
    isLoading,
  }

  return options.mode === 'custom'
    ? getCustomButton(options, state)
    : getNativeButton(options, state)
}
