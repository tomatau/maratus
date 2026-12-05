import type { KeyboardEvent } from 'react'
import { Link } from '../src'

const roots = [{ as: 'a', href: '#destination' }, { as: 'span' }] as const

describe('Link loading activation', () => {
  for (const root of roots) {
    it(`PRD-017 GPRD-008 cancels primary clicks on a loading ${root.as}`, () => {
      const consumerClick = cy.stub().as('consumerClick')
      const clicks: {
        prevented: boolean
        modified: boolean
        trusted: boolean
      }[] = []

      cy.mount(
        <div
          onClick={(event) =>
            clicks.push({
              prevented: event.defaultPrevented,
              modified: event.shiftKey,
              trusted: event.nativeEvent.isTrusted,
            })
          }
        >
          <Link
            {...root}
            isLoading
            onClick={consumerClick}
          >
            Settings
          </Link>
        </div>,
      )

      cy.get(root.as).realClick()
      cy.get(root.as).realClick({ shiftKey: true })
      cy.get(root.as).then(($root) => $root[0].click())

      cy.get('@consumerClick').should('not.have.been.called')
      cy.wrap(clicks).should('deep.equal', [
        { prevented: true, modified: false, trusted: true },
        { prevented: true, modified: true, trusted: true },
        { prevented: true, modified: false, trusted: false },
      ])
    })

    it(`PRD-018 suppresses pointer-down handlers and keeps pointer focus on a loading ${root.as}`, () => {
      const pointerDown = cy.stub().as('pointerDown')
      const mouseDown = cy.stub().as('mouseDown')
      const touchStart = cy.stub().as('touchStart')
      const defaults: boolean[] = []

      cy.mount(
        <div
          onPointerDown={(event) => defaults.push(event.defaultPrevented)}
          onMouseDown={(event) => defaults.push(event.defaultPrevented)}
          onTouchStart={(event) => defaults.push(event.defaultPrevented)}
        >
          <Link
            {...root}
            disabledBehavior="focusable"
            isLoading
            onMouseDown={mouseDown}
            onPointerDown={pointerDown}
            onTouchStart={touchStart}
          >
            Settings
          </Link>
        </div>,
      )

      cy.get(root.as).realClick().should('be.focused')
      cy.wrap(defaults).should('deep.equal', [false, false])
      cy.then(() => {
        defaults.length = 0
      })
      cy.get(root.as).realTouch()
      cy.wrap(defaults).should('deep.equal', [false, false, false])
      cy.get('@pointerDown').should('not.have.been.called')
      cy.get('@mouseDown').should('not.have.been.called')
      cy.get('@touchStart').should('not.have.been.called')
    })

    it(`PRD-019 cancels Enter on keydown and keyup on a loading ${root.as} without dispatching a click`, () => {
      const keyDown = cy.stub().as('keyDown')
      const keyUp = cy.stub().as('keyUp')
      const click = cy.stub().as('click')
      const keys: [string, string, boolean][] = []
      const recordKey = (event: KeyboardEvent) => {
        keys.push([event.type, event.key, event.defaultPrevented])
      }

      cy.mount(
        <div
          onKeyDown={recordKey}
          onKeyUp={recordKey}
          onClick={click}
        >
          <Link
            {...root}
            disabledBehavior="focusable"
            isLoading
            onKeyDown={keyDown}
            onKeyUp={keyUp}
          >
            Settings
          </Link>
        </div>,
      )

      cy.get(root.as).focus().realPress('Enter')

      cy.wrap(keys).should('deep.equal', [
        ['keydown', 'Enter', true],
        ['keyup', 'Enter', true],
      ])
      cy.get('@keyDown').should('not.have.been.called')
      cy.get('@keyUp').should('not.have.been.called')
      cy.get('@click').should('not.have.been.called')
    })

    it(`PRD-020 cancels middle-click on a loading ${root.as}`, () => {
      const consumerAuxClick = cy.stub().as('consumerAuxClick')
      const clicks: [number, boolean][] = []

      cy.mount(
        <div
          onAuxClick={(event) =>
            clicks.push([event.button, event.defaultPrevented])
          }
        >
          <Link
            {...root}
            isLoading
            onAuxClick={consumerAuxClick}
          >
            Settings
          </Link>
        </div>,
      )

      cy.get(root.as).realClick({ button: 'middle' })

      cy.wrap(clicks).should('deep.equal', [[1, true]])
      cy.get('@consumerAuxClick').should('not.have.been.called')
    })
  }
})
