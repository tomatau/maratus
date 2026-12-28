import type { ButtonProps } from '../src'
import { getByRole } from '@testing-library/react'
import { Button } from '../src'

const roots = [
  {
    nativeId: ' PRD-017',
    name: 'native button',
    tag: 'button',
    props: {},
    isNativeDisabled: true,
    ariaDisabled: null,
  },
  {
    nativeId: ' PRD-017',
    name: 'focusable native button',
    tag: 'button',
    props: { disabledBehavior: 'focusable' },
    isNativeDisabled: false,
    ariaDisabled: 'true',
  },
  {
    nativeId: '',
    name: 'custom root',
    tag: 'span',
    props: { as: 'span' },
    isNativeDisabled: false,
    ariaDisabled: 'true',
  },
  {
    nativeId: '',
    name: 'focusable custom root',
    tag: 'span',
    props: { as: 'span', disabledBehavior: 'focusable' },
    isNativeDisabled: false,
    ariaDisabled: 'true',
  },
] satisfies {
  nativeId: string
  name: string
  tag: string
  props: ButtonProps
  isNativeDisabled: boolean
  ariaDisabled: string | null
}[]

describe('Button loading ARIA', () => {
  for (const {
    nativeId,
    name,
    tag,
    props,
    isNativeDisabled,
    ariaDisabled,
  } of roots) {
    it(`PRD-001 PRD-015 ${isNativeDisabled ? 'REQ-031' : 'PRD-016'}${nativeId} GREQ-002 REQ-008 GPRD-008 exposes loading semantics only while loading on a ${name}`, () => {
      const onClick = cy.stub().as('onClick')
      const view = (isLoading: boolean) => (
        <Button
          {...props}
          isLoading={isLoading}
          onClick={onClick}
        >
          Save
        </Button>
      )
      // Each input adds one call while idle and none while loading.
      let calls = 0
      const activate = (isLoading: boolean) => {
        cy.get(tag).realClick()
        if (!isLoading) calls += 1
        cy.get('@onClick').should('have.callCount', calls)
        // A natively disabled button takes no focus.
        if (isLoading && isNativeDisabled) return
        for (const key of ['Enter', 'Space'] as const) {
          cy.get(tag).focus().realPress(key)
          if (!isLoading) calls += 1
          cy.get('@onClick').should('have.callCount', calls)
        }
      }
      const assertState = (isLoading: boolean) => {
        cy.get(tag)
          .parent()
          .should(($container) => {
            const button = getByRole($container[0], 'button', {
              name: 'Save',
              busy: isLoading,
            })
            expect(button.getAttribute('aria-busy')).to.equal(
              isLoading ? 'true' : null,
            )
            expect(button.getAttribute('data-loading')).to.equal(
              isLoading ? '' : null,
            )
            expect(button.getAttribute('aria-disabled')).to.equal(
              isLoading ? ariaDisabled : null,
            )
            expect(button.hasAttribute('disabled')).to.equal(
              isLoading && isNativeDisabled,
            )
          })
      }

      cy.mount(view(false)).then(({ rerender }) => {
        assertState(false)
        activate(false)
        cy.then(() => rerender(view(true)))
        assertState(true)
        activate(true)
        cy.injectAxeAtRoot()
        cy.auditA11y()
        cy.then(() => rerender(view(false)))
        assertState(false)
        activate(false)
      })
    })

    for (const { supplied, nativeDisabledId } of [
      { supplied: false, nativeDisabledId: 'REQ-030' },
      { supplied: true, nativeDisabledId: 'REQ-031' },
    ]) {
      it(`${isNativeDisabled ? nativeDisabledId : 'PRD-016'} GPRD-006 keeps a supplied ${supplied} aria-disabled while idle and owns it while loading on a ${name}`, () => {
        const view = (isLoading: boolean) => (
          <Button
            {...props}
            aria-disabled={supplied}
            isLoading={isLoading}
          >
            Save
          </Button>
        )
        const assertAriaDisabled = (expected: string | null) =>
          cy.get(tag).should(($button) => {
            expect($button[0].getAttribute('aria-disabled')).to.equal(expected)
          })

        cy.mount(view(false)).then(({ rerender }) => {
          assertAriaDisabled(String(supplied))
          cy.then(() => rerender(view(true)))
          assertAriaDisabled(ariaDisabled)
          cy.then(() => rerender(view(false)))
          assertAriaDisabled(String(supplied))
        })
      })
    }

    it(`PRD-005 keeps an authored false aria-busy in either state and still suppresses activation on a ${name}`, () => {
      const onClick = cy.stub().as('onClick')
      const onKeyDown = cy.stub().as('onKeyDown')
      const onKeyUp = cy.stub().as('onKeyUp')
      const cancelled: boolean[] = []
      const view = (isLoading: boolean) => (
        <div onClick={(event) => cancelled.push(event.defaultPrevented)}>
          <Button
            {...props}
            aria-busy={false}
            isLoading={isLoading}
            onClick={onClick}
            onKeyDown={onKeyDown}
            onKeyUp={onKeyUp}
          >
            Save
          </Button>
        </div>
      )

      cy.mount(view(false)).then(({ rerender }) => {
        cy.get(tag).should('have.attr', 'aria-busy', 'false')
        cy.then(() => rerender(view(true)))
        cy.get(tag).should('have.attr', 'data-loading', '')
        cy.get(tag).should('have.attr', 'aria-busy', 'false')
        cy.get(tag).realClick()
        // A natively disabled button takes no focus, and its click goes nowhere.
        if (!isNativeDisabled) {
          cy.get(tag).focus().realPress('Enter').realPress('Space')
        }
        cy.wrap(cancelled).should('deep.equal', isNativeDisabled ? [] : [true])
        cy.get('@onClick').should('not.have.been.called')
        cy.get('@onKeyDown').should('not.have.been.called')
        cy.get('@onKeyUp').should('not.have.been.called')
      })
    })

    it(`PRD-005 keeps an authored true aria-busy while idle and loading on a ${name}`, () => {
      const view = (isLoading: boolean) => (
        <Button
          {...props}
          aria-busy
          isLoading={isLoading}
        >
          Save
        </Button>
      )

      cy.mount(view(false)).then(({ rerender }) => {
        cy.get(tag).should('have.attr', 'aria-busy', 'true')
        cy.then(() => rerender(view(true)))
        cy.get(tag).should('have.attr', 'data-loading', '')
        cy.get(tag).should('have.attr', 'aria-busy', 'true')
      })
    })
  }
})
