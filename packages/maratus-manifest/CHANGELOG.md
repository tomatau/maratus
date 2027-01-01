# @maratus/manifest

## 0.8.11

### Patch Changes

- 321f005: Internal imports now rewrite in full or fail. Missing exports, including default exports, and namespace or side-effect imports without a barrel report the import and its file. The runner prints that message on stderr without a stack trace.

  Use `rewriteInternalPackageImports` to rewrite imports from package folders. The unused `rewriteInternalImports` and `resolveInternalImportTargets` exports have been removed.

## 0.8.10

### Patch Changes

- 0a8ae50: `field` now styles every property of its invalid, loading, and readonly states:

  - `FieldControl` takes its background and shadow in each state, and its readonly border colour, from new component tokens, such as `--ara-field-control-bg--invalid`. They map to theme tokens, such as `--ara-color-control-bg--invalid`, so set those if your theme styles the base control.
  - `Label` has an empty `data-invalid` attribute while the field has visible errors. `--ara-field-label-fg--invalid` colours it, and defaults to the usual label colour.

  When states overlap, controls now take their loading styles first, then disabled, readonly, and invalid. To style the two together, select both hooks, such as `[data-loading][aria-readonly='true']`.

## 0.8.9

### Patch Changes

- fdc735d: `Button` now checks a React component root's own props more strictly:

  - When props can be for one of several roots, each root must have its required props.
  - A root with alternative sets of props, such as `to` or `url`, keeps them separate.
  - A function or class component root whose props are `any`, such as `FC<any>`, is now a type error, because its props can't be checked. Use the component's own type, such as `typeof RouterButton`.

- fdc735d: A disabled button with `disabledBehavior="focusable"` now keeps a negative `tabIndex` that you set, instead of changing it to `0`.
- fdc735d: Names link's types by root, as button does:

  - Replace `UseLinkOptions<'native'>`, `UseLinkOptions<'custom'>`, and `UseLinkOptions<'area'>` with `NativeLinkOptions`, `CustomLinkOptions`, and `AreaLinkOptions`. `UseLinkOptions` is now the union of all three.
  - For a React component root, replace `UseLinkOptions<Mode, Root>` with `ReactRootLinkOptions<Root, Mode>`, and `UseLinkResult<Mode, Root>` with `UseReactRootLinkResult<Root, Mode>`.
  - `UseLinkResult` without a mode now covers every mode. Use `UseLinkResult<'native'>` for an anchor.
  - Remove any import of `LinkDisabledBehavior`.

- fdc735d: `isLoading` now only reports loading, through `aria-busy` and `data-loading`. It no longer blocks activation, disables a control, or takes it out of its form.

  - To block a button, checkbox, radio, or custom item while it loads, also pass `disabled`. On a select or text input, set `disabled` on the element itself.
  - `Link` and `useLink` no longer take `disabledBehavior`. A loading link keeps the `href` you give it. An anchor loading without an `href` reads as a disabled link until it gets one.
  - `FieldControl` keeps an `aria-busy` or `aria-disabled` that you set.

- fdc735d: `getDisabledState` no longer takes `isLoading`, because loading no longer disables a control.
- fdc735d: `BooleanControl`, and `ChoiceControl` in `select` mode, no longer accept `aria-disabled`. It announced a disabled control that still worked. Pass `disabled` to `BooleanControl`, or set `disabled` on the select itself.

## 0.8.8

### Patch Changes

- c7a3e9c: Renames the `UseSeparatorProps` type to `UseSeparatorOptions`, and exports `SeparatorMode`. Update any import of `UseSeparatorProps` to the new name.
- c7a3e9c: - `Separator` no longer renders `as` as an HTML attribute.
  - A vertical `<Separator as="hr">` now sets `aria-orientation="vertical"`. The `orientation` prop alone sets `aria-orientation`, so a consumer's own value no longer applies.

## 0.8.7

### Patch Changes

- d2270bb: `maratus add` now rewrites imports of `@maratus-lib/*` to the copied lib files when `layout.barrel` is `false`, which is the default. The rewritten paths follow the configured file names, and type-only imports stay type-only.

## 0.8.6

### Patch Changes

- b229168: - Separators stay visible when `--ara-separator-thickness`, `--ara-separator-style`, or `--ara-separator-detail` is unset. Previously, an unset token hid the separator. Separator uses a solid rule when the style token is unset.
  - `--ara-separator-style` now styles vertical separators too. Previously, they were always solid.

## 0.8.5

### Patch Changes

- f3b1533: Button applies its focus styles only to the focused root. Previously, every button took the focus colours while the keyboard was in use. Set `--ara-border-control-focus-style` in the theme, or `--ara-button-focus-style` on a button, to change the outline style. Button uses a solid outline when the style token is unset.

## 0.8.4

### Patch Changes

- 9ac568d: The manifest points at `@maratus-registry/button@0.8.2`, which installs `@maratus-lib/props@0.4.1`. The previous manifest resolved to a button whose props dependency used `workspace:*`, so `maratus add button` failed to install.

## 0.8.3

### Patch Changes

- 01d554b: Link applies focus styles only to the focused root. Previously, every link took the focus colour while the keyboard was in use. Set `--ara-border-nav-focus-style` in the theme, or `--ara-link-focus-style` on a link, to change the outline style. Link uses a solid outline when the style token is unset. Themes can now set the foreground and all underline properties independently for base, hover, focus, and loading. Existing navigation foreground tokens still apply. The new decoration tokens let themes define a loading cue such as a dashed underline.

  With the decoration tokens unset, navigable anchors retain the browser's underline. A custom root or an anchor whose destination is removed during loading needs a decoration line token to show an underline without native hyperlink styling.

  The underline fallback uses `revert`, which skips author styles, including CSS resets. A reset such as `a { text-decoration: inherit }` no longer removes the underline from Link. To remove it, set the decoration line tokens for all four states to `none`.

- 01d554b: The Link registry package declares `@maratus-lib/focus-modality` and `@maratus-lib/props` as runtime dependencies, so installs include the focus and activation helpers Link imports.

## 0.8.2

### Patch Changes

- 4eb8df7: `useButton`'s types now follow its mode. `UseButtonProps` is renamed to `UseButtonOptions`; rename any import of it. `UseButtonOptions<'custom'>` takes global attributes only, so passing a native button-only attribute such as `type` or `form` with `mode: 'custom'` is now a type error, and its `buttonProps` carry a ref callback that spreads on any element. The entry point also exports `ButtonMode`, `NativeButtonRootProps`, and `CustomButtonRootProps`. The button now depends on `@maratus-lib/props`.

## 0.8.1

### Patch Changes

- 3345705: Adds default styles to choice-control and choices-control, as boolean-control has. Each root takes a `choiceControl` or `choicesControl` class, and each item a `choiceControlItem` or `choicesControlItem` class, with `--ara-choice-control-*` and `--ara-choices-control-*` tokens. Roots style hover, focus-visible, disabled, invalid, readonly, and loading; items style hover, focus-visible, checked, selected, and disabled, each through the background, border, foreground, and shadow. An item's `appearance` token defaults to `auto`, so the browser draws a native radio or checkbox until a consumer sets `none`, and its `accent-color` follows the checked background. Listbox options read four new theme tokens, `--ara-color-control-bg--selected`, `--ara-color-control-detail--selected`, `--ara-color-control-fg--selected`, and `--ara-shadow-control--selected`. Both registry packages now take `clsx` as a peer dependency.
- 132db3f: Gives the custom multi-select listbox a roving tab stop and keyboard toggling, following the APG listbox's recommended selection model. The first selected option, or the first enabled one, is the listbox's only tab stop. `Down Arrow` and `Up Arrow` move focus, stopping at the ends, `Home` and `End` move to the first and last options, and `Space` toggles the focused option, while moving focus leaves the selection unchanged. Natively disabled options are skipped, and readonly, loading, and focusable disabled options take focus without being toggled. The hook now owns each option's `tabindex`, so `ListboxOptionOptions` no longer accepts `tabIndex`; remove any `tabIndex` set on listbox options.
- 82ee763: Adds `@maratus-lib/roving-focus`, hoisted from choice-control. `useRovingFocus(disabledBehavior)` keeps one item in a composite widget as its tab stop, the first selected navigable item or else the first navigable one, without React state, and its `getItemProps` adds an item's `tabindex` and navigation keys, after the consumer's `onKeyDown`, moving focus with a navigation table and selecting the item focus reaches when asked. `RADIO_NAVIGATION` wraps on all four arrows, and `LISTBOX_NAVIGATION` stops at the ends and adds `Home` and `End`.

## 0.8.0

### Minor Changes

- 9e9ec15: Adds choice-control and choices-control, and updates field, text-control, boolean-control, button, link, and separator

## 0.7.3

### Patch Changes

- c0860f6: Linting and formatting changes

## 0.7.2

### Patch Changes

- f72077f: Implements event composition contract

## 0.7.1

### Patch Changes

- 5d9b6d2: Remove Field's setState on render

## 0.7.0

### Minor Changes

- 3a83112: Consistent adherence to known patterns

## 0.6.0

### Minor Changes

- 5822c99: Support for common root props

## 0.5.0

### Minor Changes

- 6635616: Adds field component

## 0.4.1

### Patch Changes

- 650e18e: Fix case sensitive naming of button and separator styles

## 0.4.0

### Minor Changes

- ffdb2df: Adds link component

## 0.3.0

### Minor Changes

- 274c75a: Button support for `as` prop
- 856801d: Adds store reset, components `as` prop

## 0.2.2

### Patch Changes

- 3fb9cc6: Updates manifest with latest component, lib and codemod versions

## 0.2.1

### Patch Changes

- e7c0708: Fix broken workspace dep for manifest and improve cli logging

## 0.2.0

### Minor Changes

- 9c78941: Manifest builds include codemods leveraging meta.json

## 0.1.0

### Minor Changes

- 9a5f845: Introduces @maratus/manifest and local repo mode in CLI
