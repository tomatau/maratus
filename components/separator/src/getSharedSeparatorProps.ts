import type { SeparatorRootProps, SeparatorState } from './Separator.types'
import clsx from 'clsx'
import styles from './Separator.module.css'

export function getSharedSeparatorProps(
  options: SeparatorRootProps,
  { isDecorative, isVertical }: SeparatorState,
): SeparatorRootProps {
  return {
    ...options,
    'aria-hidden': isDecorative ? true : options['aria-hidden'],
    'aria-orientation': isVertical ? 'vertical' : undefined,
    className: clsx(
      styles.separator,
      isVertical && styles.vertical,
      options.className,
    ),
  }
}
