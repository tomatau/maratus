import type {
  CheckboxItemOptions,
  ChoicesControlDisabledBehavior,
} from '../src'
import type { FieldRootProps } from '@maratus-component/field'
import { FieldRoot } from '@maratus-component/field'
import { ChoicesControl } from '../src'

type ItemFieldState = Pick<FieldRootProps, 'isLoading' | 'isReadOnly'>

const DISABLED_CASES = [
  {
    field: { isLoading: true },
    item: {},
    requirement: 'REQ-055 GPRD-008',
    state: 'loading',
  },
  {
    field: {},
    item: { disabled: true },
    requirement: 'GREQ-003',
    state: 'disabled',
  },
] as const

const BLOCKED_CASES = [
  ...DISABLED_CASES,
  {
    field: { isReadOnly: true },
    item: {},
    requirement: 'REQ-047',
    state: 'readonly',
  },
]

describe('ChoicesControl checkbox-items activation', () => {
  describe('focus', () => {
    it('REQ-052 puts an enabled item in the tab order', () => {
      mountItem()

      cy.getByTestId('item').should('have.attr', 'tabindex', '0')
    })

    DISABLED_CASES.forEach(({ field, item, state }) => {
      it(`PRD-021 takes a ${state} item out of the tab order`, () => {
        mountItem({ field, item })

        cy.getByTestId('item').should('have.attr', 'tabindex', '-1')
      })

      it(`PRD-016 PRD-021 GPRD-011 keeps a focusable ${state} item in the tab order`, () => {
        mountItem({ disabledBehavior: 'focusable', field, item })

        cy.getByTestId('item').should('have.attr', 'tabindex', '0')
      })
    })

    it("PRD-022 keeps the consumer's tabIndex", () => {
      mountItem({ item: { disabled: true, tabIndex: 0 } })

      cy.getByTestId('item').should('have.attr', 'tabindex', '0')
    })
  })

  describe('activation', () => {
    // Focusing directly reaches an item that is out of the tab order.
    const PATHS = [
      {
        activate: () => cy.getByTestId('item').realClick(),
        activates: 'REQ-053',
        path: 'pointer',
      },
      {
        activate: () => cy.getByTestId('item').focus().realPress('Space'),
        activates: 'REQ-054 PRD-023',
        path: 'keyboard',
      },
    ]

    PATHS.forEach(({ activate, activates, path }) => {
      it(`${activates} activates an enabled item by ${path}`, () => {
        mountItem({ item: { onClick: cy.stub().as('activate') } })

        activate()

        cy.get('@activate').should('have.been.calledOnce')
      })
    })

    DISABLED_CASES.forEach(({ field, item, requirement, state }) => {
      it(`${requirement} blocks a ${state} item by keyboard`, () => {
        mountItem({
          field,
          item: { ...item, onClick: cy.stub().as('activate') },
        })

        cy.getByTestId('item').focus().realPress('Space')

        cy.get('@activate').should('not.have.been.called')
      })
    })

    const SCROLL_CASES = [
      { field: {}, item: {}, state: 'enabled' },
      ...BLOCKED_CASES,
    ]

    SCROLL_CASES.forEach(({ field, item, state }) => {
      it(`PRD-025 keeps Space from scrolling the page while the item is ${state}`, () => {
        mountItem({ field, item })
        cy.document().then((document) => {
          document.body.style.height = '200vh'
        })

        cy.getByTestId('item').focus().realPress('Space')

        cy.window().its('scrollY').should('equal', 0)
      })
    })

    BLOCKED_CASES.forEach(({ field, item, requirement, state }) => {
      it(`${requirement} dispatches no click from Space on a ${state} item`, () => {
        mountItem({ field, item })
        cy.getByTestId('item').then(([element]) => {
          element.addEventListener('click', cy.stub().as('click'))
        })

        cy.getByTestId('item').focus().realPress('Space')

        cy.get('@click').should('not.have.been.called')
      })
    })

    it('PRD-023 leaves Enter to the consumer', () => {
      mountItem({ item: { onClick: cy.stub().as('activate') } })

      cy.getByTestId('item').focus().realPress('Enter')

      cy.get('@activate').should('not.have.been.called')
    })

    it("PRD-024 GPRD-009 runs the consumer's key handler before activating", () => {
      const activate = cy.stub()
      const keyUp = cy.stub()

      mountItem({ item: { onClick: activate, onKeyUp: keyUp } })

      cy.getByTestId('item').focus().realPress('Space')

      cy.then(() => {
        expect(keyUp).to.have.been.calledBefore(activate)
      })
    })

    it('PRD-024 GPRD-010 skips activation when the consumer prevents default', () => {
      mountItem({
        item: {
          onClick: cy.stub().as('activate'),
          onKeyUp: (event) => event.preventDefault(),
        },
      })

      cy.getByTestId('item').focus().realPress('Space')

      cy.get('@activate').should('not.have.been.called')
    })
  })
})

function mountItem(
  options: {
    disabledBehavior?: ChoicesControlDisabledBehavior
    field?: ItemFieldState
    item?: Partial<CheckboxItemOptions>
  } = {},
) {
  cy.mount(
    <FieldRoot
      label="Checkbox items field"
      name="checkbox-items-field"
      {...options.field}
    >
      <ChoicesControl
        disabledBehavior={options.disabledBehavior}
        mode="checkbox-items"
      >
        {({ choicesControlProps, getChoicesItemProps }) => (
          <div {...choicesControlProps}>
            <div
              data-testid="item"
              {...getChoicesItemProps({ isSelected: false, ...options.item })}
            >
              Item
            </div>
          </div>
        )}
      </ChoicesControl>
    </FieldRoot>,
  )
}
