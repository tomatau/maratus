import type { NativeLinkRootProps } from '../src'
import type { ComponentPropsWithRef } from 'react'
import { Link } from '../src'

function RouterAnchor({ to, ...props }: NativeLinkRootProps & { to: string }) {
  return (
    <a
      {...props}
      href={to}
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

  it('PRD-035 GPRD-008 leaves a native React root without href usable while idle and loading', () => {
    const click = cy.stub().as('adapterClick')
    const view = (isLoading: boolean) => (
      <Link
        aria-disabled={false}
        aria-label="Open settings"
        as={RouterAnchor}
        isLoading={isLoading}
        mode="native"
        onClick={click}
        rel="noopener"
        target="_self"
        to="#settings"
      >
        Settings
      </Link>
    )
    const assertAdapterProps = () =>
      cy.get('a').should(($anchor) => {
        expect($anchor).to.have.attr('href', '#settings')
        expect($anchor).to.have.attr('target', '_self')
        expect($anchor).to.have.attr('rel', 'noopener')
        expect($anchor).to.have.attr('aria-label', 'Open settings')
        expect($anchor).to.have.attr('aria-disabled', 'false')
        expect($anchor).not.to.have.attr('role')
      })

    cy.mount(view(false)).then(({ rerender }) => {
      assertAdapterProps()
      cy.then(() => rerender(view(true)))
      cy.get('a').should('have.attr', 'data-loading', '')
      cy.get('a').should('have.attr', 'aria-busy', 'true')
      assertAdapterProps()
      cy.get('a').realClick()
      cy.get('@adapterClick').should('have.been.calledOnce')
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

  for (const mode of ['native', 'custom'] as const) {
    it(`GPRD-008 keeps a loading ${mode} React root's handlers and destination`, () => {
      const click = cy.stub().as('click')
      const pointerDown = cy.stub().as('pointerDown')
      const PrefetchRoot = (props: ComponentPropsWithRef<'a'>) => (
        <a
          onPointerDown={pointerDown}
          {...props}
        />
      )

      cy.mount(
        <Link
          as={PrefetchRoot}
          mode={mode}
          href="#settings"
          isLoading
          onClick={click}
        >
          Settings
        </Link>,
      )

      cy.get('a').should('have.attr', 'href', '#settings')
      cy.get('a').realClick()
      cy.get('@click').should('have.been.calledOnce')
      cy.get('@pointerDown').should('have.been.calledOnce')
    })
  }
})
