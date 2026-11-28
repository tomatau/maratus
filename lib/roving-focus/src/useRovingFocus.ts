import type { KeyboardEvent, RefCallback, RefObject } from 'react'
import { useCallback, useLayoutEffect, useRef } from 'react'

const ITEM_SELECTOR = '[role="option"], [role="radio"]'

// Maps a key to the index it moves focus to, given the current index.
export type Navigation = Partial<
  Record<string, (index: number, count: number) => number>
>

const next = (index: number, count: number) => (index + 1) % count
const previous = (index: number, count: number) => (index - 1 + count) % count

// The APG radio group wraps on all four arrows.
export const RADIO_NAVIGATION: Navigation = {
  ArrowDown: next,
  ArrowLeft: previous,
  ArrowRight: next,
  ArrowUp: previous,
}

// The APG listbox stops at its ends, and adds Home and End.
export const LISTBOX_NAVIGATION: Navigation = {
  ArrowDown: (index, count) => Math.min(index + 1, count - 1),
  ArrowUp: (index) => Math.max(index - 1, 0),
  End: (_index, count) => count - 1,
  Home: () => 0,
}

type KeyDownHandler = (event: KeyboardEvent<HTMLElement>) => void

type ItemOptions = {
  isDisabled: boolean
  isSelected: boolean
  navigation: Navigation
  // Moving focus onto an item selects it, as in a radio group.
  selectsOnMove: boolean
}

export type RovingFocus = {
  containerRef: RefCallback<HTMLElement>
  // Adds navigation keys after the given onKeyDown, and the item's tabindex.
  getItemProps: <THandlers extends object>(
    handlers: THandlers & { onKeyDown?: KeyDownHandler },
    options: ItemOptions,
  ) => Omit<THandlers, 'onKeyDown'> & {
    onKeyDown: KeyDownHandler
    tabIndex: -1
  }
}

type Rendered = { signature: string }

// Items render tabindex -1, and the DOM holds which one is the tab stop.
export function useRovingFocus(
  disabledBehavior: 'focusable' | 'native',
): RovingFocus {
  const containerRef = useRef<HTMLElement | null>(null)
  // A stable callback fits any container element's ref.
  const setContainer = useCallback((element: HTMLElement | null) => {
    containerRef.current = element
  }, [])
  // The item getters fill this during render, before the effect reads it.
  const rendered: Rendered = { signature: '' }
  const isNavigable = (item: HTMLElement) =>
    disabledBehavior !== 'native' ||
    item.getAttribute('aria-disabled') !== 'true'

  useTabStopSync(containerRef, rendered, isNavigable)

  const moveFocus = (
    event: KeyboardEvent<HTMLElement>,
    { navigation, selectsOnMove }: ItemOptions,
  ) => {
    const target = navigation[event.key]
    if (!target) return
    // Navigation keys move focus, so they must not scroll the page.
    event.preventDefault()
    const current = event.currentTarget
    const items = getItems(containerRef.current).filter(
      (item) => item === current || isNavigable(item),
    )
    const item = items[target(items.indexOf(current), items.length)]
    if (!item || item === current) return
    item.focus()
    // A disabled item takes focus without being selected.
    if (selectsOnMove && item.getAttribute('aria-disabled') !== 'true') {
      item.click()
    }
  }

  return {
    containerRef: setContainer,
    getItemProps: (handlers, options) => {
      // An unchanged signature lets the effect skip the DOM.
      rendered.signature += `${Number(options.isSelected)}${Number(options.isDisabled)}`
      return {
        ...handlers,
        onKeyDown: (event) => {
          handlers.onKeyDown?.(event)
          if (!event.defaultPrevented) moveFocus(event, options)
        },
        // The effect promotes one item to the tab stop after render.
        tabIndex: -1,
      }
    },
  }
}

// After render, puts the tab stop on the selected or first navigable item.
function useTabStopSync(
  containerRef: RefObject<HTMLElement | null>,
  rendered: Rendered,
  isNavigable: (item: HTMLElement) => boolean,
) {
  const synced = useRef({ signature: '', tabStop: null as HTMLElement | null })

  useLayoutEffect(() => {
    const { signature, tabStop: previous } = synced.current
    // A remounted tab stop renders -1 again without changing the signature.
    if (rendered.signature === signature && (previous?.isConnected ?? true)) {
      return
    }
    const items = getItems(containerRef.current).filter(isNavigable)
    const tabStop = items.find(isSelectedItem) ?? items.at(0) ?? null
    synced.current = { signature: rendered.signature, tabStop }
    if (tabStop === previous) return
    previous?.setAttribute('tabindex', '-1')
    tabStop?.setAttribute('tabindex', '0')
  })
}

function getItems(container: HTMLElement | null): HTMLElement[] {
  return [...(container?.querySelectorAll<HTMLElement>(ITEM_SELECTOR) ?? [])]
}

function isSelectedItem(item: HTMLElement): boolean {
  return (
    item.getAttribute('aria-checked') === 'true' ||
    item.getAttribute('aria-selected') === 'true'
  )
}
