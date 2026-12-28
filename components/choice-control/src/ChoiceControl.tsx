import type {
  ChoiceControlMode,
  ChoiceControlProps,
} from './ChoiceControl.types'
import { useChoiceControl } from './useChoiceControl'

export function ChoiceControl<TMode extends ChoiceControlMode>(
  props: ChoiceControlProps<TMode>,
) {
  return props.children(useChoiceControl<TMode>(props))
}
