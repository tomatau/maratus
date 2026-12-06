import type {
  ButtonComponentRoot,
  ButtonMode,
  ButtonProps,
  ButtonState,
  ButtonStateOptions,
  IntrinsicButtonMode,
  UseButtonOptions,
  UseButtonResult,
} from './Button.types'
import type { ElementType, JSX } from 'react'
import { useIsFocusVisible } from '@maratus-lib/focus-modality'
import { getDisabledState } from '@maratus-lib/props'
import { getCustomButton } from './getCustomButton'
import { getNativeButton } from './getNativeButton'

type ButtonInput = {
  as?: ElementType
  mode?: ButtonMode
} & ButtonStateOptions

export function useButton<
  TMode extends ButtonMode,
  TRoot extends ButtonComponentRoot,
>(
  options: { as: TRoot; mode: TMode } & UseButtonOptions<TMode, NoInfer<TRoot>>,
): UseButtonResult<TMode, TRoot>
export function useButton<TRoot extends keyof JSX.IntrinsicElements>(
  options: { as: TRoot } & ButtonProps<NoInfer<TRoot>>,
): UseButtonResult<IntrinsicButtonMode<TRoot>>
export function useButton(
  options: UseButtonOptions<'native'>,
): UseButtonResult<'native'>
export function useButton(
  options: UseButtonOptions<'custom'>,
): UseButtonResult<'custom'>
export function useButton<TMode extends ButtonMode>(
  options: UseButtonOptions<TMode>,
): UseButtonResult<TMode>
export function useButton(options: ButtonInput): UseButtonResult<ButtonMode> {
  return useButtonProps(options)
}

// Button calls this directly: its own overloads already check its props.
export function useButtonProps(
  options: ButtonInput,
): UseButtonResult<ButtonMode> {
  const {
    as = 'button',
    mode: declaredMode,
    disabled,
    disabledBehavior = 'native',
    isLoading = false,
  } = options
  const mode = getButtonMode(as, declaredMode)
  const state: ButtonState = {
    disabledState: getDisabledState({ disabled, disabledBehavior, isLoading }),
    isFocusVisible: useIsFocusVisible(),
    isLoading,
  }

  switch (mode) {
    case 'custom':
      return getCustomButton(options, state)
    case 'native':
      return getNativeButton(options, state)
  }
}

function getButtonMode(
  root: ElementType,
  mode: ButtonMode = 'native',
): ButtonMode {
  if (typeof root !== 'string') return mode
  return root === 'button' ? 'native' : 'custom'
}
