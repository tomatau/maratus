import type { HTMLAttributes, MouseEvent } from 'react'
import { Link } from '../src'

const mapImage =
  'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'

describe('Link native activation', () => {
  beforeEach(() => {
    cy.window().then((window) =>
      window.history.replaceState(null, '', '#before'),
    )
  })

  for (const root of ['a', 'area'] as const) {
    const pointerTarget = root === 'a' ? 'a' : 'img'
    const link = (
      handlers: Pick<
        HTMLAttributes<HTMLElement>,
        'onClick' | 'onAuxClick'
      > = {},
    ) =>
      root === 'a' ? (
        <Link
          href="#settings"
          {...handlers}
        >
          Settings
        </Link>
      ) : (
        <>
          <img
            alt="Site map"
            src={mapImage}
            useMap="#settings"
            width={20}
            height={20}
          />
          <map name="settings">
            <Link
              as="area"
              href="#settings"
              alt="Settings"
              shape="default"
              {...handlers}
            />
          </map>
        </>
      )

    it(`REQ-003 follows the ${root} destination on primary click`, () => {
      cy.mount(link())

      cy.get(pointerTarget).realClick()

      cy.location('hash').should('eq', '#settings')
    })

    it(`REQ-019 PRD-031 uses one browser Enter click on ${root}`, () => {
      const clicks: boolean[] = []
      cy.mount(
        <>
          <button type="button">Before</button>
          {link({
            onClick: (event) => clicks.push(event.nativeEvent.isTrusted),
          })}
        </>,
      )

      cy.contains('button', 'Before').focus()
      cy.realPress('Tab')
      cy.get(root).should('be.focused').and('not.have.attr', 'tabindex')
      cy.realPress('Enter')

      cy.location('hash').should('eq', '#settings')
      cy.wrap(clicks).should('deep.equal', [true])
    })

    for (const [interaction, options, handler] of [
      ['modified primary click', { metaKey: true }, 'onClick'],
      ['middle-click', { button: 'middle' }, 'onAuxClick'],
    ] as const) {
      it(`PRD-031 leaves ${interaction} to the browser on ${root}`, () => {
        const defaults: boolean[] = []
        const recordDefault = (event: MouseEvent) => {
          defaults.push(event.defaultPrevented)
          // Stop the test from opening a new tab after reading Link's outcome.
          event.preventDefault()
        }

        const view = (cancel: boolean) => (
          <div
            onClick={recordDefault}
            onAuxClick={recordDefault}
          >
            {link(
              cancel
                ? { [handler]: (event: MouseEvent) => event.preventDefault() }
                : {},
            )}
          </div>
        )
        cy.mount(view(false))
        cy.get(pointerTarget).realClick(options)
        cy.mount(view(true))
        cy.get(pointerTarget).realClick(options)
        cy.wrap(defaults).should('deep.equal', [false, true])
      })
    }
  }
})
