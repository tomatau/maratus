set export := true

TMP_DIR := "./tmp"
TMP_SRC_DIR := TMP_DIR + "/src"
TMP_BIN_DIR := TMP_DIR + "/bin"
CLI_BIN := TMP_BIN_DIR + "/maratus"
CLI_RUST_BIN := "cli/target/release/maratus"
TMP_CONFIG_FILE := env("MARATUS_CONFIG_FILE", TMP_DIR + "/maratus.json")

default:
  @just --list

[group('release')]
changeset command *args:
  bun run changeset {{command}} {{args}}

[group('cli')]
[group('build')]
cli-build output=CLI_BIN:
  go -C cli build -o ../{{output}} .

[group('cli')]
[group('build')]
cli-rust-build:
  cargo build --release --locked --manifest-path cli/Cargo.toml

[group('cli')]
[group('lint')]
cli-rust-lint:
  cargo clippy --all-targets --locked --manifest-path cli/Cargo.toml -- -D warnings

[group('cli')]
[group('lint')]
cli-rust-format:
  cargo fmt --manifest-path cli/Cargo.toml

[group('cli')]
[group('test')]
cli-test: cli-rust-build
  cd cli && MARATUS_BIN="{{justfile_directory()}}/{{CLI_RUST_BIN}}" bun test ./tests

[group('cli')]
[group('build')]
cli-build-prod output=CLI_BIN:
  go -C cli build -o ../{{output}} -ldflags="-s -w" .

[group('cli')]
[group('build')]
cli-stage-platform package goos goarch binary='maratus':
  GOOS={{goos}} \
  GOARCH={{goarch}} \
  just cli-build-prod "$(just _platform-cli-bin-path {{package}} {{binary}})"

[group('test')]
test workspace='' package='':
  @if [ -n "{{workspace}}" ] && [ -n "{{package}}" ]; then \
    just _test-package {{workspace}} {{package}}; \
  elif [ -n "{{workspace}}" ] && [ -z "{{package}}" ]; then \
    just _run-workspace test {{workspace}}; \
  elif [ -z "{{workspace}}" ] && [ -z "{{package}}" ]; then \
    just _run-workspace test; \
  else \
    echo "expected workspace" >&2; \
    exit 1; \
  fi

[group('test')]
cypress-open workspace='' package='':
  @if [ -n "{{workspace}}" ] && [ -n "{{package}}" ]; then \
    just _test-package {{workspace}} {{package}} cypress:open; \
  elif [ -n "{{workspace}}" ] && [ -z "{{package}}" ]; then \
    just _run-workspace cypress:open {{workspace}}; \
  elif [ -z "{{workspace}}" ] && [ -z "{{package}}" ]; then \
    just _run-workspace cypress:open; \
  else \
    echo "expected workspace" >&2; \
    exit 1; \
  fi

[group('test')]
test-unit workspace='' package='':
  @if [ -n "{{workspace}}" ] && [ -n "{{package}}" ]; then \
    just _test-package {{workspace}} {{package}} test:unit; \
  elif [ -n "{{workspace}}" ] && [ -z "{{package}}" ]; then \
    just _run-workspace test:unit {{workspace}}; \
  elif [ -z "{{workspace}}" ] && [ -z "{{package}}" ]; then \
    just _run-workspace test:unit; \
  else \
    echo "expected workspace" >&2; \
    exit 1; \
  fi

[group('test')]
test-integration workspace='' package='':
  @if [ "{{workspace}}" = "cli" ] && [ -z "{{package}}" ]; then \
    go -C cli test ./...; \
  elif [ -n "{{workspace}}" ] && [ -n "{{package}}" ]; then \
    just _test-package {{workspace}} {{package}} test:integration; \
  elif [ -z "{{workspace}}" ] && [ -z "{{package}}" ]; then \
    go -C cli test ./...; \
    just _run-workspace-optional test:integration; \
  else \
    echo "expected workspace" >&2; \
    exit 1; \
  fi

[group('lint')]
lint workspace='' package='':
  @if [ -n "{{workspace}}" ] && [ -n "{{package}}" ]; then \
    just _run-package lint {{workspace}} {{package}}; \
  elif [ -n "{{workspace}}" ] && [ -z "{{package}}" ]; then \
    just _run-workspace lint {{workspace}}; \
  elif [ -z "{{workspace}}" ] && [ -z "{{package}}" ]; then \
    just _run-workspace lint; \
  else \
    echo "expected workspace" >&2; \
    exit 1; \
  fi

[group('lint')]
typecheck workspace='' package='':
  @if [ -n "{{workspace}}" ] && [ -n "{{package}}" ]; then \
    just _run-package typecheck {{workspace}} {{package}}; \
  elif [ -n "{{workspace}}" ] && [ -z "{{package}}" ]; then \
    just _run-workspace typecheck {{workspace}}; \
  elif [ -z "{{workspace}}" ] && [ -z "{{package}}" ]; then \
    just _run-workspace typecheck; \
  else \
    echo "expected workspace" >&2; \
    exit 1; \
  fi

[group('lint')]
traceability:
  python3 .checks/traceability.py

[group('lint')]
format workspace='' package='':
  @if [ -n "{{workspace}}" ] && [ -n "{{package}}" ]; then \
    just _run-package format {{workspace}} {{package}}; \
  elif [ -n "{{workspace}}" ] && [ -z "{{package}}" ]; then \
    just _run-workspace format {{workspace}}; \
  elif [ -z "{{workspace}}" ] && [ -z "{{package}}" ]; then \
    just _run-workspace format; \
  else \
    echo "expected workspace" >&2; \
    exit 1; \
  fi

[group('lint')]
format-check workspace='' package='':
  @if [ -n "{{workspace}}" ] && [ -n "{{package}}" ]; then \
    just _run-package format:check {{workspace}} {{package}}; \
  elif [ -n "{{workspace}}" ] && [ -z "{{package}}" ]; then \
    just _run-workspace format:check {{workspace}}; \
  elif [ -z "{{workspace}}" ] && [ -z "{{package}}" ]; then \
    just _run-workspace format:check; \
  else \
    echo "expected workspace" >&2; \
    exit 1; \
  fi

# workspace=codemods|packages|tools
[group('build')]
build workspace='' package='':
  @if [ -z "{{workspace}}" ]; then \
    just _build-package tools build-registry && \
    just _run-workspace build codemods && \
    just _run-workspace build packages; \
  elif [ -n "{{package}}" ]; then \
    just _build-package {{workspace}} {{package}}; \
  else \
    just _run-workspace build {{workspace}}; \
  fi


# workspace=codemods|packages|tools
[group('build')]
clean workspace='' package='':
  @if [ -z "{{workspace}}" ]; then \
    just _clean-package tools build-registry && \
    just _run-workspace clean codemods && \
    just _run-workspace clean packages; \
  elif [ -n "{{package}}" ]; then \
    just _clean-package {{workspace}} {{package}}; \
  else \
    just _run-workspace clean {{workspace}}; \
  fi

[group('tmp')]
clean-tmp-src:
  rm -rf {{TMP_SRC_DIR}}/

[group('generate')]
generate template:
  @case "{{template}}" in \
    codemod) \
      moon generate codemod -- \
        --runner_version "$$(jq -r '.version' packages/maratus-codemod-runner/package.json)" \
      ;; \
    lib) \
      moon generate lib \
      ;; \
    component) \
      moon generate component \
      ;; \
    *) \
      echo "unknown generator template: {{template}}" >&2; \
      exit 1 \
      ;; \
  esac

[group('cli')]
cli consumer command='' *args:
  {{CLI_RUST_BIN}} -c "$(just _consumer-config-file {{consumer}})" {{command}} {{args}}

[group('cli')]
[group('tmp')]
cli-tmp command='' *args:
  {{CLI_RUST_BIN}} -c "{{TMP_CONFIG_FILE}}" {{command}} {{args}}

@_package-name workspace package:
  bun --print "require('./{{workspace}}/{{package}}/package.json').name"

_consumer-config-file name:
  echo "consumers/{{name}}/maratus.json"

@_platform-cli-bin-path package binary='maratus':
  echo "packages/{{package}}/bin/{{binary}}"

_run-workspace command workspace='':
  @if [ -n "{{workspace}}" ]; then \
    bunx pacwich run {{command}} "$(just _workspace-filter {{workspace}})"; \
  else \
    bunx pacwich run {{command}}; \
  fi

# Skips scripts no workspace defines yet, so placeholder layers still run.
_run-workspace-optional command workspace='':
  @if bunx pacwich script-info {{command}} >/dev/null 2>&1; then \
    just _run-workspace {{command}} {{workspace}}; \
  else \
    echo "No workspace defines {{command}}; skipping."; \
  fi

_workspace-scope workspace:
  @if [ "{{workspace}}" = "codemods" ]; then \
    echo "@maratus-codemod/"; \
  elif [ "{{workspace}}" = "components" ]; then \
    echo "@maratus-component/"; \
  elif [ "{{workspace}}" = "consumers" ]; then \
    echo "@maratus-consumer/"; \
  elif [ "{{workspace}}" = "lib" ]; then \
    echo "@maratus-lib/"; \
  else \
    echo "unknown workspace: {{workspace}}" >&2; \
    exit 1; \
  fi

_workspace-filter workspace:
  @if [ "{{workspace}}" = "packages" ] || [ "{{workspace}}" = "tools" ]; then \
    echo "path:{{workspace}}/*"; \
  else \
    echo "$(just _workspace-scope {{workspace}})*"; \
  fi

@_run-package command workspace package:
  bunx pacwich run {{command}} "$(just _package-name {{workspace}} {{package}})"

@_clean-package workspace package command='clean':
  just _run-package {{command}} {{workspace}} {{package}}

@_build-package workspace package command='build':
  just _run-package {{command}} {{workspace}} {{package}}

@_test-package workspace package command='test':
  just _run-package {{command}} {{workspace}} {{package}}
