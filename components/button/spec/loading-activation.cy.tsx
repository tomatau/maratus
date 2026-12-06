import type { ButtonProps } from '../src'
import type { KeyboardEvent } from 'react'
import { Button } from '../src'

// The roots that stay operable while loading, so Button must cancel for them.
const roots = [
  {
    name: 'focusable native button',
    tag: 'button',
    props: { disabledBehavior: 'focusable' },
  },
  { name: 'custom root', tag: 'span', props: { as: 'span' } },
  {
    name: 'focusable custom root',
    tag: 'span',
    props: { as: 'span', disabledBehavior: 'focusable' },
  },
] satisfies { name: string; tag: string; props: ButtonProps }[]

describe('Button loading activation', () => {
  for (const { name, tag, props } of roots) {
    it(`PRD-020 GPRD-008 cancels pointer and direct clicks on a loading ${name}`, () => {
      const consumerClick = cy.stub().as('consumerClick')
      const cancelled: boolean[] = []

      cy.mount(
        <div onClick={(event) => cancelled.push(event.defaultPrevented)}>
          <Button
            {...props}
            isLoading
            onClick={consumerClick}
          >
            Save
          </Button>
        </div>,
      )

      cy.get(tag).realClick()
      cy.get(tag).then(($button) => $button[0].click())

      cy.wrap(cancelled).should('deep.equal', [true, true])
      cy.get('@consumerClick').should('not.have.been.called')
    })

    it(`PRD-021 skips pointer-down handlers and keeps pointer focus on a loading ${name}`, () => {
      const pointerDown = cy.stub().as('pointerDown')
      const mouseDown = cy.stub().as('mouseDown')
      const touchStart = cy.stub().as('touchStart')
      const prevented: boolean[] = []

      cy.mount(
        <div
          onPointerDown={(event) => prevented.push(event.defaultPrevented)}
          onMouseDown={(event) => prevented.push(event.defaultPrevented)}
          onTouchStart={(event) => prevented.push(event.defaultPrevented)}
        >
          <Button
            {...props}
            isLoading
            onMouseDown={mouseDown}
            onPointerDown={pointerDown}
            onTouchStart={touchStart}
          >
            Save
          </Button>
        </div>,
      )

      cy.get(tag).realClick().should('be.focused')
      cy.wrap(prevented).should('deep.equal', [false, false])
      cy.then(() => {
        prevented.length = 0
      })
      cy.get(tag).realTouch()
      cy.wrap(prevented).should('deep.equal', [false, false, false])
      cy.get('@pointerDown').should('not.have.been.called')
      cy.get('@mouseDown').should('not.have.been.called')
      cy.get('@touchStart').should('not.have.been.called')
    })

    for (const { press, key } of [
      { press: 'Enter', key: 'Enter' },
      { press: 'Space', key: ' ' },
    ] as const) {
      it(`PRD-022 GPRD-008 cancels ${press} on keydown and keyup without a click on a loading ${name}`, () => {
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
            <Button
              {...props}
              isLoading
              onKeyDown={keyDown}
              onKeyUp={keyUp}
            >
              Save
            </Button>
          </div>,
        )

        cy.get(tag).focus().realPress(press)

        cy.wrap(keys).should('deep.equal', [
          ['keydown', key, true],
          ['keyup', key, true],
        ])
        cy.get('@keyDown').should('not.have.been.called')
        cy.get('@keyUp').should('not.have.been.called')
        cy.get('@click').should('not.have.been.called')
      })
    }

    it(`PRD-022 passes other keys to the consumer on a loading ${name}`, () => {
      const keys: [string, string, boolean][] = []
      const recordKey = (event: KeyboardEvent) => {
        keys.push([event.type, event.key, event.defaultPrevented])
      }

      cy.mount(
        <Button
          {...props}
          isLoading
          onKeyDown={recordKey}
          onKeyUp={recordKey}
        >
          Save
        </Button>,
      )

      cy.get(tag).focus().realPress('Escape')

      cy.wrap(keys).should('deep.equal', [
        ['keydown', 'Escape', false],
        ['keyup', 'Escape', false],
      ])
    })
  }
})
