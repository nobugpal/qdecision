import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ResultHero } from "@/components/result/result-hero";

describe("ResultHero", () => {
  it("renders compact decision metadata when provided", () => {
    render(
      <ResultHero
        title="先试运行，再决定是否离职"
        summary="你现在更需要一个可逆试验。"
        tags={["职业决策", "中等紧迫"]}
        stanceLabel="先试运行"
        confidence={0.81}
        nextStep="把试运行周期和退出条件写下来。"
      />
    );

    expect(screen.getByText("当前倾向")).toBeInTheDocument();
    expect(screen.getByText("81%")).toBeInTheDocument();
    expect(screen.getByText("24h 动作")).toBeInTheDocument();
    expect(screen.getByText("把试运行周期和退出条件写下来。")).toBeInTheDocument();
  });
});
