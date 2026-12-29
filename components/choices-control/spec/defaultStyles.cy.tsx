import type { ChoicesControlMode } from '../src'
import type { FieldRootProps } from '@maratus-component/field'
import { FieldRoot } from '@maratus-component/field'
import { ChoicesControl } from '../src'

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

// Each mode's focusable part is its single item.
const MODE_CASES = [
  {
    focusVariable: '--ara-choices-control-item-focus',
    mode: 'checkboxes',
    target: 'item',
  },
  {
    focusVariable: '--ara-choices-control-item-focus',
    mode: 'checkbox-items',
    target: 'item',
  },
  {
    focusVariable: '--ara-choices-control-item-focus',
    mode: 'listbox',
    target: 'item',
  },
] as const satisfies {
  focusVariable: `--${string}`
  mode: ChoicesControlMode
  target: string
}[]

const ITEM_MODES = MODE_CASES

describe('ChoicesControl default styles', () => {
  for (const { mode } of MODE_CASES) {
    it(`GPRD-005 applies the default, field, and consumer classes to the ${mode} root`, () => {
      mountMode(mode)

      cy.getByTestId('control')
        .should('have.attr', 'class')
        .and('contain', 'choicesControl')
        .and('contain', 'fieldControl')
        .and('contain', ROOT_CLASS)
    })
  }

  for (const { mode } of ITEM_MODES) {
    it(`GPRD-005 applies the default and consumer classes to a ${mode} item`, () => {
      mountMode(mode)

      cy.getByTestId('item')
        .should('have.attr', 'class')
        .and('contain', 'choicesControlItem')
        .and('contain', ITEM_CLASS)
    })

    it(`PRD-033 gives a ${mode} item the browser's appearance by default`, () => {
      mountMode(mode)

      cy.getByTestId('item').should('have.css', 'appearance', 'auto')
    })

    it(`PRD-033 takes a ${mode} item's appearance from its token`, () => {
      mountMode(mode)

      cy.getByTestId('item').assertStyleHook({
        property: 'appearance',
        value: 'none',
        variable: '--ara-choices-control-item-appearance',
      })
    })
  }

  for (const { focusVariable, mode, target } of MODE_CASES) {
    it(`REQ-062 applies the focus styles to the ${mode} ${target} on keyboard focus`, () => {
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
    it(`REQ-063 leaves the focus styles off the ${mode} ${target} on pointer focus`, () => {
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

  it('PRD-034 takes a native checkbox accent colour from the checked item background token', () => {
    mountMode('checkboxes')

    cy.getByTestId('item').assertStyleHook({
      property: 'accent-color',
      value: HOOK_COLOUR,
      variable: '--ara-choices-control-item-bg--checked',
    })
  })

  it('GPRD-012 puts loading over readonly and invalid, and keeps their hooks', () => {
    mountMode('listbox', { ...READONLY_INVALID, isLoading: true })

    cy.getByTestId('control').should('have.attr', 'data-loading', '')
    cy.getByTestId('control').should('have.attr', 'aria-readonly', 'true')
    cy.getByTestId('control').should('have.attr', 'aria-invalid', 'true')
    cy.getByTestId('control').assertStyleHook({
      property: 'color',
      value: HOOK_COLOUR,
      variable: '--ara-choices-control-fg--loading',
    })
  })

  it('GPRD-012 puts disabled over readonly and invalid', () => {
    cy.mount(
      <FieldRoot
        label="Styled field"
        name="styled-field"
        {...READONLY_INVALID}
      >
        <ChoicesControl
          aria-disabled
          mode="listbox"
        >
          {({ choicesControlProps }) => (
            <div
              data-testid="control"
              {...choicesControlProps}
            />
          )}
        </ChoicesControl>
      </FieldRoot>,
    )

    cy.getByTestId('control').assertStyleHook({
      property: 'color',
      value: HOOK_COLOUR,
      variable: '--ara-choices-control-fg--disabled',
    })
  })

  it('GPRD-012 puts readonly over invalid', () => {
    mountMode('listbox', READONLY_INVALID)

    cy.getByTestId('control').assertStyleHook({
      property: 'color',
      value: HOOK_COLOUR,
      variable: '--ara-choices-control-fg--readonly',
    })
  })
})

function mountMode(
  mode: ChoicesControlMode,
  fieldState: StyledFieldState = {},
) {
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

function renderMode(mode: ChoicesControlMode) {
  if (mode === 'checkboxes') {
    return (
      <ChoicesControl className={ROOT_CLASS}>
        {({ choicesControlProps, getChoicesInputProps }) => (
          <div
            data-testid="control"
            {...choicesControlProps}
          >
            <input
              data-testid="item"
              {...getChoicesInputProps({
                className: ITEM_CLASS,
                value: 'only',
              })}
            />
          </div>
        )}
      </ChoicesControl>
    )
  }

  return (
    <ChoicesControl
      className={ROOT_CLASS}
      mode={mode}
    >
      {({ choicesControlProps, getChoicesItemProps }) => (
        <div
          data-testid="control"
          {...choicesControlProps}
        >
          <div
            data-testid="item"
            {...getChoicesItemProps({
              className: ITEM_CLASS,
              isSelected: false,
            })}
          >
            Only
          </div>
        </div>
      )}
    </ChoicesControl>
  )
}
