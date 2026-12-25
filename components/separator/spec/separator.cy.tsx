import type { HTMLAttributes } from 'react'
import { Separator } from '../src'

function CustomRoot(props: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      data-testid="custom-root"
      {...props}
    />
  )
}

describe('Separator', () => {
  describe('accessibility', () => {
    it('REQ-001 REQ-002 renders with horizontal semantics and has no automatic axe violations', () => {
      cy.mount(<Separator />)

      cy.get('hr').should('not.have.attr', 'aria-hidden', 'true')

      cy.injectAxeAtRoot()
      cy.auditA11y()
    })
  })

  describe('semantics', () => {
    it('REQ-003 supports decorative mode', () => {
      cy.mount(<Separator isDecorative />)

      cy.get('hr').should('have.attr', 'aria-hidden', 'true')
    })

    it('REQ-004 does not set separator role on horizontal hr output', () => {
      cy.mount(<Separator />)

      cy.get('hr').should('not.have.attr', 'role', 'separator')
    })

    it('REQ-005 allows presentation roles on horizontal hr output', () => {
      cy.mount(<Separator role="presentation" />)

      cy.get('hr').should('have.attr', 'role', 'presentation')
    })

    it('REQ-006 supports vertical orientation', () => {
      cy.mount(<Separator orientation="vertical" />)

      cy.getRootElement()
        .should('have.attr', 'role', 'separator')
        .and('have.attr', 'aria-orientation', 'vertical')
    })

    it('REQ-006 supports vertical orientation on an hr root', () => {
      cy.mount(
        <Separator
          as="hr"
          orientation="vertical"
        />,
      )

      cy.get('hr').should('have.attr', 'aria-orientation', 'vertical')
    })

    it('GPRD-006 keeps its role and orientation over consumer values', () => {
      cy.mount(
        <Separator
          aria-orientation="horizontal"
          as="div"
          orientation="vertical"
          role="presentation"
        />,
      )

      cy.getRootElement()
        .should('have.attr', 'role', 'separator')
        .and('have.attr', 'aria-orientation', 'vertical')
    })
  })

  describe('rendering customisation', () => {
    it('GPRD-001 GPRD-002 REQ-010 supports horizontal intrinsic roots through as', () => {
      cy.mount(<Separator as="div" />)

      cy.getRootElement()
        .should('have.attr', 'role', 'separator')
        .and('not.have.attr', 'aria-orientation')
    })

    for (const as of ['hr', 'span'] as const) {
      it(`GPRD-012 renders only valid HTML attributes on ${as}`, () => {
        cy.mount(
          <Separator
            as={as}
            id="divider"
            isDecorative
            orientation="vertical"
          />,
        )

        cy.getRootElement().should(($separator) => {
          const semanticAttributes = as === 'hr' ? [] : ['role']

          expect($separator[0].getAttributeNames()).to.have.members([
            'aria-hidden',
            'aria-orientation',
            'class',
            'id',
            ...semanticAttributes,
          ])
        })
      })
    }

    it('GPRD-002 REQ-010 supports custom component roots through as', () => {
      cy.mount(<Separator as={CustomRoot} />)

      cy.getByTestId('custom-root')
        .should('have.attr', 'role', 'separator')
        .and('not.have.attr', 'aria-orientation')
    })

    it('GPRD-002 REQ-006 supports vertical custom component roots through as', () => {
      cy.mount(
        <Separator
          as={CustomRoot}
          orientation="vertical"
        />,
      )

      cy.getByTestId('custom-root')
        .should('have.attr', 'role', 'separator')
        .and('have.attr', 'aria-orientation', 'vertical')
    })
  })
})
