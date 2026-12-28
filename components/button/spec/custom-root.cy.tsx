import type { ButtonProps } from '../src'
import type { ComponentPropsWithoutRef } from 'react'
import { getByRole } from '@testing-library/react'
import { Button } from '../src'

describe('Button custom mode', () => {
  it('GPRD-001 GPRD-002 REQ-023 REQ-024 REQ-027 non-native intrinsic roots expose button semantics when rendered with as', () => {
    cy.mount(<Button as="div">Press me</Button>)

    cy.getRootElement()
      .should('have.attr', 'role', 'button')
      .and('have.attr', 'tabindex', '0')
      .and('not.have.attr', 'disabled')
  })

  it('GPRD-002 REQ-023 REQ-024 REQ-027 custom component roots are supported through as', () => {
    function SpanRoot(props: ComponentPropsWithoutRef<'span'>) {
      return (
        <span
          data-adapter="span"
          {...props}
        />
      )
    }

    cy.mount(
      <Button
        as={SpanRoot}
        mode="custom"
      >
        Settings
      </Button>,
    )

    cy.getRootElement()
      .should('have.prop', 'tagName', 'SPAN')
      .and('have.attr', 'data-adapter', 'span')
      .and('have.attr', 'role', 'button')
      .and('have.attr', 'tabindex', '0')
      .and('not.have.attr', 'disabled')
  })

  for (const { root, props, attributes } of [
    {
      root: 'button',
      props: { as: 'button' },
      attributes: ['class', 'disabled', 'id'],
    },
    {
      root: 'span',
      props: { as: 'span' },
      attributes: ['aria-disabled', 'class', 'id', 'role', 'tabindex'],
    },
  ] satisfies { root: string; props: ButtonProps; attributes: string[] }[]) {
    it(`GREQ-001 renders only valid HTML attributes on ${root}`, () => {
      cy.mount(
        <Button
          {...props}
          disabled
          id="save"
        >
          Save
        </Button>,
      )

      cy.getRootElement().should(($root) => {
        expect($root[0].getAttributeNames()).to.have.members(attributes)
      })
    })
  }

  it('REQ-024 PRD-025 PRD-026 keeps the default tab stop and allows managed focus', () => {
    cy.mount(
      <>
        <button type="button">Before</button>
        <Button as="span">Default</Button>
        <Button
          as="span"
          tabIndex={-1}
        >
          Managed
        </Button>
        <button type="button">After</button>
      </>,
    )

    cy.contains('button', 'Before').focus()
    cy.realPress('Tab')
    cy.contains('span', 'Default').should('be.focused')
    cy.contains('span', 'Default').should('have.attr', 'tabindex', '0')
    cy.realPress('Tab')
    cy.contains('button', 'After').should('be.focused')
    cy.contains('span', 'Managed').should('have.attr', 'tabindex', '-1')
    cy.contains('span', 'Managed').focus().should('be.focused')
  })

  it('REQ-023 exposes a button name from content, aria-label, or aria-labelledby', () => {
    cy.mount(
      <main>
        <Button as="span">Save</Button>
        <Button
          as="span"
          aria-label="Open profile"
        />
        <span id="help-label">Open help</span>
        <Button
          as="span"
          aria-labelledby="help-label"
        />
      </main>,
    )

    cy.get('main').should(($main) => {
      for (const name of ['Save', 'Open profile', 'Open help']) {
        expect(
          getByRole($main[0], 'button', { name }).getAttribute('role'),
        ).to.equal('button')
      }
    })
    cy.injectAxeAtRoot()
    cy.auditA11y()
  })

  it('REQ-023 keeps the button role over an authored role while idle and loading', () => {
    // The types forbid role, so a consumer can only reach it untyped.
    const authoredRole = { role: 'heading' }
    const view = (isLoading: boolean) => (
      <main>
        <Button
          as="span"
          {...authoredRole}
          isLoading={isLoading}
        >
          Save
        </Button>
      </main>
    )
    const assertButton = () =>
      cy.get('main').should(($main) => {
        expect(
          getByRole($main[0], 'button', { name: 'Save' }).getAttribute('role'),
        ).to.equal('button')
      })

    cy.mount(view(false)).then(({ rerender }) => {
      assertButton()
      cy.then(() => rerender(view(true)))
      assertButton()
    })
  })

  it('REQ-025 PRD-023 non-native roots activate through Enter and Space', () => {
    const onClick = cy.stub().as('onClick')

    cy.mount(
      <Button
        as="div"
        onClick={onClick}
      >
        Press me
      </Button>,
    )

    cy.getRootElement().focus().realPress('Enter').realPress('Space')
    cy.get('@onClick').should('have.callCount', 2)
  })

  it('GREQ-002 GREQ-003 non-native disabled roots expose disabled semantics and do not activate through pointer or keyboard interaction', () => {
    const onClick = cy.stub().as('onClick')

    cy.mount(
      <Button
        as="div"
        disabled
        onClick={onClick}
      >
        Press me
      </Button>,
    )

    cy.getRootElement()
      .should('have.attr', 'aria-disabled', 'true')
      .click({ force: true })
      .focus()
      .realPress('Enter')
      .realPress('Space')

    cy.get('@onClick').should('not.have.been.called')
  })

  it('GREQ-003 non-native disabled roots dispatch no click on Enter or Space', () => {
    const onElementClick = cy.stub().as('onElementClick')

    cy.mount(
      <Button
        as="div"
        disabled
        disabledBehavior="focusable"
      >
        Press me
      </Button>,
    )

    cy.getRootElement()
      .then(($root) => $root[0]?.addEventListener('click', onElementClick))
      .focus()
      .realPress('Enter')
      .realPress('Space')

    cy.get('@onElementClick').should('not.have.been.called')
  })

  it('GREQ-002 GPRD-006 keeps aria-disabled true over a consumer aria-disabled', () => {
    cy.mount(
      <Button
        aria-disabled="false"
        as="div"
        disabled
      >
        Press me
      </Button>,
    )

    cy.getRootElement().should('have.attr', 'aria-disabled', 'true')
  })

  for (const { key, handler, phase } of [
    { key: 'Enter', handler: 'onKeyDown', phase: 'keydown' },
    { key: 'Space', handler: 'onKeyUp', phase: 'keyup' },
  ] as const) {
    it(`REQ-025 GPRD-009 runs the consumer's ${handler} before activating with ${key}`, () => {
      const calls: string[] = []
      const keyHandlers = { [handler]: () => calls.push(phase) }

      cy.mount(
        <Button
          {...keyHandlers}
          as="div"
          onClick={() => calls.push('click')}
        >
          Press me
        </Button>,
      )

      cy.getRootElement().focus().realPress(key)

      cy.wrap(calls).should('deep.equal', [phase, 'click'])
    })

    it(`REQ-025 GPRD-010 does not activate with ${key} when the consumer prevents default`, () => {
      const onElementClick = cy.stub().as('onElementClick')
      const onKeyHandler = cy
        .stub()
        .as(handler)
        .callsFake((event) => event.preventDefault())
      const keyHandlers = { [handler]: onKeyHandler }

      cy.mount(
        <Button
          as="div"
          {...keyHandlers}
        >
          Press me
        </Button>,
      )

      cy.getRootElement()
        .then(($root) => $root[0]?.addEventListener('click', onElementClick))
        .focus()
        .realPress(key)

      cy.get(`@${handler}`).should('have.been.calledOnce')
      cy.get('@onElementClick').should('not.have.been.called')
    })
  }

  it('PRD-013 custom intrinsic roots drop native Button props', () => {
    const nativeProps: object = {
      form: 'settings-form',
      formAction: '/save',
      formEncType: 'multipart/form-data',
      formMethod: 'post',
      formNoValidate: true,
      formTarget: '_blank',
      type: 'submit',
    }

    cy.mount(
      <Button
        as="div"
        {...nativeProps}
      >
        Submit
      </Button>,
    )

    cy.getRootElement().should('not.have.attr', 'type')
    cy.getRootElement().should('not.have.attr', 'form')
    cy.getRootElement().should('not.have.attr', 'formaction')
    cy.getRootElement().should('not.have.attr', 'formenctype')
    cy.getRootElement().should('not.have.attr', 'formmethod')
    cy.getRootElement().should('not.have.attr', 'formnovalidate')
    cy.getRootElement().should('not.have.attr', 'formtarget')
  })
})
