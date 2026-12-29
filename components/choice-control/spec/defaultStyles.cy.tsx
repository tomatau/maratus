import type { ChoiceControlMode } from '../src'
import type { FieldRootProps } from '@maratus-component/field'
import { FieldRoot } from '@maratus-component/field'
import { ChoiceControl } from '../src'

type StyledFieldState = Pick<
  FieldRootProps,
  'activeErrors' | 'isLoading' | 'isReadOnly'
>

const HOOK_COLOUR = 'rgb(1, 2, 3)'
const READONLY_INVALID = {
  activeErrors: new Set(['customServerError']),
  isReadOnly: true,
}
const ROOT_CLASS = 'consumer-root'
const ITEM_CLASS = 'consumer-item'

// Each mode's focusable part: the select itself, or its single item.
const MODE_CASES = [
  {
    focusVariable: '--ara-choice-control-focus',
    mode: 'select',
    target: 'control',
  },
  {
    focusVariable: '--ara-choice-control-item-focus',
    mode: 'radios',
    target: 'item',
  },
  {
    focusVariable: '--ara-choice-control-item-focus',
    mode: 'radio-items',
    target: 'item',
  },
  {
    focusVariable: '--ara-choice-control-item-focus',
    mode: 'listbox',
    target: 'item',
  },
] as const satisfies {
  focusVariable: `--${string}`
  mode: ChoiceControlMode
  target: string
}[]

const ITEM_MODES = MODE_CASES.filter(({ mode }) => mode !== 'select')

describe('ChoiceControl default styles', () => {
  for (const { mode } of MODE_CASES) {
    it(`GPRD-005 applies the default, field, and consumer classes to the ${mode} root`, () => {
      mountMode(mode)

      cy.getByTestId('control')
        .should('have.attr', 'class')
        .and('contain', 'choiceControl')
        .and('contain', 'fieldControl')
        .and('contain', ROOT_CLASS)
    })
  }

  for (const { mode } of ITEM_MODES) {
    it(`GPRD-005 applies the default and consumer classes to a ${mode} item`, () => {
      mountMode(mode)

      cy.getByTestId('item')
        .should('have.attr', 'class')
        .and('contain', 'choiceControlItem')
        .and('contain', ITEM_CLASS)
    })

    it(`PRD-036 gives a ${mode} item the browser's appearance by default`, () => {
      mountMode(mode)

      cy.getByTestId('item').should('have.css', 'appearance', 'auto')
    })

    it(`PRD-036 takes a ${mode} item's appearance from its token`, () => {
      mountMode(mode)

      cy.getByTestId('item').assertStyleHook({
        property: 'appearance',
        value: 'none',
        variable: '--ara-choice-control-item-appearance',
      })
    })
  }

  for (const { focusVariable, mode, target } of MODE_CASES) {
    it(`REQ-072 applies the focus styles to the ${mode} ${target} on keyboard focus`, () => {
      mountMode(mode)

      cy.getByTestId('before').focus().realPress('Tab')

      cy.getByTestId(target).should('have.focus').assertStyleHook({
        property: 'outline-color',
        value: HOOK_COLOUR,
        variable: focusVariable,
      })
    })
  }

  for (const { focusVariable, mode, target } of ITEM_MODES) {
    it(`REQ-073 leaves the focus styles off the ${mode} ${target} on pointer focus`, () => {
      mountMode(mode)

      cy.getByTestId(target).realClick()

      cy.getByTestId(target)
        .should('have.focus')
        .and(($element) => {
          const element = $element.get(0)
          element.style.setProperty(focusVariable, HOOK_COLOUR)

          expect(getComputedStyle(element).outlineColor).not.to.equal(
            HOOK_COLOUR,
          )
        })
    })
  }

  it('PRD-037 takes a native radio accent colour from the checked item background token', () => {
    mountMode('radios')

    cy.getByTestId('item').assertStyleHook({
      property: 'accent-color',
      value: HOOK_COLOUR,
      variable: '--ara-choice-control-item-bg--checked',
    })
  })

  it('GPRD-012 puts loading over readonly and invalid, and keeps their hooks', () => {
    mountMode('radios', { ...READONLY_INVALID, isLoading: true })

    cy.getByTestId('control').should('have.attr', 'data-loading', '')
    cy.getByTestId('control').should('have.attr', 'aria-readonly', 'true')
    cy.getByTestId('control').should('have.attr', 'aria-invalid', 'true')
    cy.getByTestId('control').assertStyleHook({
      property: 'color',
      value: HOOK_COLOUR,
      variable: '--ara-choice-control-fg--loading',
    })
  })

  it('GPRD-012 puts disabled over readonly and invalid', () => {
    cy.mount(
      <FieldRoot
        label="Styled field"
        name="styled-field"
        {...READONLY_INVALID}
      >
        <ChoiceControl mode="select">
          {({ choiceControlProps }) => (
            <select
              data-testid="control"
              {...choiceControlProps}
              disabled
            >
              <option value="only">Only</option>
            </select>
          )}
        </ChoiceControl>
      </FieldRoot>,
    )

    cy.getByTestId('control').assertStyleHook({
      property: 'color',
      value: HOOK_COLOUR,
      variable: '--ara-choice-control-fg--disabled',
    })
  })

  it('GPRD-012 puts readonly over invalid', () => {
    mountMode('radios', READONLY_INVALID)

    cy.getByTestId('control').assertStyleHook({
      property: 'color',
      value: HOOK_COLOUR,
      variable: '--ara-choice-control-fg--readonly',
    })
  })
})

function mountMode(mode: ChoiceControlMode, fieldState: StyledFieldState = {}) {
  cy.mount(
    <FieldRoot
      label="Styled field"
      name="styled-field"
      {...fieldState}
    >
      <button data-testid="before">Before</button>
      {renderMode(mode)}
    </FieldRoot>,
  )
}

function renderMode(mode: ChoiceControlMode) {
  switch (mode) {
    case 'select':
      return (
        <ChoiceControl
          className={ROOT_CLASS}
          mode="select"
        >
          {({ choiceControlProps }) => (
            <select
              data-testid="control"
              {...choiceControlProps}
            >
              <option value="only">Only</option>
            </select>
          )}
        </ChoiceControl>
      )
    case 'radios':
      return (
        <ChoiceControl
          className={ROOT_CLASS}
          mode="radios"
        >
          {({ choiceControlProps, getChoiceInputProps }) => (
            <div
              data-testid="control"
              {...choiceControlProps}
            >
              <input
                data-testid="item"
                {...getChoiceInputProps({
                  className: ITEM_CLASS,
                  value: 'only',
                })}
              />
            </div>
          )}
        </ChoiceControl>
      )
    case 'radio-items':
    case 'listbox':
      return (
        <ChoiceControl
          className={ROOT_CLASS}
          mode={mode}
        >
          {({ choiceControlProps, getChoiceItemProps }) => (
            <div
              data-testid="control"
              {...choiceControlProps}
            >
              <div
                data-testid="item"
                {...getChoiceItemProps({
                  className: ITEM_CLASS,
                  isSelected: false,
                })}
              >
                Only
              </div>
            </div>
          )}
        </ChoiceControl>
      )
  }
}
