import type {
  ButtonMode,
  ButtonState,
  ButtonStateOptions,
  CustomButtonOptions,
  NativeButtonOptions,
  ReactRoot,
  ReactRootButtonOptions,
  UseButtonOptions,
  UseButtonResult,
  UseReactRootButtonResult,
} from './Button.types'
import type { ElementType } from 'react'
import { useIsFocusVisible } from '@maratus-lib/focus-modality'
import { getDisabledState, omitProps } from '@maratus-lib/props'
import { getCustomButton } from './getCustomButton'
import { getNativeButton } from './getNativeButton'
import { NATIVE_BUTTON_ONLY_PROPS } from './nativeButtonOnlyProps'

type ButtonInput = {
  as?: ElementType
  mode?: ButtonMode
} & ButtonStateOptions

export function useButton<TRoot extends ReactRoot, TMode extends ButtonMode>(
  options: { as: TRoot } & ReactRootButtonOptions<NoInfer<TRoot>, TMode>,
): UseReactRootButtonResult<TRoot, TMode>
export function useButton(
  options: NativeButtonOptions,
): UseButtonResult<'native'>
export function useButton(
  options: CustomButtonOptions,
): UseButtonResult<'custom'>
// A choice between intrinsic roots fits neither overload above.
export function useButton(options: UseButtonOptions): UseButtonResult
export function useButton(options: ButtonInput): UseButtonResult {
  return useButtonProps(options)
}

// Button calls this directly: its own overloads already check its props.
export function useButtonProps({
  as = 'button',
  mode: declaredMode,
  disabled,
  disabledBehavior = 'native',
  isLoading = false,
  kind,
  pressed,
  ...options
}: ButtonInput): UseButtonResult {
  const mode = getButtonMode(as, declaredMode)
  const isIntrinsicRoot = typeof as === 'string'
  const state: ButtonState = {
    disabledState: getDisabledState({ disabled, disabledBehavior, isLoading }),
    isFocusVisible: useIsFocusVisible(),
    isLoading,
    pressed: kind === 'toggle' ? pressed : undefined,
  }

  switch (mode) {
    case 'custom':
      // A React root keeps these names, since it may declare them itself.
      return getCustomButton(
        isIntrinsicRoot
          ? omitProps(options, NATIVE_BUTTON_ONLY_PROPS)
          : options,
        state,
      )
    case 'native':
      return getNativeButton(options, {
        ...state,
        isReactRoot: !isIntrinsicRoot,
      })
  }
}

function getButtonMode(
  root: ElementType,
  mode: ButtonMode = 'native',
): ButtonMode {
  if (typeof root !== 'string') return mode
  return root === 'button' ? 'native' : 'custom'
}
