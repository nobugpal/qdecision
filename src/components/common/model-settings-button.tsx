"use client";

import { LoaderCircle, SlidersHorizontal } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { fetchJson } from "@/lib/http";
import { readModelPreferences, writeModelPreferences } from "@/lib/model-preferences";
import { cn } from "@/lib/utils";
import type { LlmOptionsResponse, LlmProviderOption } from "@/types/api";
import type { DecisionLlmConfig, LlmProvider } from "@/types/decision";

function getProviderOption(options: LlmProviderOption[], provider: LlmProvider) {
  return options.find((item) => item.provider === provider);
}

function resolveInitialSelection(payload: LlmOptionsResponse) {
  const stored = readModelPreferences();
  const storedProvider = stored ? getProviderOption(payload.providers, stored.provider) : null;

  if (stored && storedProvider?.configured) {
    return stored;
  }

  return payload.defaultConfig;
}

type ModelSettingsButtonProps = {
  compact?: boolean;
};

export function ModelSettingsButton({ compact = false }: ModelSettingsButtonProps) {
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const [open, setOpen] = useState(false);
  const [options, setOptions] = useState<LlmOptionsResponse | null>(null);
  const [draft, setDraft] = useState<DecisionLlmConfig | null>(null);
  const [saved, setSaved] = useState<DecisionLlmConfig | null>(() => readModelPreferences());
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [panelPosition, setPanelPosition] = useState<{
    top: number;
    left: number;
    width: number;
  }>({
    top: 72,
    left: 16,
    width: 420
  });

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open || options) {
      return;
    }

    let cancelled = false;

    const load = async () => {
      setIsLoading(true);
      setError(null);

      try {
        const payload = await fetchJson<LlmOptionsResponse>("/api/llm/options", {
          cache: "no-store"
        });

        if (cancelled) {
          return;
        }

        const initial = resolveInitialSelection(payload);
        setOptions(payload);
        setDraft(initial);
        setSaved(initial);
      } catch (nextError) {
        if (!cancelled) {
          setError(nextError instanceof Error ? nextError.message : "模型设置加载失败");
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    void load();

    return () => {
      cancelled = true;
    };
  }, [open, options]);

  useEffect(() => {
    if (!open || !mounted) {
      return;
    }

    const updatePosition = () => {
      const button = buttonRef.current;
      if (!button) {
        return;
      }

      const rect = button.getBoundingClientRect();
      const width = Math.min(420, window.innerWidth - 24);
      const left = Math.min(Math.max(12, rect.right - width), window.innerWidth - width - 12);
      const panelHeight = panelRef.current?.offsetHeight ?? 0;
      const roomBelow = window.innerHeight - rect.bottom - 12;
      const top =
        panelHeight > 0 && roomBelow < panelHeight
          ? Math.max(12, rect.top - panelHeight - 12)
          : rect.bottom + 12;

      setPanelPosition({
        top,
        left,
        width
      });
    };

    updatePosition();
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);

    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [draft, error, isLoading, mounted, open, options]);

  useEffect(() => {
    if (!open) {
      return;
    }

    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node;

      if (buttonRef.current?.contains(target) || panelRef.current?.contains(target)) {
        return;
      }

      setOpen(false);
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  const providerOption = useMemo(() => {
    if (!options || !draft) {
      return null;
    }

    return getProviderOption(options.providers, draft.provider) ?? null;
  }, [draft, options]);

  const summary = saved ? `${saved.provider === "openai" ? "OpenAI GPT" : "Ollama"} · ${saved.fastModel}` : "模型";

  const applyProvider = (provider: LlmProvider) => {
    if (!options) {
      return;
    }

    const nextProvider = getProviderOption(options.providers, provider);
    if (!nextProvider?.configured) {
      return;
    }

    setDraft({
      provider,
      fastModel: nextProvider.fastModel,
      deepModel: nextProvider.deepModel
    });
  };

  const applyDraft = () => {
    if (!draft) {
      return;
    }

    writeModelPreferences(draft);
    setSaved(draft);
    setOpen(false);
  };

  return (
    <div className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((current) => !current)}
        className={cn(
          "inline-flex items-center gap-2 rounded-full bg-white/80 px-4 py-2 text-sm font-semibold text-ink transition hover:-translate-y-0.5",
          compact ? "px-3" : ""
        )}
      >
        <SlidersHorizontal className="h-4 w-4" />
        {!compact ? <span className="hidden md:inline">{summary}</span> : null}
        <span className={compact ? "" : "md:hidden"}>模型</span>
      </button>

      {mounted && open
        ? createPortal(
            <div className="fixed inset-0 z-[220]">
              <div className="absolute inset-0 bg-transparent" />
              <div
                ref={panelRef}
                style={{
                  top: panelPosition.top,
                  left: panelPosition.left,
                  width: panelPosition.width
                }}
                className="absolute max-h-[min(72vh,680px)] overflow-y-auto rounded-[28px] border border-black/8 bg-[#fffaf2] p-5 shadow-panel"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="eyebrow">Model Settings</div>
                    <h3 className="mt-2 text-xl font-semibold text-ink">切换模型提供方与快 / 深模型</h3>
                    <p className="mt-2 text-sm leading-7 text-ink/68">这里只影响之后新开始的推演，不会中途改写已经存在的 session。</p>
                  </div>
                  <button type="button" onClick={() => setOpen(false)} className="text-sm font-semibold text-ink/52">
                    关闭
                  </button>
                </div>

                {isLoading ? (
                  <div className="mt-6 flex items-center gap-3 rounded-[22px] bg-white/80 px-4 py-4 text-sm text-ink/68">
                    <LoaderCircle className="h-4 w-4 animate-spin" />
                    正在加载模型选项
                  </div>
                ) : error ? (
                  <div className="mt-6 rounded-[22px] bg-[#fff1e4] px-4 py-4 text-sm leading-7 text-ember">{error}</div>
                ) : options && draft && providerOption ? (
                  <div className="mt-6 space-y-5">
                    <label className="block">
                      <div className="text-sm font-semibold text-ink">Provider</div>
                      <select
                        value={draft.provider}
                        onChange={(event) => applyProvider(event.target.value as LlmProvider)}
                        className="mt-2 w-full rounded-[20px] border border-black/8 bg-white px-4 py-3 text-sm text-ink"
                      >
                        {options.providers.map((item) => (
                          <option key={item.provider} value={item.provider} disabled={!item.configured}>
                            {item.label}
                            {!item.configured ? " · 未配置" : !item.available ? " · 当前不可用" : ""}
                          </option>
                        ))}
                      </select>
                      {providerOption.reason ? <p className="mt-2 text-xs leading-6 text-ember">{providerOption.reason}</p> : null}
                    </label>

                    <label className="block">
                      <div className="text-sm font-semibold text-ink">快速模型</div>
                      <select
                        value={draft.fastModel}
                        onChange={(event) => setDraft({ ...draft, fastModel: event.target.value })}
                        className="mt-2 w-full rounded-[20px] border border-black/8 bg-white px-4 py-3 text-sm text-ink"
                      >
                        {providerOption.models.map((item) => (
                          <option key={`${providerOption.provider}-fast-${item}`} value={item}>
                            {item}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="block">
                      <div className="text-sm font-semibold text-ink">深度模型</div>
                      <select
                        value={draft.deepModel}
                        onChange={(event) => setDraft({ ...draft, deepModel: event.target.value })}
                        className="mt-2 w-full rounded-[20px] border border-black/8 bg-white px-4 py-3 text-sm text-ink"
                      >
                        {providerOption.models.map((item) => (
                          <option key={`${providerOption.provider}-deep-${item}`} value={item}>
                            {item}
                          </option>
                        ))}
                      </select>
                    </label>

                    <div className="rounded-[22px] bg-white/84 px-4 py-4 text-sm leading-7 text-ink/68">
                      当前保存：<span className="font-semibold text-ink">{summary}</span>
                    </div>

                    <div className="flex justify-end gap-3">
                      <button type="button" onClick={() => setOpen(false)} className="button-secondary">
                        取消
                      </button>
                      <button type="button" onClick={applyDraft} className="button-primary">
                        保存并应用
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>
            </div>,
            document.body
          )
        : null}
    </div>
  );
}
