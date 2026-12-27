import type { ComponentPropsWithRef } from 'react'
import { Button } from '../src'

// Every name that custom intrinsic roots exclude, typed as a button types it.
type DeclaredProps = Pick<
  ComponentPropsWithRef<'button'>,
  | 'form'
  | 'formAction'
  | 'formEncType'
  | 'formMethod'
  | 'formNoValidate'
  | 'formTarget'
  | 'type'
>

const DECLARED_PROPS = {
  form: 'settings',
  formAction: '/save',
  formEncType: 'text/plain',
  formMethod: 'post',
  formNoValidate: true,
  formTarget: '_blank',
  type: 'submit',
} as const

function listDeclared(props: DeclaredProps) {
  return [
    props.form,
    String(props.formAction),
    props.formEncType,
    props.formMethod,
    String(props.formNoValidate),
    props.formTarget,
    props.type,
  ].join(' ')
}

function RecordingButton(props: ComponentPropsWithRef<'button'>) {
  return (
    <button
      {...props}
      data-declared={listDeclared(props)}
    />
  )
}

// A span takes none of these names, so the adapter keeps them off the DOM.
function RecordingSpan({
  form,
  formAction,
  formEncType,
  formMethod,
  formNoValidate,
  formTarget,
  type,
  ...props
}: ComponentPropsWithRef<'span'> & DeclaredProps) {
  return (
    <span
      {...props}
      data-declared={listDeclared({
        form,
        formAction,
        formEncType,
        formMethod,
        formNoValidate,
        formTarget,
        type,
      })}
    />
  )
}

describe('Button React roots', () => {
  for (const { mode, tag, role, button } of [
    {
      mode: 'native',
      tag: 'button',
      role: undefined,
      button: (
        <Button
          as={RecordingButton}
          mode="native"
          {...DECLARED_PROPS}
        />
      ),
    },
    {
      mode: 'custom',
      tag: 'span',
      role: 'button',
      button: (
        <Button
          as={RecordingSpan}
          mode="custom"
          {...DECLARED_PROPS}
        />
      ),
    },
  ]) {
    it(`PRD-014 a ${mode} React root keeps the props it declares`, () => {
      cy.mount(button)

      cy.getRootElement().should(($root) => {
        expect($root).to.match(tag)
        expect($root).to.have.attr(
          'data-declared',
          'settings /save text/plain post true _blank submit',
        )
        expect($root.attr('role')).to.equal(role)
      })
    })
  }

  for (const { scenario, id, ariaDisabled } of [
    { scenario: 'false', id: 'REQ-030', ariaDisabled: false },
    { scenario: 'true', id: 'REQ-031', ariaDisabled: true },
  ]) {
    it(`${id} drops an adapter's aria-disabled ${scenario} from a disabled native React root`, () => {
      const DefaultingRoot = (rootProps: ComponentPropsWithRef<'button'>) => (
        <button
          aria-disabled={ariaDisabled}
          {...rootProps}
        />
      )

      cy.mount(
        <Button
          as={DefaultingRoot}
          disabled
          mode="native"
        >
          Save
        </Button>,
      )

      cy.get('button')
        .should('have.attr', 'disabled', 'disabled')
        .and('not.have.attr', 'aria-disabled')
    })
  }

  it('REQ-027 GREQ-002 passes a disabled custom React root aria-disabled without HTML disabled', () => {
    const SpanRoot = (props: ComponentPropsWithRef<'span'>) => (
      <span
        {...props}
        data-received={Object.keys(props).join(' ')}
      />
    )

    cy.mount(
      <Button
        as={SpanRoot}
        disabled
        mode="custom"
      >
        Save
      </Button>,
    )

    cy.get('span').should(($root) => {
      expect($root[0].getAttribute('aria-disabled')).to.equal('true')
      expect($root[0].getAttribute('data-received')?.split(' ')).not.to.include(
        'disabled',
      )
    })
  })

  it("PRD-017 omits an adapter's disabled from a focusable disabled native React root and lets Tab reach it", () => {
    const DisabledRoot = (rootProps: ComponentPropsWithRef<'button'>) => (
      <button
        disabled
        {...rootProps}
      />
    )

    cy.mount(
      <>
        <button type="button">Before</button>
        <Button
          as={DisabledRoot}
          disabledBehavior="focusable"
          disabled
          mode="native"
        >
          Save
        </Button>
      </>,
    )

    cy.contains('button', 'Save').should('not.have.attr', 'disabled')
    cy.contains('button', 'Before').focus()
    cy.realPress('Tab')
    cy.contains('button', 'Save').should('be.focused')
  })

  for (const { mode, Tag } of [
    { mode: 'native', Tag: 'button' },
    { mode: 'custom', Tag: 'span' },
  ] as const) {
    it(`PRD-020 PRD-021 PRD-022 GREQ-003 skips a focusable disabled ${mode} React root's own handlers`, () => {
      const fallbacks = {
        onClick: cy.stub().as('click'),
        onKeyDown: cy.stub().as('keyDown'),
        onKeyUp: cy.stub().as('keyUp'),
        onMouseDown: cy.stub().as('mouseDown'),
        onPointerDown: cy.stub().as('pointerDown'),
        onTouchStart: cy.stub().as('touchStart'),
      }
      const FallbackRoot = (props: ComponentPropsWithRef<'button'>) => (
        <Tag
          {...fallbacks}
          {...props}
        />
      )
      const cancelled: boolean[] = []
      const keys: Record<string, boolean[]> = { keydown: [], keyup: [] }
      const suppressed = {
        children: 'Save',
        disabled: true,
        disabledBehavior: 'focusable',
      } as const

      cy.mount(
        <div
          onClick={(event) => cancelled.push(event.defaultPrevented)}
          onKeyDown={(event) => keys.keydown?.push(event.defaultPrevented)}
          onKeyUp={(event) => keys.keyup?.push(event.defaultPrevented)}
        >
          {mode === 'native' ? (
            <Button
              as={FallbackRoot}
              mode="native"
              {...suppressed}
            />
          ) : (
            <Button
              as={FallbackRoot}
              mode="custom"
              {...suppressed}
            />
          )}
        </div>,
      )

      cy.get(Tag).realClick().realTouch()
      cy.wrap(cancelled).should('deep.equal', [true, true])

      // Capture on the root also sees a click that never bubbles.
      const keyClick = cy.stub().as('keyClick')
      cy.get(Tag)
        .then(($root) => $root[0]?.addEventListener('click', keyClick, true))
        .focus()
        .realPress('Enter')
        .realPress('Space')
      cy.get('@keyClick').should('not.have.been.called')
      // Enter and Space each reach the parent once per event, cancelled.
      cy.wrap(keys).should('deep.equal', {
        keydown: [true, true],
        keyup: [true, true],
      })
      for (const name of [
        'click',
        'keyDown',
        'keyUp',
        'mouseDown',
        'pointerDown',
        'touchStart',
      ]) {
        cy.get(`@${name}`).should('not.have.been.called')
      }
    })
  }

  it('PRD-017 PRD-021 skips the consumer and fallback pointer-down handlers of a natively disabled React root', () => {
    const consumer = {
      onMouseDown: cy.stub().as('mouseDown'),
      onPointerDown: cy.stub().as('pointerDown'),
      onTouchStart: cy.stub().as('touchStart'),
    }
    const fallbacks = {
      onMouseDown: cy.stub().as('fallbackMouseDown'),
      onPointerDown: cy.stub().as('fallbackPointerDown'),
      onTouchStart: cy.stub().as('fallbackTouchStart'),
    }
    // A disabled button hides some events, so a probe binds the same handlers.
    const ProbedRoot = (props: ComponentPropsWithRef<'button'>) => {
      const { onMouseDown, onPointerDown, onTouchStart } = {
        ...fallbacks,
        ...props,
      }

      return (
        <>
          <button
            {...fallbacks}
            {...props}
          />
          <span
            onMouseDown={onMouseDown}
            onPointerDown={onPointerDown}
            onTouchStart={onTouchStart}
          >
            Probe
          </span>
        </>
      )
    }
    const prevented: boolean[] = []

    cy.mount(
      <div
        onMouseDown={(event) => prevented.push(event.defaultPrevented)}
        onPointerDown={(event) => prevented.push(event.defaultPrevented)}
        onTouchStart={(event) => prevented.push(event.defaultPrevented)}
      >
        <Button
          {...consumer}
          as={ProbedRoot}
          mode="native"
          disabled
        >
          Save
        </Button>
      </div>,
    )

    cy.get('button').should('be.disabled').realClick().realTouch()
    cy.get('span').realClick().realTouch()

    cy.wrap(prevented).should('not.be.empty').and('not.include', true)
    for (const alias of [
      'mouseDown',
      'pointerDown',
      'touchStart',
      'fallbackMouseDown',
      'fallbackPointerDown',
      'fallbackTouchStart',
    ]) {
      cy.get(`@${alias}`).should('not.have.been.called')
    }
  })
})
