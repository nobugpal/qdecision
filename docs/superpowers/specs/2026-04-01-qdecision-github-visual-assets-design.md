# Qdecision GitHub Visual Assets Design

## Goal

Add the last missing visual layer for the Qdecision GitHub facade: a repository hero image, real README screenshots, and a social preview image that can also be used by the website metadata.

## Constraints

- Do not change the decision pipeline
- Do not add runtime dependencies
- Keep assets repo-native and maintainable
- Prefer deterministic assets over AI-generated bitmaps for branding surfaces

## Chosen Approach

### 1. Repository hero image

Create a hand-authored SVG banner under `docs/assets/` that visually communicates:

- local-first positioning
- the "question -> judgment -> future paths" flow
- the warm editorial tone already established in the UI

Reason:

- deterministic
- easy to revise
- ideal for README embedding

### 2. README screenshots

Capture two real product screenshots:

- home page
- result page

Reason:

- stronger credibility than mockups
- shows the repo is not just documented, but actually running

### 3. Social preview image

Create a dedicated OG-style image under `public/og/` and wire it into Next metadata.

Reason:

- improves link unfurl quality
- doubles as the asset to upload in GitHub repository Social Preview settings

## Deliverables

- `docs/assets/qdecision-github-hero.svg`
- `docs/assets/qdecision-home.png`
- `docs/assets/qdecision-result.png`
- `public/og/qdecision-social-preview.svg`
- README section updates to embed the assets
- metadata update to reference the social preview image

## Acceptance Criteria

- README starts with a strong visual instead of text only
- README includes at least two real screenshots
- repo contains a reusable social preview asset
- site metadata references the social preview image
- `npm run build` still passes
