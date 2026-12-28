import { Button } from '../src'

const FOCUSABLE_DISABLED = {
  disabled: true,
  disabledBehavior: 'focusable',
} as const

const FOCUSABLE_DISABLED_CASES = [
  { props: FOCUSABLE_DISABLED, state: 'focusable disabled' },
  {
    props: { disabledBehavior: 'focusable', isLoading: true },
    state: 'focusable loading',
  },
] as const

describe('Button native mode', () => {
  describe('activation', () => {
    it('REQ-017 enabled buttons activate through pointer interaction', () => {
      const onClick = cy.stub().as('onClick')

      cy.mount(<Button onClick={onClick}>Press me</Button>)

      cy.get('button').click()
      cy.get('@onClick').should('have.been.calledOnce')
    })

    it('REQ-018 enabled buttons activate through keyboard interaction', () => {
      const onEnter = cy.stub().as('onEnter')
      const onSpace = cy.stub().as('onSpace')

      cy.mount(
        <>
          <Button onClick={onEnter}>Enter</Button>
          <Button onClick={onSpace}>Space</Button>
        </>,
      )

      cy.contains('button', 'Enter').focus().realPress('Enter')
      cy.get('@onEnter').should('have.been.calledOnce')

      cy.contains('button', 'Space').focus().realPress('Space')
      cy.get('@onSpace').should('have.been.calledOnce')
    })

    it('GREQ-003 a focusable disabled button does not activate through pointer interaction', () => {
      const onClick = cy.stub().as('onClick')

      cy.mount(
        <Button
          {...FOCUSABLE_DISABLED}
          onClick={onClick}
        >
          Press me
        </Button>,
      )

      cy.get('button').realClick()
      cy.get('@onClick').should('not.have.been.called')
    })

    it('GREQ-003 a focusable disabled button does not activate through keyboard interaction', () => {
      const onClick = cy.stub().as('onClick')
      const onKeyDown = cy.stub().as('onKeyDown')
      const onKeyUp = cy.stub().as('onKeyUp')

      cy.mount(
        <Button
          {...FOCUSABLE_DISABLED}
          onClick={onClick}
          onKeyDown={onKeyDown}
          onKeyUp={onKeyUp}
        >
          Press me
        </Button>,
      )

      cy.get('button').focus().realPress('Enter').realPress('Space')
      cy.get('@onClick').should('not.have.been.called')
      cy.get('@onKeyDown').should('not.have.been.called')
      cy.get('@onKeyUp').should('not.have.been.called')

      // Other keys still reach the handlers, so the silence above is suppression.
      cy.realPress('Escape')
      cy.get('@onKeyDown').should('have.been.calledOnce')
      cy.get('@onKeyUp').should('have.been.calledOnce')
    })

    for (const { root, button } of [
      {
        root: 'native root',
        button: <Button {...FOCUSABLE_DISABLED}>Press me</Button>,
      },
      {
        root: 'custom root',
        button: (
          <Button
            {...FOCUSABLE_DISABLED}
            as="div"
          >
            Press me
          </Button>
        ),
      },
    ]) {
      it(`REQ-029 lets Tab leave a focusable disabled ${root}`, () => {
        cy.mount(
          <>
            {button}
            <button data-testid="after">After</button>
          </>,
        )

        cy.contains('Press me').focus().realPress('Tab')

        cy.getByTestId('after').should('have.focus')
      })
    }
  })

  describe('form behaviour', () => {
    it('REQ-011 submit buttons allow normal HTML form submission behaviour', () => {
      const onSubmit = cy.stub().as('onSubmit')

      cy.mount(
        <form
          onSubmit={(event) => {
            event.preventDefault()
            onSubmit(event)
          }}
        >
          <Button type="submit">Submit</Button>
        </form>,
      )

      cy.get('button').click()
      cy.get('@onSubmit').should('have.been.calledOnce')
    })

    it('REQ-012 reset buttons allow normal HTML form reset behaviour', () => {
      const onReset = cy.stub().as('onReset')

      cy.mount(
        <form onReset={onReset}>
          <input
            defaultValue="before"
            id="field"
          />
          <Button type="reset">Reset</Button>
        </form>,
      )

      cy.get('#field').clear().type('after')
      cy.get('button').click()

      cy.get('#field').should('have.value', 'before')
      cy.get('@onReset').should('have.been.calledOnce')
    })

    for (const { props, state } of FOCUSABLE_DISABLED_CASES) {
      for (const type of ['submit', 'reset'] as const) {
        it(`PRD-006 a ${state} ${type} button does not ${type} its form when clicked`, () => {
          const onEvent = cy.stub().as('onEvent')

          cy.mount(
            <form
              onReset={onEvent}
              onSubmit={(event) => {
                event.preventDefault()
                onEvent(event)
              }}
            >
              <Button
                {...props}
                type={type}
              >
                Press me
              </Button>
            </form>,
          )

          cy.get('button').realClick()
          cy.get('@onEvent').should('not.have.been.called')
        })
      }

      it(`PRD-006 a ${state} submit button blocks implicit submission`, () => {
        const onSubmit = cy.stub().as('onSubmit')

        cy.mount(
          <form
            onSubmit={(event) => {
              event.preventDefault()
              onSubmit(event)
            }}
          >
            <input id="field" />
            <Button
              {...props}
              type="submit"
            >
              Submit
            </Button>
          </form>,
        )

        cy.get('#field').focus().realPress('Enter')
        cy.get('@onSubmit').should('not.have.been.called')
      })
    }

    it('REQ-017 a type="button" button activates without submitting its form', () => {
      const onClick = cy.stub().as('onClick')
      const onSubmit = cy.stub().as('onSubmit')

      cy.mount(
        <form
          onSubmit={(event) => {
            event.preventDefault()
            onSubmit(event)
          }}
        >
          <Button
            type="button"
            onClick={onClick}
          >
            Press me
          </Button>
        </form>,
      )

      cy.get('button').click()
      cy.get('@onClick').should('have.been.calledOnce')
      cy.get('@onSubmit').should('not.have.been.called')
    })

    for (const { name, fallback, input, type } of [
      {
        name: 'without a type',
        fallback: 'missing-value',
        input: {},
        type: undefined,
      },
      {
        name: 'with an invalid type',
        fallback: 'invalid-value',
        input: { type: 'invalid' },
        type: 'invalid',
      },
    ]) {
      it(`REQ-013 buttons ${name} use the HTML ${fallback} default`, () => {
        const onSubmit = cy.stub().as('onSubmit')
        const fromJavaScript: object = input

        cy.mount(
          <form
            onSubmit={(event) => {
              event.preventDefault()
              onSubmit(event)
            }}
          >
            <Button {...fromJavaScript}>Submit</Button>
          </form>,
        )

        cy.get('button').should(($button) => {
          expect($button.attr('type')).to.equal(type)
        })
        cy.get('button').click()
        cy.get('@onSubmit').should('have.been.calledOnce')
      })
    }

    it('PRD-024 submit buttons support HTML form submission attributes', () => {
      cy.mount(
        <Button
          form="settings-form"
          formAction="/save"
          formEncType="multipart/form-data"
          formMethod="post"
          formNoValidate
          formTarget="_blank"
          type="submit"
        >
          Submit
        </Button>,
      )

      cy.get('button')
        .should('have.attr', 'form', 'settings-form')
        .and('have.attr', 'formaction', '/save')
        .and('have.attr', 'formenctype', 'multipart/form-data')
        .and('have.attr', 'formmethod', 'post')
        .and('have.attr', 'formnovalidate', '')
        .and('have.attr', 'formtarget', '_blank')
    })

    it('REQ-015 buttons support HTML form association attributes', () => {
      const onSubmit = cy.stub().as('onSubmit')

      cy.mount(
        <>
          <form
            id="linked-form"
            onSubmit={(event) => {
              event.preventDefault()

              const submitter = event.nativeEvent.submitter

              if (!(submitter instanceof HTMLButtonElement)) {
                throw new Error('Expected button submitter')
              }

              const submittedValue = String(
                new FormData(event.currentTarget, submitter).get('intent') ??
                  '',
              )

              onSubmit(submittedValue)
            }}
          />
          <Button
            form="linked-form"
            name="intent"
            type="submit"
            value="save"
          >
            Save
          </Button>
        </>,
      )

      cy.get('button')
        .should('have.attr', 'form', 'linked-form')
        .and('have.attr', 'name', 'intent')
        .and('have.attr', 'value', 'save')

      cy.get('button').click()
      cy.get('@onSubmit').should('have.been.calledOnceWith', 'save')
    })
  })
})
