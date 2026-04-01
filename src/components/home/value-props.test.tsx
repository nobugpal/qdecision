import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ValueProps } from "@/components/home/value-props";

describe("ValueProps", () => {
  it("renders the three high-signal product promises", () => {
    render(<ValueProps />);

    expect(screen.getByText("2-4 个关键问题")).toBeInTheDocument();
    expect(screen.getByText("双阶段判断")).toBeInTheDocument();
    expect(screen.getByText("本地优先")).toBeInTheDocument();
    expect(screen.getByText(/支持 Ollama \/ OpenAI 切换/)).toBeInTheDocument();
  });
});
