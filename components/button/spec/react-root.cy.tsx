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
})
