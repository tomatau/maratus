import { expect, test } from 'bun:test'
import * as entryPoint from './index'

test('PRD-001 exports the hook and navigation tables from the entry point', () => {
  expect([...Object.keys(entryPoint)].sort()).toEqual([
    'LISTBOX_NAVIGATION',
    'RADIO_NAVIGATION',
    'useRovingFocus',
  ])
})
