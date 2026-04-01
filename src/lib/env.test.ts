import { afterEach, describe, expect, it, vi } from "vitest";

import { getAppConfig } from "@/lib/env";

describe("getAppConfig", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("disables prompt logging by default", () => {
    delete process.env.QDECISION_LOG_PROMPTS;

    expect(getAppConfig().logPrompts).toBe(false);
  });
});
