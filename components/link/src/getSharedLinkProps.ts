import type { LinkState } from './Link.types'
import type { HTMLAttributes } from 'react'
import clsx from 'clsx'
import styles from './Link.module.css'

type LinkOptions = Pick<HTMLAttributes<HTMLElement>, 'aria-busy' | 'className'>

export function getSharedLinkProps<TOptions extends LinkOptions>(
  options: TOptions,
  { isFocusVisible, isLoading }: LinkState,
) {
  const { 'aria-busy': ariaBusy, className, ...elementProps } = options

  return {
    ...elementProps,
    className: clsx(styles.link, className),
    'aria-busy': ariaBusy ?? (isLoading ? true : undefined),
    'data-focus-visible': isFocusVisible ? ('' as const) : undefined,
    'data-loading': isLoading ? ('' as const) : undefined,
  }
}
