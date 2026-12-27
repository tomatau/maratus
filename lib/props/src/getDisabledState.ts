export type DisabledBehavior = 'focusable' | 'native'

export type DisabledState = 'disabled' | 'enabled' | 'focusableDisabled'

// Loading disables a control as well, so it resolves the same way.
export function getDisabledState({
  disabled,
  disabledBehavior,
  isLoading = false,
}: {
  disabled: boolean | undefined
  disabledBehavior: DisabledBehavior
  isLoading?: boolean
}): DisabledState {
  if (!disabled && !isLoading) return 'enabled'
  return disabledBehavior === 'focusable' ? 'focusableDisabled' : 'disabled'
}
