import type {
  ButtonComponentRoot,
  ButtonMode,
  UseButtonOptions,
  UseButtonResult,
} from './Button.types'
import { useIsFocusVisible } from '@maratus-lib/focus-modality'
import { getDisabledState } from '@maratus-lib/props'
import { getCustomButton } from './getCustomButton'
import { getNativeButton } from './getNativeButton'

type ButtonOptions =
  | UseButtonOptions<ButtonMode>
  | UseButtonOptions<ButtonMode, ButtonComponentRoot>

export function useButton<
  TMode extends ButtonMode,
  TRoot extends ButtonComponentRoot,
>(
  options: { as: TRoot; mode: TMode } & UseButtonOptions<TMode, NoInfer<TRoot>>,
): UseButtonResult<TMode, TRoot>
export function useButton(
  options: UseButtonOptions<'native'>,
): UseButtonResult<'native'>
export function useButton(
  options: UseButtonOptions<'custom'>,
): UseButtonResult<'custom'>
export function useButton<TMode extends ButtonMode>(
  options: UseButtonOptions<TMode>,
): UseButtonResult<TMode>
export function useButton(options: ButtonOptions): UseButtonResult<ButtonMode> {
  const isCustom = usesCustomMode(options)
  const { disabled, disabledBehavior = 'native', isLoading = false } = options
  const state = {
    disabledState: getDisabledState({ disabled, disabledBehavior, isLoading }),
    isFocusVisible: useIsFocusVisible(),
    isLoading,
  }

  return isCustom
    ? getCustomButton(options, state)
    : getNativeButton(options, state)
}

function usesCustomMode(
  options: ButtonOptions,
): options is
  | UseButtonOptions<'custom'>
  | UseButtonOptions<'custom', ButtonComponentRoot> {
  const { as, mode } = options
  if (typeof as === 'string') return as !== 'button'
  if (as !== undefined && mode === undefined) {
    throw new Error('Button requires a mode when as is a React component.')
  }
  return mode === 'custom'
}
