import { useButton } from '.'

// GPRD-004 useButton returns named prop bags
export const RESULT_KEYS: Record<keyof ReturnType<typeof useButton>, true> = {
  buttonProps: true,
}

// REQ-028 useButton rejects native button attributes on a custom root
export const CUSTOM_ROOT_WITH_TYPE = () =>
  // @ts-expect-error type applies only to a native button
  useButton({ mode: 'custom', type: 'submit' })
