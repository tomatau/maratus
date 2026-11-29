import { describe, expect, test } from 'bun:test'
import { Button } from './Button'
import * as entryPoint from './index'

describe(Button, () => {
  test('PRD-008 exports the component and hook from the entry point', () => {
    expect([...Object.keys(entryPoint)].sort()).toEqual(['Button', 'useButton'])
  })
})
