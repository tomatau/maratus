import type {
  FieldContextValue,
  FieldControlRenderProps,
  UseFieldControlOptions,
  UseFieldControlResult,
  ValidityHandlerProps,
} from '@maratus-component/field'
import type { DisabledBehavior } from '@maratus-lib/props'
import type { RovingFocus } from '@maratus-lib/roving-focus'
import type {
  ComponentPropsWithRef,
  HTMLAttributes,
  ReactNode,
  Ref,
  RefCallback,
} from 'react'

// Custom items can be any element and pass a consumer ref through.
// The getter turns it into a callback that fits any element.
type CustomItemProps = HTMLAttributes<HTMLElement> & {
  ref?: Ref<HTMLElement>
}

type CustomItemRenderProps = HTMLAttributes<HTMLElement> & {
  ref?: RefCallback<HTMLElement>
}

export type ChoicesControlMode = keyof ChoicesControlModes

type ChoicesControlModes = {
  'checkbox-items': {
    options: UseFieldControlOptions
    result: UseCheckboxItemsControlResult
  }
  checkboxes: {
    options: UseFieldControlOptions<HTMLInputElement>
    result: UseCheckboxesControlResult
  }
  listbox: {
    options: UseFieldControlOptions
    result: UseMultiListboxControlResult
  }
}

export type ChoicesControlDisabledBehavior = DisabledBehavior

// Only the native mode can be left out, so a custom mode is always named.
export type UseChoicesControlOptions<
  TMode extends ChoicesControlMode = ChoicesControlMode,
> = ChoicesControlModes[TMode]['options'] & {
  disabledBehavior?: ChoicesControlDisabledBehavior
} & (TMode extends 'checkboxes' ? { mode?: TMode } : { mode: TMode })

export type UseChoicesControlResult<
  TMode extends ChoicesControlMode = ChoicesControlMode,
> = ChoicesControlModes[TMode]['result']

export type ChoicesControlBuilder<TMode extends ChoicesControlMode> = (input: {
  disabledBehavior: ChoicesControlDisabledBehavior
  field: FieldContextValue
  fieldControl: UseFieldControlResult
  rovingFocus: RovingFocus
}) => UseChoicesControlResult<TMode>

export type GroupControlRenderProps = Omit<
  FieldControlRenderProps,
  'aria-errormessage' | 'aria-invalid' | 'aria-readonly' | 'aria-required'
> & {
  'aria-labelledby': string
  role: 'group'
}

export type CheckboxInputOptions = Omit<
  ComponentPropsWithRef<'input'>,
  | 'aria-disabled'
  | 'aria-readonly'
  | 'disabled'
  | 'readOnly'
  | 'type'
  | 'value'
  | keyof ValidityHandlerProps
> & {
  disabled?: boolean
  value: string
}

export type CheckboxInputRenderProps = ComponentPropsWithRef<'input'> &
  ValidityHandlerProps & {
    'aria-disabled'?: true
    'aria-readonly'?: true
    disabled?: true
    name?: string
    type: 'checkbox'
    value: string
  }

export type UseCheckboxesControlResult = {
  choicesControlProps: GroupControlRenderProps
  getChoicesInputProps: (
    options: CheckboxInputOptions,
  ) => CheckboxInputRenderProps
}

export type CheckboxItemOptions = Omit<
  CustomItemProps,
  'aria-checked' | 'aria-disabled' | 'aria-readonly' | 'aria-required' | 'role'
> & {
  disabled?: boolean
  isSelected: boolean
}

export type CheckboxItemRenderProps = CustomItemRenderProps & {
  'aria-checked': boolean
  'aria-disabled'?: true
  'aria-readonly'?: true
  role: 'checkbox'
  tabIndex: number
}

export type UseCheckboxItemsControlResult = {
  choicesControlProps: GroupControlRenderProps & ValidityHandlerProps
  getChoicesItemProps: (options: CheckboxItemOptions) => CheckboxItemRenderProps
}

export type MultiListboxControlRenderProps = FieldControlRenderProps &
  ValidityHandlerProps & {
    'aria-labelledby': string
    'aria-multiselectable': true
    role: 'listbox'
  }

// The hook owns each option's tabindex for the roving tab stop.
export type ListboxOptionOptions = Omit<
  CustomItemProps,
  'aria-disabled' | 'aria-selected' | 'role' | 'tabIndex'
> & {
  disabled?: boolean
  isSelected: boolean
}

export type ListboxOptionRenderProps = CustomItemRenderProps & {
  'aria-disabled'?: true
  'aria-selected': boolean
  role: 'option'
  tabIndex: -1
}

export type UseMultiListboxControlResult = {
  choicesControlProps: MultiListboxControlRenderProps
  getChoicesItemProps: (
    options: ListboxOptionOptions,
  ) => ListboxOptionRenderProps
}

export type ChoicesControlProps<
  TMode extends ChoicesControlMode = ChoicesControlMode,
> = UseChoicesControlOptions<TMode> & {
  children: (props: UseChoicesControlResult<TMode>) => ReactNode
}
