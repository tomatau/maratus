import type { SeparatorProps } from './Separator.types'
import { useSeparator } from './useSeparator'

export function Separator(props: SeparatorProps) {
  const { as, ...hookProps } = props
  const defaultRoot = hookProps.orientation === 'vertical' ? 'div' : 'hr'
  const Root = as ?? defaultRoot
  const { separatorProps } = useSeparator({
    ...hookProps,
    mode: Root === 'hr' ? 'native' : 'custom',
  })

  return <Root {...separatorProps} />
}
