export type DisabledBehavior = 'focusable' | 'native'

export type DisabledState = 'disabled' | 'enabled' | 'focusableDisabled'

export function getDisabledState({
  disabled,
  disabledBehavior,
}: {
  disabled: boolean | undefined
  disabledBehavior: DisabledBehavior
}): DisabledState {
  if (!disabled) return 'enabled'
  return disabledBehavior === 'focusable' ? 'focusableDisabled' : 'disabled'
}
