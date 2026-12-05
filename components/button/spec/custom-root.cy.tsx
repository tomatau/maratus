import type { ComponentPropsWithoutRef } from 'react'
import { Button, useButton } from '../src'

describe('Button custom mode', () => {
  it('GPRD-001 GPRD-002 REQ-023 REQ-024 REQ-027 non-native intrinsic roots expose button semantics when rendered with as', () => {
    cy.mount(<Button as="div">Press me</Button>)

    cy.getRootElement()
      .should('have.attr', 'role', 'button')
      .and('have.attr', 'tabindex', '0')
      .and('not.have.attr', 'disabled')
  })

  it('GPRD-002 REQ-023 REQ-024 REQ-027 custom component roots are supported through as', () => {
    function AnchorRoot(props: ComponentPropsWithoutRef<'a'>) {
      return (
        <a
          href="/settings"
          {...props}
        />
      )
    }

    cy.mount(
      <Button
        as={AnchorRoot}
        mode="custom"
      >
        Settings
      </Button>,
    )

    cy.getRootElement()
      .should('have.prop', 'tagName', 'A')
      .and('have.attr', 'href', '/settings')
      .and('have.attr', 'role', 'button')
      .and('have.attr', 'tabindex', '0')
      .and('not.have.attr', 'disabled')
  })

  it('PRD-009 resolves hook roots and omits root selection options from the prop bag', () => {
    function NativeRoot(props: ComponentPropsWithoutRef<'button'>) {
      return <button {...props} />
    }

    function HookRoots() {
      const { buttonProps: native } = useButton({
        as: NativeRoot,
        mode: 'native',
        type: 'submit',
        disabled: true,
        children: 'Save',
      })
      const { buttonProps: custom } = useButton({
        as: 'div',
        children: 'Settings',
      })

      return (
        <>
          <NativeRoot {...native} />
          <div {...custom} />
          <output>
            {['as', 'mode']
              .filter((key) => key in native || key in custom)
              .join(',')}
          </output>
        </>
      )
    }

    cy.mount(<HookRoots />)
    cy.contains('button', 'Save')
      .should('be.disabled')
      .and('have.attr', 'type', 'submit')
    cy.contains('div', 'Settings').should('have.attr', 'role', 'button')
    cy.get('output').should('have.text', '')
  })

  it('REQ-025 non-native roots activate through keyboard interaction', () => {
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

  it('REQ-026 non-native disabled roots expose disabled semantics and do not activate through pointer or keyboard interaction', () => {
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

  it('REQ-026 non-native disabled roots dispatch no click on Enter or Space', () => {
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

  it('REQ-026 GPRD-006 keeps aria-disabled true over a consumer aria-disabled', () => {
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

  for (const key of ['Enter', 'Space'] as const) {
    it(`REQ-025 GPRD-009 runs the consumer's key handler before activating with ${key}`, () => {
      const calls: string[] = []

      cy.mount(
        <Button
          as="div"
          onClick={() => calls.push('click')}
          onKeyDown={() => calls.push('keydown')}
        >
          Press me
        </Button>,
      )

      cy.getRootElement().focus().realPress(key)

      cy.wrap(calls).should('deep.equal', ['keydown', 'click'])
    })

    it(`REQ-025 GPRD-010 does not activate with ${key} when the consumer prevents default`, () => {
      const onClick = cy.stub().as('onClick')

      cy.mount(
        <Button
          as="div"
          onClick={onClick}
          onKeyDown={(event) => event.preventDefault()}
          onKeyUp={(event) => event.preventDefault()}
        >
          Press me
        </Button>,
      )

      cy.getRootElement().focus().realPress(key)

      cy.get('@onClick').should('not.have.been.called')
    })
  }

  it('REQ-028 non-native roots do not expose native button-only attributes', () => {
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
