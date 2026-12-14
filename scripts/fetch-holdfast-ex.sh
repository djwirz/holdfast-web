#!/usr/bin/env bash
# Fetches holdfast-ex at the pinned commit and compiles it: the end-to-end tests run its node
# behind the UI image, with its seed and invariant checker (ADR 0003). A bump is a reviewed
# change here. Nothing of it is copied into this repo: vendor/ is ignored.
#
# Needs the Elixir and Erlang/OTP versions in holdfast-ex's .tool-versions. With --no-build
# it only fetches, so CI can read that file before it installs them.
set -euo pipefail
cd "$(dirname "$0")/.."

REPO=https://github.com/djwirz/holdfast-ex.git
COMMIT=6cb4168aaa70e116c9505e4786f18dfe2aab3abe
DIR=vendor/holdfast-ex

if [ ! -d "$DIR/.git" ]; then
  git init -q "$DIR"
  git -C "$DIR" remote add origin "$REPO"
fi
git -C "$DIR" fetch -q --depth 1 origin "$COMMIT"
git -C "$DIR" checkout -q --detach "$COMMIT"

[ "${1:-}" != --no-build ] || exit 0

cd "$DIR"
mix local.hex --force --if-missing
mix local.rebar --force --if-missing
mix deps.get --check-locked
mix compile
