# Qdecision High-ROI GitHub Upgrade Design

## Goal

Use the smallest realistic set of changes to make Qdecision feel like a polished flagship GitHub project instead of a capable local prototype.

## Product Positioning

Qdecision is already differentiated. It is not a generic chat app. It is a Chinese decision engine that compresses messy user hesitation into a fast judgment, a closing line, and diverging future paths.

That positioning is strong enough. This iteration should not add new subsystems. It should strengthen how clearly that positioning is communicated and how confidently new users can run and evaluate the project.

## Constraints

- No pipeline rewrite
- No database migration beyond current SQLite setup
- No auth, cloud platform, or multi-tenant expansion
- No benchmark/eval system in this round
- No large visual redesign

## Upgrade Strategy

### 1. Repository trust layer

Improve the first 30 seconds on GitHub:

- rewrite README around value proposition, architecture, and quick start
- add LICENSE
- add CONTRIBUTING guidance
- add minimal GitHub issue/PR templates
- add CI so quality signals are visible and reproducible
- add small repo hygiene files such as `.editorconfig` and `.nvmrc`

### 2. Developer onboarding layer

Reduce the chance that a new contributor gets blocked:

- add a single `npm run check` entry point
- expose `typecheck` separately
- make docs clearer about Ollama/OpenAI paths
- keep the local-first setup as the default narrative

### 3. Demo-quality UI layer

Improve screenshot and first-run quality without changing the core flow:

- add a compact credibility/value strip to the home experience
- strengthen app metadata and header copy
- enrich the result hero with compact decision metadata
- slightly elevate future-path presentation so the recommended path reads more clearly

## Acceptance Criteria

- A new reader can understand what Qdecision is within one screen of README
- A contributor has clear commands for install, check, test, and build
- The repository contains the minimum open-source scaffolding expected from a serious project
- The home page looks more intentional in screenshots
- The result page conveys more confidence and structure with almost no extra cognitive load
- Existing test, lint, and build baselines remain green

## Files Expected To Change

- `README.md`
- `package.json`
- `src/app/layout.tsx`
- `src/components/common/app-header.tsx`
- `src/components/home/hero-input.tsx`
- `src/components/home/learn-more-collapse.tsx`
- `src/components/result/result-experience.tsx`
- `src/components/result/result-hero.tsx`
- `src/components/result/future-path-tree.tsx`
- `vitest.setup.ts`
- new small component tests
- new repository metadata under `.github/`

## Non-Goals

- introducing cloud deployment recipes
- turning the app into a full SaaS
- redesigning the ask/answer pipeline
- broad refactoring of decision logic
