import type {
  SeparatorState,
  UseSeparatorOptions,
  UseSeparatorResult,
} from './Separator.types'
import { getCustomSeparator } from './getCustomSeparator'
import { getNativeSeparator } from './getNativeSeparator'

export function useSeparator({
  isDecorative = false,
  mode = 'native',
  orientation = 'horizontal',
  ...options
}: UseSeparatorOptions): UseSeparatorResult {
  const state: SeparatorState = {
    isDecorative,
    isVertical: orientation === 'vertical',
  }

  return mode === 'custom'
    ? getCustomSeparator(options, state)
    : getNativeSeparator(options, state)
}
