import { describe, expect, it } from "vitest";

import { assessDecisionInput, assertDecisionInput } from "@/lib/decision/intake";

describe("decision intake guard", () => {
  it("rejects transcript and command-like input", () => {
    const assessment = assessDecisionInput(`会话记录:\nman!\n回复 bigone:\nHELLO\necho test\n{"action":"exec","command":"ls -al1"}`);

    expect(assessment.isDecisionLike).toBe(false);
    expect(assessment.reason).toContain("聊天记录");
    expect(assessment.example).toContain("bigone");
  });

  it("accepts a normal decision question", () => {
    const assessment = assessDecisionInput("我要不要继续这个合作，还是及时止损？");

    expect(assessment.isDecisionLike).toBe(true);
  });

  it("throws a validation error for invalid intake", () => {
    expect(() => assertDecisionInput("echo test\n{\"action\":\"exec\",\"command\":\"ls -al1\"}")).toThrow(/待决策的问题|聊天记录|命令回显/);
  });
});
