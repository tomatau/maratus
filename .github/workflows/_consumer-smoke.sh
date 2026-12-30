#!/usr/bin/env bash
# SYS-001: a new project installs the published CLI, runs `init`, adds
# components, and bundles them, with one package manager.
#
# Usage: CLI_VERSION=<version> [EXPECT_LATEST=true] _consumer-smoke.sh <manager>

set -euo pipefail

manager=${1:?package manager}
: "${CLI_VERSION:?}"
cli="@maratus/cli@$CLI_VERSION"
manifest=package.json

# What differs by package manager. `tool` pins its major version.
case $manager in
  npm)
    tool=npm@11 program=npm lockfile=package-lock.json
    create=(npm init -y)
    install=(npm install --save-dev "$cli")
    run=(npx -- maratus)
    ;;
  pnpm)
    tool=pnpm@10 program=pnpm lockfile=pnpm-lock.yaml
    create=(pnpm init)
    install=(pnpm add --save-dev "$cli")
    run=(pnpm exec maratus)
    ;;
  bun)
    tool=bun@1 program=bun lockfile=bun.lock
    create=(bun init -y)
    install=(bun add --dev "$cli")
    run=(bunx --no-install maratus)
    ;;
  yarn-1)
    tool=yarn@1 program=yarn lockfile=yarn.lock
    create=(yarn init -y)
    install=(yarn add --dev "$cli")
    run=(yarn maratus)
    ;;
  yarn-4)
    tool=@yarnpkg/cli-dist@4 program=yarn lockfile=yarn.lock
    # CI makes Yarn refuse to write a lockfile, which a new project lacks.
    create=(env YARN_ENABLE_IMMUTABLE_INSTALLS=false yarn init)
    # A release is minutes old when this runs, and Yarn waits a day.
    export YARN_NPM_PREAPPROVED_PACKAGES='@maratus/*,@maratus-*/*'
    install=(yarn add --dev "$cli")
    run=(yarn maratus)
    ;;
  deno)
    tool=deno@2 program=deno lockfile=deno.lock manifest=deno.json
    create=(deno init)
    # A release is minutes old when this runs, and Deno waits a day.
    export NPM_CONFIG_MIN_RELEASE_AGE=0
    install=(deno add --dev "npm:$cli")
    run=(deno run -A npm:@maratus/cli)
    ;;
  *)
    echo "unknown package manager: $manager" >&2
    exit 1
    ;;
esac

fail() {
  echo "$*" >&2
  exit 1
}

dependencies() {
  jq -r '[.dependencies, .devDependencies, .peerDependencies, .imports]
    | map(. // {} | keys) | add | .[]' "$manifest" | sort
}

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
cd "$work"
npm install --prefix "$work/tool" --no-audit --no-fund "$tool"
export PATH="$work/tool/node_modules/.bin:$PATH"

mkdir app
cd app
# The CLI reports the resolved path.
app=$(pwd -P)

"${create[@]}"
"${install[@]}"
"${run[@]}" init --yes
dependencies >"$work/before"

"${run[@]}" --debug add button link 2>&1 | tee "$work/add.log"
# A first add can leave something that the manager prunes, so add again.
"${run[@]}" --debug add separator 2>&1 | tee -a "$work/add.log"

grep -q "^debug: in $app: $program " "$work/add.log" ||
  fail "The CLI did not install with $program."
for other in package-lock.json pnpm-lock.yaml bun.lock bun.lockb yarn.lock deno.lock; do
  [ "$other" = "$lockfile" ] || [ ! -e "$other" ] || fail "Unexpected $other"
done

files=(
  src/components/button/Button.tsx
  src/components/button/Button.css
  src/components/button/use-button.ts
  src/styles/maratus-theme.css
  src/lib/focus-modality/use-focus-modality.ts
  src/lib/focus-modality/use-is-focus-visible.ts
  src/lib/store-runtime/create-store-runtime.ts
  src/lib/store-runtime/create-store.ts
  src/lib/store-runtime/types.ts
  src/lib/store-runtime/use-store-runtime.ts
  src/lib/store-runtime/use-store-selector.ts
  maratus-components.json
)
for file in "${files[@]}"; do
  [ -f "$file" ] || fail "Missing expected file: $file"
done
grep -q '"button"' maratus-components.json ||
  fail 'Expected "button" entry in maratus-components.json'

# Consumers don't list lib packages, so these imports break on reinstall.
if grep -rn "from '@maratus" src; then
  fail "Installed files still import Maratus packages."
fi

# The npm package of every import that is not a path.
grep -rhoE "(from|import) '[^'./][^']*'" src |
  sed -E "s/^[a-z]+ '//; s/'$//; s#^((@[^/]+/)?[^/]+).*#\1#" |
  sort -u >"$work/imported"
dependencies | comm -13 "$work/before" - >"$work/gained"
diff "$work/imported" "$work/gained" ||
  fail "$manifest gained other than what the components import."
if grep -nE '@maratus(-|/(manifest|codemod-runner))' "$manifest" "$lockfile"; then
  fail "Maratus packages stayed in the project."
fi

# PR runs install the published codemods, so they can't check a codemod fix.
[ "${EXPECT_LATEST:-false}" = true ] || exit 0

npx --yes esbuild@0.28.2 src/components/*/[A-Z]*.tsx \
  --bundle --packages=external --outdir=dist

jq -r '.components[] | "\(.package) \(.version)"' maratus-components.json |
  while read -r package installed; do
    latest=$(npm view "$package" version)
    [ "$installed" = "$latest" ] ||
      fail "maratus add installed $package@$installed, but npm has $latest"
  done
