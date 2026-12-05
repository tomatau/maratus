import type { KeyboardEvent } from 'react'
import { getByRole } from '@testing-library/react'
import { Link } from '../src'

describe('Link area mode', () => {
  it('REQ-001 REQ-006 PRD-002 PRD-010 PRD-011 PRD-033 preserves native image-map props', () => {
    cy.mount(
      <map name="settings">
        <Link
          as="area"
          alt="Settings"
          coords="0,0,10,10"
          download="settings.json"
          href="/settings"
          hrefLang="en-GB"
          ping="/log"
          referrerPolicy="no-referrer"
          rel="noopener"
          shape="rect"
          target="_blank"
          type="application/json"
        />
      </map>,
    )

    cy.get('map > area').should(($area) => {
      expect($area).to.have.attr('alt', 'Settings')
      expect($area).to.have.attr('coords', '0,0,10,10')
      expect($area).to.have.attr('download', 'settings.json')
      expect($area).to.have.attr('href', '/settings')
      expect($area).to.have.attr('hreflang', 'en-GB')
      expect($area).to.have.attr('ping', '/log')
      expect($area).to.have.attr('referrerpolicy', 'no-referrer')
      expect($area).to.have.attr('rel', 'noopener')
      expect($area).to.have.attr('shape', 'rect')
      expect($area).to.have.attr('target', '_blank')
      expect($area).to.have.attr('type', 'application/json')
      expect($area).not.to.have.attr('role')
      expect($area).not.to.have.attr('class')
    })
  })

  it('REQ-002 exposes an implicit link role and derives the area name from alt', () => {
    cy.mount(
      <map name="settings">
        <Link
          as="area"
          alt="Settings"
          href="/settings"
          shape="default"
        />
      </map>,
    )

    cy.get('map').should(($map) => {
      expect(getByRole($map[0], 'link', { name: 'Settings' })).to.equal(
        $map[0].querySelector('area'),
      )
    })
  })

  it('PRD-032 PRD-033 preserves consumer styling and managed focus on enabled native links', () => {
    cy.mount(
      <>
        <Link
          href="/profile"
          tabIndex={-1}
        >
          Profile
        </Link>
        <map name="settings">
          <Link
            as="area"
            alt="Settings"
            className="settings-region"
            href="/settings"
            shape="default"
            tabIndex={-1}
          />
        </map>
      </>,
    )

    cy.get('a').should('have.attr', 'tabindex', '-1')
    cy.get('area').should('have.attr', 'tabindex', '-1')
    cy.get('area').should('have.attr', 'class', 'settings-region')
  })

  it('PRD-011 preserves an empty alt when href is present', () => {
    cy.mount(
      <map name="settings">
        <Link
          as="area"
          alt="Settings"
          href="/settings"
        />
        <Link
          as="area"
          alt=""
          href="/settings"
        />
      </map>,
    )

    cy.get('area').eq(1).should('have.attr', 'alt', '')
  })

  it('REQ-015 omits alt with absent or empty href', () => {
    cy.mount(
      <map name="settings">
        <Link
          as="area"
          alt="Settings"
        />
        <Link
          as="area"
          alt="Profile"
          href=""
        />
      </map>,
    )

    cy.get('area').should(($areas) => {
      expect(
        $areas.toArray().map((area) => area.getAttribute('alt')),
      ).to.deep.equal([null, null])
    })
  })

  it('PRD-012 PRD-032 PRD-033 REQ-016 leaves Space and sequential focus to the browser on an area', () => {
    const keys: [string, string, boolean][] = []
    const record = (event: KeyboardEvent) => {
      if (event.key === ' ')
        keys.push([event.type, event.key, event.defaultPrevented])
    }
    const click = cy.stub().as('click')

    cy.mount(
      <>
        <button type="button">Before</button>
        <img
          alt="Site map"
          src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"
          useMap="#settings"
          width={20}
          height={20}
        />
        <map name="settings">
          <Link
            as="area"
            href="#settings"
            alt="Settings"
            shape="rect"
            coords="0,0,20,20"
            onClick={click}
            onKeyDown={record}
            onKeyUp={record}
          />
        </map>
        <button type="button">After</button>
      </>,
    )

    cy.contains('button', 'Before').focus()
    cy.realPress('Tab')
    cy.get('area').should('be.focused')
    cy.get('area').should('not.have.attr', 'tabindex')
    cy.get('area').should('not.have.attr', 'data-focus-visible')
    cy.realPress('Space')
    cy.wrap(keys).should('deep.equal', [
      ['keydown', ' ', false],
      ['keyup', ' ', false],
    ])
    cy.get('@click').should('not.have.been.called')
    cy.realPress('Tab')
    cy.contains('button', 'After').should('be.focused')
    cy.realPress(['Shift', 'Tab'])
    cy.get('area').should('be.focused')
    cy.realPress(['Shift', 'Tab'])
    cy.contains('button', 'Before').should('be.focused')
  })
})
