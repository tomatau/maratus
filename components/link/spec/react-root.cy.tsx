import type { NativeLinkRootProps } from '../src'
import type { ComponentPropsWithRef } from 'react'
import { Link } from '../src'

function RouterAnchor({ to, ...props }: NativeLinkRootProps & { to: string }) {
  return (
    <a
      {...props}
      href={props['data-loading'] === undefined ? to : undefined}
    />
  )
}

function RouterCustom({
  href,
  ...props
}: ComponentPropsWithRef<'span'> & { href: string }) {
  return (
    <span
      {...props}
      data-destination={href}
    />
  )
}

function ImageMapArea({
  region,
  ...props
}: ComponentPropsWithRef<'area'> & { region: string }) {
  return (
    <area
      href={`#${region}`}
      alt={`Open ${region}`}
      {...props}
      data-region={region}
    />
  )
}

describe('Link React roots', () => {
  it('PRD-002 PRD-009 forwards router props and native link semantics', () => {
    cy.mount(
      <Link
        as={RouterAnchor}
        mode="native"
        to="/settings"
        href="/settings"
      >
        Settings
      </Link>,
    )

    cy.getRootElement().should(($root) => {
      expect($root).to.match('a[href="/settings"]')
      expect($root).not.to.have.attr('role')
      expect($root).not.to.have.attr('mode')
    })
  })

  it('PRD-035 forwards hyperlink and naming props to a native React root without href', () => {
    const click = cy.stub().as('adapterClick')
    const cancelled: boolean[] = []
    const view = (isLoading: boolean) => (
      <div onClick={(event) => cancelled.push(event.defaultPrevented)}>
        <Link
          aria-disabled={false}
          aria-label="Open settings"
          as={RouterAnchor}
          isLoading={isLoading}
          mode="native"
          onClick={click}
          rel="noopener"
          target="_blank"
          to="/settings"
        >
          Settings
        </Link>
      </div>
    )

    const assertAdapterProps = ($anchor: JQuery<HTMLAnchorElement>) => {
      expect($anchor.attr('target')).to.equal('_blank')
      expect($anchor.attr('rel')).to.equal('noopener')
      expect($anchor.attr('aria-label')).to.equal('Open settings')
    }

    cy.mount(view(false)).then(({ rerender }) => {
      cy.get<HTMLAnchorElement>('a').should(assertAdapterProps)
      cy.get('a').should('have.attr', 'href', '/settings')
      cy.get('a').should('have.attr', 'aria-disabled', 'false')
      cy.then(() => rerender(view(true)))
      cy.get<HTMLAnchorElement>('a').should(assertAdapterProps)
      cy.get('a').should(($anchor) => {
        expect($anchor).not.to.have.attr('href')
        expect($anchor).to.have.attr('data-loading', '')
        expect($anchor).to.have.attr('aria-busy', 'true')
        expect($anchor).to.have.attr('aria-disabled', 'true')
      })
      cy.get('a').realClick()
      cy.wrap(cancelled).should('deep.equal', [true])
      cy.get('@adapterClick').should('not.have.been.called')
    })
  })

  it('PRD-002 PRD-009 forwards adapter props even when a custom intrinsic root would drop them', () => {
    cy.mount(
      <Link
        as={RouterCustom}
        mode="custom"
        href="/settings"
      >
        Settings
      </Link>,
    )

    cy.getRootElement()
      .should('have.attr', 'data-destination', '/settings')
      .and('have.attr', 'role', 'link')
      .and('have.attr', 'tabindex', '0')
  })

  it('PRD-002 PRD-009 PRD-036 lets an area adapter supply its own destination', () => {
    cy.mount(
      <map name="settings">
        <Link
          aria-label="Open settings"
          as={ImageMapArea}
          mode="area"
          region="settings"
          alt="Settings"
          target="_blank"
        />
        <Link
          as={ImageMapArea}
          mode="area"
          region="profile"
        />
      </map>,
    )

    cy.get('map > area')
      .first()
      .should(($area) => {
        expect($area).to.have.attr('data-region', 'settings')
        expect($area).to.have.attr('href', '#settings')
        expect($area).to.have.attr('alt', 'Settings')
        expect($area).to.have.attr('target', '_blank')
        expect($area).to.have.attr('aria-label', 'Open settings')
      })
    cy.get('map > area')
      .last()
      .should(($area) => {
        expect($area).to.have.attr('href', '#profile')
        expect($area).to.have.attr('alt', 'Open profile')
      })
  })

  it('PRD-009 cancels adapter clicks while loading', () => {
    const onClick = cy.stub().as('consumerClick')
    const cancelled: boolean[] = []

    cy.mount(
      <div onClick={(event) => cancelled.push(event.defaultPrevented)}>
        <Link
          as={RouterAnchor}
          mode="native"
          to="#settings"
          href="#settings"
          isLoading
          onClick={onClick}
        >
          Settings
        </Link>
      </div>,
    )

    cy.get('a').realClick()
    cy.wrap(cancelled).should('deep.equal', [true])
    cy.get('@consumerClick').should('not.have.been.called')
  })

  it('PRD-009 PRD-017 PRD-018 suppresses click and pointer-down through a custom React adapter', () => {
    const click = cy.stub().as('click')
    const pointerDown = cy.stub().as('pointerDown')
    const cancelled: boolean[] = []

    cy.mount(
      <div onClick={(event) => cancelled.push(event.defaultPrevented)}>
        <Link
          as={RouterCustom}
          mode="custom"
          href="/settings"
          isLoading
          onClick={click}
          onPointerDown={pointerDown}
        >
          Settings
        </Link>
      </div>,
    )

    cy.get('span').realClick()

    cy.wrap(cancelled).should('deep.equal', [true])
    cy.get('@click').should('not.have.been.called')
    cy.get('@pointerDown').should('not.have.been.called')
  })

  for (const mode of ['native', 'custom'] as const) {
    it(`PRD-018 skips a loading ${mode} React root's own pointer-down handlers`, () => {
      const handlers = {
        onMouseDown: cy.stub().as('mouseDown'),
        onPointerDown: cy.stub().as('pointerDown'),
        onTouchStart: cy.stub().as('touchStart'),
      }
      const PrefetchRoot = (props: ComponentPropsWithRef<'a'>) => (
        <a
          {...handlers}
          {...props}
        />
      )

      cy.mount(
        <Link
          as={PrefetchRoot}
          mode={mode}
          href="/settings"
          isLoading
        >
          Settings
        </Link>,
      )

      cy.get('a').realClick()
      cy.get('a').realTouch()
      cy.get('@mouseDown').should('not.have.been.called')
      cy.get('@pointerDown').should('not.have.been.called')
      cy.get('@touchStart').should('not.have.been.called')
    })
  }
})
