import type { ComponentPropsWithRef, ElementType } from 'react'
import { useSeparator } from './useSeparator'

export type SeparatorProps = ComponentPropsWithRef<'hr'> & {
  as?: ElementType
  isDecorative?: boolean
  orientation?: 'horizontal' | 'vertical'
}

export function Separator(props: SeparatorProps) {
  const { as, ...hookProps } = props
  const { orientation = 'horizontal' } = hookProps
  const defaultTag = orientation === 'vertical' ? 'div' : 'hr'
  const Root = as ?? defaultTag
  const { separatorProps } = useSeparator({
    ...hookProps,
    mode: Root === 'hr' ? 'native' : 'custom',
  })

  return <Root {...separatorProps} />
}
