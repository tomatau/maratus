import {
  CUSTOM_CHECKBOX,
  FIELD_NAME,
  mountCustomRoot,
  mountNativeCheckbox,
} from './booleanControlField'

const LOADING = { isLoading: true, isRequired: true }

describe('BooleanControl loading', () => {
  for (const { mode, mount } of [
    {
      mode: 'native checkbox',
      mount: () =>
        mountNativeCheckbox({
          control: { onClick: cy.stub().as('activate') },
          field: LOADING,
        }),
    },
    {
      mode: 'custom root',
      mount: () =>
        mountCustomRoot({
          control: { ...CUSTOM_CHECKBOX, onClick: cy.stub().as('activate') },
          field: LOADING,
        }),
    },
  ]) {
    it(`GPRD-008 PRD-016 exposes loading and leaves a ${mode} enabled`, () => {
      mount()

      cy.getByTestId('control')
        .should('have.attr', 'aria-busy', 'true')
        .and('have.attr', 'data-loading', '')
      cy.getByTestId('control').should('not.have.attr', 'aria-disabled')
      cy.getByTestId('control').should('not.have.attr', 'disabled')

      cy.getByTestId('control').realClick().should('have.focus')
      cy.realPress('Space')
      cy.get('@activate').should('have.been.calledTwice')
    })
  }

  it('GPRD-008 keeps a loading native checkbox in its form', () => {
    mountNativeCheckbox({ field: LOADING })

    cy.getByTestId('control')
      .should('have.prop', 'name', FIELD_NAME)
      .and('have.prop', 'required', true)
  })
})
