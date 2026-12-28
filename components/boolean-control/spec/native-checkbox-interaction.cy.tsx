import { FOCUSABLE_DISABLED, mountNativeCheckbox } from './booleanControlField'

// A focusable disabled checkbox must also skip consumer handlers (PRD-022),
// which a disabled one never receives.
const BLOCKED_CASES = [
  { control: { disabled: true }, ids: 'GREQ-003', state: 'disabled' },
  {
    control: FOCUSABLE_DISABLED,
    ids: 'GREQ-003 PRD-022',
    state: 'focusable disabled',
  },
]

describe('BooleanControl native mode', () => {
  describe('interaction', () => {
    // Focusing directly lets a disabled checkbox refuse focus, as Tab would.
    const PATHS = [
      {
        activate: () => cy.getByTestId('control').realClick(),
        blockedWhenReadOnly: 'REQ-044',
        path: 'pointer',
        toggles: 'REQ-029',
      },
      {
        activate: () =>
          cy
            .getByTestId('control')
            .then(([control]) => control.focus())
            .realPress('Space'),
        blockedWhenReadOnly: 'REQ-045',
        path: 'keyboard',
        toggles: 'REQ-030',
      },
    ]

    PATHS.forEach(({ activate, blockedWhenReadOnly, path, toggles }) => {
      it(`${toggles} toggles an enabled native checkbox by ${path}`, () => {
        mountNativeCheckbox({ control: { onChange: cy.stub().as('change') } })

        activate()

        cy.getByTestId('control').should('have.prop', 'checked', true)
        cy.get('@change').should('have.been.calledOnce')
      })

      BLOCKED_CASES.forEach(({ control, ids, state }) => {
        it(`${ids} keeps a ${state} native checkbox unchanged by ${path}`, () => {
          mountNativeCheckbox({
            control: {
              ...control,
              onChange: cy.stub().as('change'),
              onClick: cy.stub().as('click'),
            },
          })

          activate()

          cy.getByTestId('control').should('have.prop', 'checked', false)
          cy.get('@change').should('not.have.been.called')
          cy.get('@click').should('not.have.been.called')
        })
      })

      it(`${blockedWhenReadOnly} keeps a readonly native checkbox unchanged by ${path}`, () => {
        mountNativeCheckbox({
          control: { onChange: cy.stub().as('change') },
          field: { isReadOnly: true },
        })

        activate()

        cy.getByTestId('control').should('have.prop', 'checked', false)
        cy.get('@change').should('not.have.been.called')
      })
    })
  })
})
