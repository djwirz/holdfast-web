#!/usr/bin/env bash
# Fetches Holdfast at the pinned commit: the end-to-end tests run its server, shared Stripe
# fake, seed and invariant checker behind the UI image (ADR 0002). A bump is a reviewed
# change here. Nothing of it is copied into this repo: vendor/ is ignored.
#
# Needs Node 26 or later and pnpm (the version Holdfast's package.json names).
set -euo pipefail
cd "$(dirname "$0")/.."

REPO=https://github.com/djwirz/holdfast.git
COMMIT=1b7c28cd70334e9b4cbed434e5fdc82d8d14180a
DIR=vendor/holdfast

node -e 'process.exit(Number(process.versions.node.split(".")[0]) >= 26 ? 0 : 1)' || {
  echo "Node 26 or later is needed (with fnm: fnm exec --using 26 scripts/fetch-holdfast.sh)" >&2
  exit 1
}

if [ ! -d "$DIR/.git" ]; then
  git init -q "$DIR"
  git -C "$DIR" remote add origin "$REPO"
fi
git -C "$DIR" fetch -q --depth 1 origin "$COMMIT"
git -C "$DIR" checkout -q --detach "$COMMIT"

# The server and what it uses from the workspace. It runs from source and needs no install
# scripts, including those of the workspace root's tools, which pnpm installs as well.
cd "$DIR"
pnpm install --frozen-lockfile --ignore-scripts --filter '@holdfast/server...'
