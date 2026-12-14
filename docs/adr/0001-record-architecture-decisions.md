# 1. Record architecture decisions

Date: 2026-12-14
Status: Accepted

## Context
This repo is built in the open with Claude Code, beside holdfast and holdfast-ex, which record their decisions as ADRs.

## Options considered
1. **ADRs in the repo**, reviewed in pull requests like code.
2. **Decisions in PR descriptions only.** No extra files, but scattered and hard to find once merged.

## Decision
Option 1, as in holdfast's ADR 0001. Every decision that would be expensive to reverse gets a short ADR in `docs/adr/`, numbered in order, with the sections Context, Options considered, Decision, Why and Consequences. An ADR is written with `Status: Accepted` in the pull request that introduces it. A merged ADR isn't rewritten: a new one supersedes it.

## Why
Reviewers and later Claude sessions find decisions in the same place in all three repos.

## Consequences
- A small cost per decision; trivial choices don't need one.
- The imported history's commit messages mention holdfast's ADR numbers, which aren't this repo's.
