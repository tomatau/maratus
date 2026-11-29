import type { Ref, RefCallback } from 'react'

type MergedRefNode = {
  callback?: RefCallback<unknown>
  next: WeakMap<object, MergedRefNode>
}

const mergedRefs: MergedRefNode = { next: new WeakMap() }

// The same refs give the same callback, so React doesn't re-attach them.
export function mergeRefs<TElement>(
  ...refs: readonly (Ref<TElement> | undefined)[]
): RefCallback<TElement> {
  const givenRefs = refs.filter((ref) => ref != null)
  const node = givenRefs.reduce(getNextNode, mergedRefs)

  node.callback ??= createMergedRef(givenRefs)
  return node.callback
}

function getNextNode(node: MergedRefNode, ref: object): MergedRefNode {
  const existing = node.next.get(ref)
  if (existing) return existing

  const next: MergedRefNode = { next: new WeakMap() }
  node.next.set(ref, next)
  return next
}

function createMergedRef<TElement>(
  refs: readonly NonNullable<Ref<TElement>>[],
): RefCallback<TElement> {
  return (element) => {
    const cleanups = refs.map((ref) => attachRef(ref, element))

    return () => {
      for (const cleanup of cleanups) cleanup()
    }
  }
}

function attachRef<TElement>(
  ref: NonNullable<Ref<TElement>>,
  element: TElement | null,
): () => void {
  if (typeof ref === 'function') {
    const cleanup = ref(element)
    return typeof cleanup === 'function' ? cleanup : () => ref(null)
  }

  ref.current = element
  return () => {
    ref.current = null
  }
}
