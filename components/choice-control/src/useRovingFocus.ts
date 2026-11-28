import type { ChoiceControlDisabledBehavior } from './ChoiceControl.types'
import type { KeyboardEvent, RefObject } from 'react'
import { useLayoutEffect, useRef } from 'react'

const ITEM_SELECTOR = '[role="radio"]'

const ARROW_DIRECTIONS: Partial<Record<string, 1 | -1>> = {
  ArrowDown: 1,
  ArrowLeft: -1,
  ArrowRight: 1,
  ArrowUp: -1,
}

export type RovingFocus = {
  containerRef: RefObject<HTMLElement | null>
  // Moves focus on an arrow key, and selects the item it reaches if asked.
  moveFocus: (
    event: KeyboardEvent<HTMLElement>,
    options: { selectsOnMove: boolean },
  ) => void
  // Records an item's tab stop inputs, so an unchanged render skips the DOM.
  record: (isSelected: boolean, isDisabled: boolean) => void
}

type Rendered = { signature: string }

// Items render tabindex -1, and the DOM holds which one is the tab stop.
export function useRovingFocus(
  disabledBehavior: ChoiceControlDisabledBehavior,
): RovingFocus {
  const containerRef = useRef<HTMLElement | null>(null)
  // The item getters fill this during render, before the effect reads it.
  const rendered: Rendered = { signature: '' }
  const isNavigable = (item: HTMLElement) =>
    disabledBehavior !== 'native' ||
    item.getAttribute('aria-disabled') !== 'true'

  useTabStopSync(containerRef, rendered, isNavigable)

  return {
    containerRef,
    moveFocus: (event, { selectsOnMove }) => {
      const direction = ARROW_DIRECTIONS[event.key]
      if (!direction) return
      // Arrow keys move focus, so they must not scroll the page.
      event.preventDefault()
      const current = event.currentTarget
      const items = getItems(containerRef.current).filter(
        (item) => item === current || isNavigable(item),
      )
      const next = items.at((items.indexOf(current) + direction) % items.length)
      if (!next || next === current) return
      next.focus()
      // A disabled item takes focus without being selected.
      if (selectsOnMove && next.getAttribute('aria-disabled') !== 'true') {
        next.click()
      }
    },
    record: (isSelected, isDisabled) => {
      rendered.signature += `${Number(isSelected)}${Number(isDisabled)}`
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
  return item.getAttribute('aria-checked') === 'true'
}
