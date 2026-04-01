# Qdecision GitHub Visual Assets Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add repository-grade visual assets that lift the GitHub facade into a stronger flagship presentation.

**Architecture:** Use deterministic SVG assets for the hero banner and social preview, then capture real screenshots from the running app for credibility. Keep all assets local to the repo and reference them directly from README and Next metadata.

**Tech Stack:** SVG, Next.js metadata, Playwright screenshots, Markdown

---

### Task 1: Create visual asset containers

**Files:**
- Create: `docs/assets/qdecision-github-hero.svg`
- Create: `public/og/qdecision-social-preview.svg`

- [ ] **Step 1: Draft the hero banner SVG**
- [ ] **Step 2: Draft the social preview SVG**
- [ ] **Step 3: Verify both files render correctly**

### Task 2: Capture real screenshots

**Files:**
- Create: `docs/assets/qdecision-home.png`
- Create: `docs/assets/qdecision-result.png`

- [ ] **Step 1: Start the app locally**
- [ ] **Step 2: Capture the home page screenshot**
- [ ] **Step 3: Capture a mocked full-result screenshot**
- [ ] **Step 4: Save optimized PNGs under `docs/assets/`**

### Task 3: Integrate the assets

**Files:**
- Modify: `README.md`
- Modify: `src/app/layout.tsx`

- [ ] **Step 1: Embed the hero image near the top of README**
- [ ] **Step 2: Add a screenshot section to README**
- [ ] **Step 3: Wire the OG asset into metadata**
- [ ] **Step 4: Run `npm run build` to confirm metadata integration**
