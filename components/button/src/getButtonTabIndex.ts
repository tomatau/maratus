import type { DisabledState } from '@maratus-lib/props'

type TabIndexOptions<TFallback> = {
  disabledState: DisabledState
  fallback: TFallback
}

// A focusable disabled button stays in the tab order, whatever was authored.
export function getButtonTabIndex<TFallback extends number | undefined>(
  authored: number | undefined,
  { disabledState, fallback }: TabIndexOptions<TFallback>,
): number | TFallback {
  // Unlike ??, a conditional keeps the fallback's type.
  const tabIndex = authored === undefined ? fallback : authored
  if (disabledState !== 'focusableDisabled' || tabIndex === undefined) {
    return tabIndex
  }
  return Math.max(tabIndex, 0)
}
