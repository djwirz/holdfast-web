# 4. The colour tokens come from a published package

Date: 2026-12-15
Status: Accepted

## Context
The page's ten colours, light and dark, were written by hand at the top of `src/styles.css`. Dan's other projects need the same palette, and a copy in each would drift. The values now live in [parts-bin](https://github.com/djwirz/parts-bin) as design tokens and are published to npm as `@djwirzz/tokens`. The values were copied from this repo, and a one-off comparison found no differences.

## Options considered
1. **Keep the copy here.** Nothing to depend on, but the palette is then maintained twice or more.
2. **Copy the generated CSS into this repo.** The same drift, only slower to notice.
3. **Depend on the published package**, pinned, and let Dependabot propose its releases.

## Decision
Option 3. `src/main.tsx` imports `@djwirzz/tokens/holdfast.css` (the `--pb-color-*` variables, light and dark, following the system setting, with a `data-theme` override) and `@djwirzz/tokens/holdfast.compat.css` before `./styles.css`. The compat file maps this app's existing names (`--bg`, `--good` and so on) onto the package's, so the stylesheet is unchanged and the page looks the same.

The package is pinned exactly, like the other dependencies whose changes can alter what the page does. Dependabot checks npm weekly and puts `@djwirzz/*` in a group of its own, so a token release becomes its own PR within days.

## Why
- **One source for the palette**, with its history in the repo that owns it.
- **No visual change now.** The compat file is a bridge: the old names can move to `--pb-color-*` later, one slice at a time, and the compat file be dropped then.

## Consequences
- A dependency on the public npm registry for CSS. If the package were unpublished, installs would fail until the values came back here.
- A token change reaches the page only through a PR here, which CI and the end-to-end tests check, so a colour change is a reviewed change.
- The contrast checks in the accessibility test now cover values this repo doesn't edit.
