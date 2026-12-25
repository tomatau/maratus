import type {
  SeparatorRootProps,
  SeparatorState,
  UseSeparatorResult,
} from './Separator.types'
import { getSharedSeparatorProps } from './getSharedSeparatorProps'

export function getCustomSeparator(
  options: SeparatorRootProps,
  state: SeparatorState,
): UseSeparatorResult {
  return {
    separatorProps: {
      ...getSharedSeparatorProps(options, state),
      role: 'separator',
    },
  }
}
