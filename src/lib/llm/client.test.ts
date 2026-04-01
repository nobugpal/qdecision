import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { chatWithOllama, chatWithOpenAI } from "@/lib/llm/client";

describe("llm client", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("disables thinking and reads assistant content from message.content", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          model: "glm-4.7-flash:latest",
          message: {
            role: "assistant",
            content: "{\"ok\": true}"
          },
          done_reason: "stop"
        }),
        {
          status: 200,
          headers: {
            "Content-Type": "application/json"
          }
        }
      )
    );

    const result = await chatWithOllama(
      [
        {
          role: "user",
          content: "返回合法 JSON"
        }
      ],
      "glm-4.7-flash:latest",
      {
        stage: "quick",
        numPredict: 200
      }
    );

    expect(result.content).toBe("{\"ok\": true}");
    expect(result.contentSource).toBe("message.content");

    const [, init] = vi.mocked(fetch).mock.calls[0] ?? [];
    const body = JSON.parse(String(init?.body));

    expect(body.think).toBe(false);
    expect(body.options.num_predict).toBe(200);
  });

  it("falls back to JSON found in thinking when content is empty", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          model: "qwen3.5:35b",
          message: {
            role: "assistant",
            content: "",
            thinking: "{\"ok\": true}"
          },
          done_reason: "stop"
        }),
        {
          status: 200,
          headers: {
            "Content-Type": "application/json"
          }
        }
      )
    );

    const result = await chatWithOllama(
      [
        {
          role: "user",
          content: "返回合法 JSON"
        }
      ],
      "qwen3.5:35b",
      {
        stage: "full"
      }
    );

    expect(result.content).toBe("{\"ok\": true}");
    expect(result.contentSource).toBe("message.thinking");
  });

  it("reads JSON content from OpenAI chat completions", async () => {
    vi.stubEnv("OPENAI_API_KEY", "test-key");

    vi.mocked(fetch).mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          model: "gpt-5-mini",
          choices: [
            {
              finish_reason: "stop",
              message: {
                content: "{\"ok\": true}"
              }
            }
          ]
        }),
        {
          status: 200,
          headers: {
            "Content-Type": "application/json"
          }
        }
      )
    );

    const result = await chatWithOpenAI(
      [
        {
          role: "user",
          content: "返回合法 JSON"
        }
      ],
      "gpt-5-mini",
      {
        stage: "quick",
        numPredict: 300
      }
    );

    expect(result.content).toBe("{\"ok\": true}");
    expect(result.contentSource).toBe("message.content");

    const [, init] = vi.mocked(fetch).mock.calls[0] ?? [];
    const body = JSON.parse(String(init?.body));

    expect(body.response_format.type).toBe("json_object");
    expect(body.max_completion_tokens).toBe(300);
    expect(init?.headers).toMatchObject({
      Authorization: "Bearer test-key"
    });
  });
});
