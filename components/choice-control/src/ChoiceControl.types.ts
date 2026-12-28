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

export type ChoiceControlMode = keyof ChoiceControlModes

type ChoiceControlModes = {
  listbox: {
    options: UseFieldControlOptions & {
      disabledBehavior?: ChoiceControlDisabledBehavior
      mode: 'listbox'
    }
    result: UseListboxControlResult
  }
  'radio-items': {
    options: UseFieldControlOptions & {
      disabledBehavior?: ChoiceControlDisabledBehavior
      mode: 'radio-items'
    }
    result: UseRadioItemsControlResult
  }
  radios: {
    options: UseFieldControlOptions<HTMLInputElement> & {
      disabledBehavior?: ChoiceControlDisabledBehavior
      mode: 'radios'
    }
    result: UseRadiosControlResult
  }
  select: {
    // The consumer disables the select itself. Never, unlike Omit, also rejects
    // aria-disabled in JSX. A select's change cannot be cancelled, so it takes no
    // disabledBehavior.
    options: UseFieldControlOptions<HTMLSelectElement> & {
      'aria-disabled'?: never
      mode: 'select'
    }
    result: UseSelectControlResult
  }
}

export type ChoiceControlDisabledBehavior = DisabledBehavior

export type UseChoiceControlOptions<
  TMode extends ChoiceControlMode = ChoiceControlMode,
> = ChoiceControlModes[TMode]['options'] & { mode: TMode }

export type UseChoiceControlResult<
  TMode extends ChoiceControlMode = ChoiceControlMode,
> = ChoiceControlModes[TMode]['result']

export type ChoiceControlBuilder<TMode extends ChoiceControlMode> = (input: {
  disabledBehavior: ChoiceControlDisabledBehavior
  field: FieldContextValue
  fieldControl: UseFieldControlResult
  rovingFocus: RovingFocus
}) => UseChoiceControlResult<TMode>

export type RadiosControlRenderProps = FieldControlRenderProps & {
  'aria-labelledby': string
  role: 'radiogroup'
}

export type RadioInputOptions = Omit<
  ComponentPropsWithRef<'input'>,
  | 'aria-disabled'
  | 'disabled'
  | 'name'
  | 'readOnly'
  | 'required'
  | 'type'
  | 'value'
  | keyof ValidityHandlerProps
> & {
  disabled?: boolean
  value: string
}

export type RadioInputRenderProps = ComponentPropsWithRef<'input'> &
  ValidityHandlerProps & {
    'aria-disabled'?: true
    disabled?: true
    name: string
    required?: true
    type: 'radio'
    value: string
  }

export type UseRadiosControlResult = {
  choiceControlProps: RadiosControlRenderProps
  getChoiceInputProps: (options: RadioInputOptions) => RadioInputRenderProps
}

export type RadioItemsControlRenderProps = FieldControlRenderProps &
  ValidityHandlerProps & {
    'aria-labelledby': string
    role: 'radiogroup'
  }

// The hook owns each item's tabindex for the roving tab stop.
export type RadioItemOptions = Omit<
  CustomItemProps,
  'aria-checked' | 'aria-disabled' | 'aria-required' | 'role' | 'tabIndex'
> & {
  disabled?: boolean
  isSelected: boolean
}

export type RadioItemRenderProps = CustomItemRenderProps & {
  'aria-checked': boolean
  'aria-disabled'?: true
  role: 'radio'
  tabIndex: -1
}

export type UseRadioItemsControlResult = {
  choiceControlProps: RadioItemsControlRenderProps
  getChoiceItemProps: (options: RadioItemOptions) => RadioItemRenderProps
}

export type SelectControlRenderProps = Omit<
  FieldControlRenderProps,
  'aria-disabled' | 'aria-required'
> &
  ValidityHandlerProps & {
    name: string
    required?: true
  }

export type UseSelectControlResult = {
  choiceControlProps: SelectControlRenderProps
}

export type ListboxControlRenderProps = FieldControlRenderProps &
  ValidityHandlerProps & {
    'aria-labelledby': string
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

export type UseListboxControlResult = {
  choiceControlProps: ListboxControlRenderProps
  getChoiceItemProps: (
    options: ListboxOptionOptions,
  ) => ListboxOptionRenderProps
}

export type ChoiceControlProps<
  TMode extends ChoiceControlMode = ChoiceControlMode,
> = UseChoiceControlOptions<TMode> & {
  children: (props: UseChoiceControlResult<TMode>) => ReactNode
}
