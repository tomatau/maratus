import type { ComponentPropsWithRef, ElementType, HTMLAttributes } from 'react'

// `native` renders the native <hr>; `custom` adds the
// semantics a non-native root needs.
export type SeparatorMode = 'native' | 'custom'

type SeparatorOwnProps = {
  isDecorative?: boolean
  orientation?: 'horizontal' | 'vertical'
}

export type SeparatorProps = ComponentPropsWithRef<'hr'> &
  SeparatorOwnProps & { as?: ElementType }

export type UseSeparatorOptions = ComponentPropsWithRef<'hr'> &
  SeparatorOwnProps & { mode?: SeparatorMode }

export type SeparatorRootProps = HTMLAttributes<
  HTMLDivElement | HTMLHRElement
> &
  Pick<ComponentPropsWithRef<'hr'>, 'ref'>

export type UseSeparatorResult = {
  separatorProps: SeparatorRootProps
}

export type SeparatorState = {
  isDecorative: boolean
  isVertical: boolean
}
