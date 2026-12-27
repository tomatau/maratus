import type { KeyboardEvent } from 'react'
import { cloneElement } from 'react'
import { Link } from '../src'

describe('Link Space key', () => {
  const cases = [
    { label: 'enabled anchor', root: <Link href="#settings">Settings</Link> },
    {
      label: 'loading anchor',
      root: (
        <Link
          href="#settings"
          isLoading
        >
          Settings
        </Link>
      ),
    },
    { label: 'enabled custom root', root: <Link as="span">Settings</Link> },
    {
      label: 'loading custom root',
      root: (
        <Link
          as="span"
          isLoading
        >
          Settings
        </Link>
      ),
    },
    { label: 'placeholder anchor', root: <Link tabIndex={0}>Settings</Link> },
    {
      label: 'loading placeholder anchor',
      root: (
        <Link
          isLoading
          tabIndex={0}
        >
          Settings
        </Link>
      ),
    },
  ]

  for (const { label, root } of cases) {
    it(`PRD-012 forwards both Space events without cancelling them or clicking (${label})`, () => {
      const consumerKeys: [string, string][] = []
      const defaults: boolean[] = []
      const click = cy.stub().as('click')
      const recordKey = (event: KeyboardEvent) =>
        consumerKeys.push([event.type, event.key])
      const recordDefault = (event: KeyboardEvent) =>
        defaults.push(event.defaultPrevented)

      // Apply the same consumer handlers to each root.
      cy.mount(
        <div
          onKeyDown={recordDefault}
          onKeyUp={recordDefault}
          onClick={click}
        >
          {cloneElement(root, { onKeyDown: recordKey, onKeyUp: recordKey })}
        </div>,
      )

      cy.get('div > a, div > span').focus().realPress('Space')

      cy.wrap(consumerKeys).should('deep.equal', [
        ['keydown', ' '],
        ['keyup', ' '],
      ])
      cy.wrap(defaults).should('deep.equal', [false, false])
      cy.get('@click').should('not.have.been.called')
    })
  }
})
