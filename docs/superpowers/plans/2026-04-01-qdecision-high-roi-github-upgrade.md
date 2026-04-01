# Qdecision High-ROI GitHub Upgrade Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Upgrade Qdecision into a polished, high-signal GitHub project with minimal code churn and no new subsystems.

**Architecture:** Keep the current decision pipeline intact. Improve project quality through a lightweight repository trust layer, better onboarding ergonomics, and a small number of presentation upgrades in the most visible UI surfaces.

**Tech Stack:** Next.js App Router, TypeScript, Tailwind CSS, Prisma, Vitest, Playwright, GitHub Actions

---

### Task 1: Add tests for the new visible UI behaviors

**Files:**
- Create: `src/components/home/value-props.test.tsx`
- Create: `src/components/result/result-hero.test.tsx`
- Modify: `vitest.setup.ts`

- [ ] **Step 1: Write failing component tests**
- [ ] **Step 2: Run the targeted tests and confirm failure**
- [ ] **Step 3: Add only the minimum test setup needed**

### Task 2: Implement the high-ROI UI polish

**Files:**
- Create: `src/components/home/value-props.tsx`
- Modify: `src/components/home/hero-input.tsx`
- Modify: `src/components/home/learn-more-collapse.tsx`
- Modify: `src/components/common/app-header.tsx`
- Modify: `src/components/result/result-hero.tsx`
- Modify: `src/components/result/result-experience.tsx`
- Modify: `src/components/result/future-path-tree.tsx`
- Modify: `src/app/layout.tsx`

- [ ] **Step 1: Add the home credibility/value strip**
- [ ] **Step 2: Enrich the result hero with compact decision metadata**
- [ ] **Step 3: Slightly strengthen the future-path emphasis**
- [ ] **Step 4: Tighten metadata and top-level copy**
- [ ] **Step 5: Run the new targeted tests**

### Task 3: Add repository trust and onboarding upgrades

**Files:**
- Modify: `README.md`
- Modify: `package.json`
- Create: `.editorconfig`
- Create: `.nvmrc`
- Create: `LICENSE`
- Create: `CONTRIBUTING.md`
- Create: `.github/workflows/ci.yml`
- Create: `.github/ISSUE_TEMPLATE/bug_report.yml`
- Create: `.github/ISSUE_TEMPLATE/feature_request.yml`
- Create: `.github/pull_request_template.md`

- [ ] **Step 1: Add repo metadata and contribution scaffolding**
- [ ] **Step 2: Add CI and unified validation scripts**
- [ ] **Step 3: Rewrite README for clarity, speed, and stronger positioning**

### Task 4: Verify the upgraded project

**Files:**
- No source changes expected unless fixes are required

- [ ] **Step 1: Run `npm run lint`**
- [ ] **Step 2: Run `npm run test`**
- [ ] **Step 3: Run `npm run build`**
- [ ] **Step 4: Run targeted `npm run test:e2e` if environment supports Playwright browsers**
- [ ] **Step 5: Summarize results and remaining gaps**
