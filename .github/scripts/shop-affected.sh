#!/bin/sh
set -eu

shop_paths() {
  jq -rn --arg root apps/auto-service-shop '
    [inputs | {
      key: .name,
      value: {
        dir: (input_filename | rtrimstr("/package.json")),
        deps: ([.dependencies, .devDependencies, .peerDependencies] | add // {}
          | with_entries(select(.value | startswith("workspace:"))) | keys)
      }
    }] | from_entries as $pkgs
    | [$pkgs | to_entries[] | select(.value.dir == $root) | .key]
    | until(. as $seen | ([.[], (.[] | $pkgs[.].deps[])] | unique) == $seen;
        [.[], (.[] | $pkgs[.].deps[])] | unique)
    | .[] | $pkgs[.].dir
  ' apps/*/package.json packages/*/package.json
}

paths=$(shop_paths)
base=$(sh "$(dirname -- "$0")/check-base.sh")
if [ -z "$base" ] || ! printf '%s\n' "$paths" | xargs git diff --quiet "$base" HEAD -- infra/auto-service-shop; then
  echo true
else
  echo false
fi
