# CLI architecture

This is the design of the Rust rewrite. It says where code goes and what each part must
not do.
Behaviour lives in [requirements.md](../requirements.md), and tests in
[test-design.md](test-design.md).

## Layers

General tools sit low, and the entry points sit high. Imports only point down.

```text
main           wires everything together, and stays thin
└─ commands       init and add: one thin controller each
   ├─ domains        Maratus's rules
   └─ clients        outside programs
      └─ config         Maratus's options, as closed types
         └─ utils          functions that know nothing about Maratus
```

- **`commands`** has one directory per entry point. Its `mod.rs` is a thin controller that
  calls a few stages in order. Each stage is a file beside it, and passes data between
  `domains`, `clients`, and `config`.
  - When a stage needs to decide something, that decision belongs in `domains`.
  - Stages are private to their command, and commands never import each other. A step
    that two commands need moves down a layer.
- **`domains`** decide everything, as plain functions over plain data. They touch no
  files, processes, terminal, or environment.
- **`clients`** each speak to one outside program, and own its commands and formats.
- **`domains` and `clients` never import each other.** Something both need moves down a
  layer, or a command passes it in.
- **`config`** holds the options, and parses text it is given. It does not know where the
  file is.
- **`utils`** is a library of agnostic functions, and would make sense in any other CLI.
  Each module is named for what it does, such as `files` or `casing`.
- **`domains` may import `config` and the pure utilities**, but not `files`, `process`, or
  `terminal`.

Clippy's `disallowed-methods` bans file, process, and environment calls outside `main`
and those three utilities. It does not stop `domains` importing them, so review checks
that.

There are no traits for testing. The tests fake programs from outside the binary. That
also keeps a later port to Blood close to a translation.

## Modules

A module with more than one job keeps each in a file in a folder of its name, such as
`domains/package/range.rs`. Callers import from the module, not from those files.

- **`domains`**
  - `catalogue`: the manifest, its version check, and known component names.
  - `package`: a fetched package's names, file paths, and dependencies, and the range to
    install for each npm package.
  - `placement`: where each file goes and what it is called, from the style, layout,
    barrel, and naming options. No two files may take one path.
  - `directories`: the folders that `init` offers.
  - `imports`: what a source file imports, and whether each import can be met.
  - `theme`: the theme file, with missing tokens added.
  - `formatting`: the words of `formatCommand`.
  - `record`: `maratus-components.json`, with the package and a hash of each file written.
  - `change`: compares the new files with the record and the project, and returns either
    a complete change or the list of files that block it.
- **`clients`**: `package_manager`, `codemods`, `formatter`, and `git`.
- **`utils`**: `files`, `process`, `interrupt`, `snapshot`, `terminal`, `hash`, and `paths`.
  - `terminal` asks questions, shows the running step, and prints what a command wrote.
    Commands start and end each step, so `clients` know nothing of progress.

## How `add` runs

It decides everything first, then changes the project once.

```text
commands::add
  ├─ gather
  │    ├─ utils::files               read the config
  │    ├─ clients::package_manager   fetch the manifest into a temporary folder
  │    ├─ domains::catalogue         version supported? names known?
  │    ├─ utils::terminal            pick components, only when no names were given
  │    ├─ clients::package_manager   fetch components, libs, and codemods
  │    └─ utils::files               read the record, theme file, and package.json
  ├─ plan
  │    ├─ domains::placement         source file → project file
  │    ├─ clients::codemods          rewrite the imports
  │    └─ domains::change            the whole change, or the files that block it
  └─ apply
       ├─ clients::package_manager   add missing npm packages, such as clsx
       ├─ utils::files               write every file, or none
       ├─ clients::formatter         a failure is a warning
       └─ utils::files               save the record, with hashes taken after formatting
```

- **Only `apply` touches the project.** A failure before it has nothing to undo.
- **Maratus's own packages never enter the project.** For npm installs, the project's
  package manager installs them into a temporary folder.
- **One undo covers the rest.** `utils::snapshot` keeps each file just before `add`
  changes it, and restores them if a later step fails. Before an install, it keeps the
  files that `clients::package_manager` lists, such as `package.json` and the lockfile.
- **A person can edit during a run.** The record, theme file, and `package.json` are read
  late. A file that is no longer as `plan` saw it stops the run, and stays.
- **`node_modules` is not restored.** It is derived, and the next install corrects it.
- **An interrupt is an ordinary failure.** A handler only notes it. `utils::process` then
  stops the child, its step returns an error, and the same undo runs. Nothing relies on
  cleanup during a crash. Over the component picker nothing is held, so there an
  interrupt ends the process.

`init` is the same shape: read, ask, build a `Config`, and write it once.

## Where packages come from

`add` has two sources of packages, and both are part of the design:

- **npm**, for everyone else's projects. The package manager fills a temporary folder.
- **The Maratus repository**, when it runs there. It reads the workspace folders that
  `repo.yml` names in two-space block mappings, and identifies each package by its
  `package.json` name. The built codemod runner uses the repository's workspace links.

`gather` picks the source, and hands on the same package data either way. Nothing after
`gather` knows which one it was, except that `apply` adds no npm packages inside the
repository.

## Types that replace tests

- **`ComponentName`** comes only from the catalogue, so an unknown name cannot reach a
  fetch.
- **`PackagePath` and `ProjectPath`** are separate. A `ProjectPath` can only be built
  inside the configured directories.
- **`PackageManager`, `Style`, `Layout`, and `FileNaming`** are enums, matched without a
  catch-all arm.
- **`Change`** can only be built by `domains::change`, and `add` writes only what a
  `Change` holds. A blocked file therefore cannot be skipped by mistake.
- **Errors** are one enum per module that can fail. Each names the operation and its
  subject, and the command adds what it was doing.
