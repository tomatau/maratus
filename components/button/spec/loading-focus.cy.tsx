import type { ButtonProps } from '../src'
import type { ComponentPropsWithRef } from 'react'
import { Button } from '../src'

const roots = [
  {
    id: 'PRD-017',
    name: 'native button',
    tag: 'button',
    props: {},
    tabIndex: undefined,
  },
  {
    id: 'PRD-018',
    name: 'custom root',
    tag: 'span',
    props: { as: 'span' },
    tabIndex: '0',
  },
] satisfies {
  id: string
  name: string
  tag: string
  props: ButtonProps
  tabIndex: string | undefined
}[]

// An adapter that leaves the tab order unless it is given a tab stop.
function UntabbableRoot(props: ComponentPropsWithRef<'button'>) {
  return (
    <button
      tabIndex={-1}
      {...props}
    />
  )
}

const focusableDisabled = {
  children: 'Save',
  disabled: true,
  disabledBehavior: 'focusable',
} as const

describe('Button loading focus', () => {
  for (const { name, tag, render } of [
    {
      name: 'native button with a negative tabIndex',
      tag: 'button',
      render: (isLoading: boolean) => (
        <Button
          {...focusableDisabled}
          isLoading={isLoading}
          tabIndex={-1}
        />
      ),
    },
    {
      name: 'custom root with a negative tabIndex',
      tag: 'span',
      render: (isLoading: boolean) => (
        <Button
          {...focusableDisabled}
          as="span"
          isLoading={isLoading}
          tabIndex={-1}
        />
      ),
    },
    {
      name: 'native React root without a tabIndex',
      tag: 'button',
      render: (isLoading: boolean) => (
        <Button
          {...focusableDisabled}
          as={UntabbableRoot}
          mode="native"
          isLoading={isLoading}
        />
      ),
    },
  ]) {
    it(`GPRD-011 Tab reaches a focusable disabled ${name} before, during, and after loading`, () => {
      const view = (isLoading: boolean) => (
        <>
          <input aria-label="Before" />
          {render(isLoading)}
        </>
      )
      const assertTabReaches = () => {
        cy.get('[aria-label="Before"]').focus()
        cy.realPress('Tab')
        cy.get(tag).should('be.focused')
      }

      cy.mount(view(false)).then(({ rerender }) => {
        assertTabReaches()
        cy.then(() => rerender(view(true)))
        cy.get(tag).should('have.attr', 'data-loading')
        assertTabReaches()
        cy.then(() => rerender(view(false)))
        cy.get(tag).should('not.have.attr', 'data-loading')
        assertTabReaches()
      })
    })
  }

  it('GPRD-011 keeps an authored non-negative tabIndex on a focusable disabled native React root', () => {
    cy.mount(
      <Button
        {...focusableDisabled}
        as={UntabbableRoot}
        mode="native"
        tabIndex={1}
      />,
    )

    cy.get('button').should('have.attr', 'tabindex', '1')
  })

  for (const { id, name, tag, props, tabIndex } of roots) {
    it(`REQ-029 ${id} GPRD-011 Tab and Shift+Tab reach and leave a focusable loading ${name}`, () => {
      cy.mount(
        <>
          <input aria-label="Before" />
          <Button
            {...props}
            disabledBehavior="focusable"
            isLoading
          >
            Save
          </Button>
          <input aria-label="After" />
        </>,
      )

      cy.get(tag).should(($button) => {
        expect($button.attr('tabindex')).to.equal(tabIndex)
      })
      cy.get('[aria-label="Before"]').focus()
      cy.realPress('Tab')
      cy.get(tag).should('be.focused')
      cy.realPress('Tab')
      cy.get('[aria-label="After"]').should('be.focused')
      cy.realPress(['Shift', 'Tab'])
      cy.get(tag).should('be.focused')
      cy.realPress(['Shift', 'Tab'])
      cy.get('[aria-label="Before"]').should('be.focused')
    })

    it(`${id} keeps an authored non-negative tabIndex and replaces a negative one on a focusable loading ${name}`, () => {
      cy.mount(
        <>
          <Button
            {...props}
            disabledBehavior="focusable"
            isLoading
            tabIndex={1}
          >
            Positive
          </Button>
          <Button
            {...props}
            disabledBehavior="focusable"
            isLoading
            tabIndex={-1}
          >
            Negative
          </Button>
        </>,
      )

      cy.contains(tag, 'Positive').should('have.attr', 'tabindex', '1')
      cy.contains(tag, 'Negative').should('have.attr', 'tabindex', '0')
    })

    it(`PRD-019 keeps a focused ${name} focused as focusable loading starts and ends`, () => {
      const blur = cy.stub().as('blur')
      const view = (isLoading: boolean) => (
        <Button
          {...props}
          disabledBehavior="focusable"
          isLoading={isLoading}
          tabIndex={-1}
          onBlur={blur}
        >
          Save
        </Button>
      )

      cy.mount(view(false)).then(({ rerender }) => {
        cy.get(tag).focus().should('be.focused')
        cy.then(() => rerender(view(true)))
        cy.get(tag).should('have.attr', 'data-loading')
        cy.get(tag).should('be.focused').and('have.attr', 'tabindex', '0')
        cy.then(() => rerender(view(false)))
        cy.get(tag).should('not.have.attr', 'data-loading')
        cy.get(tag).should('be.focused').and('have.attr', 'tabindex', '-1')
        cy.get('@blur').should('not.have.been.called')
      })
    })
  }

  it('PRD-017 a focused native button loses focus when native loading disables it, and stays unfocused afterwards', () => {
    const view = (isLoading: boolean) => (
      <Button isLoading={isLoading}>Save</Button>
    )

    cy.mount(view(false)).then(({ rerender }) => {
      cy.get('button').focus().should('be.focused')
      cy.then(() => rerender(view(true)))
      cy.get('button').should('be.disabled').and('not.be.focused')
      cy.then(() => rerender(view(false)))
      cy.get('button').should('be.enabled').and('not.be.focused')
    })
  })

  it('PRD-018 a focused custom root keeps focus as native loading removes its default tab stop', () => {
    const view = (isLoading: boolean) => (
      <>
        <input aria-label="Before" />
        <Button
          as="span"
          isLoading={isLoading}
        >
          Save
        </Button>
        <input aria-label="After" />
      </>
    )

    cy.mount(view(false)).then(({ rerender }) => {
      cy.get('span').focus().should('be.focused')
      cy.then(() => rerender(view(true)))
      cy.get('span').should('be.focused').and('have.attr', 'tabindex', '-1')
      cy.realPress('Tab')
      cy.get('[aria-label="After"]').should('be.focused')
      cy.get('span').focus().should('be.focused')
      cy.realPress(['Shift', 'Tab'])
      cy.get('[aria-label="Before"]').should('be.focused')
      cy.get('[aria-label="Before"]').focus()
      cy.realPress('Tab')
      cy.get('[aria-label="After"]').should('be.focused')
      cy.then(() => rerender(view(false)))
      cy.get('span').should('have.attr', 'tabindex', '0')
    })
  })

  it('PRD-018 preserves an authored tab stop on a custom root with native loading behaviour', () => {
    cy.mount(
      <>
        <Button
          as="span"
          isLoading
          tabIndex={1}
        >
          Save
        </Button>
        <button type="button">After</button>
      </>,
    )

    // A positive tabindex comes before every tabindex 0 element.
    cy.contains('button', 'After').focus()
    cy.realPress(['Shift', 'Tab'])
    cy.get('span').should('be.focused').and('have.attr', 'tabindex', '1')
  })
})
