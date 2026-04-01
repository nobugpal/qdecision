const START_DRAFT_KEY = "qdecision.pending_start";

export type StartDraft = {
  rawText: string;
  createdAt: string;
};

function getStorage() {
  if (typeof window === "undefined") {
    return null;
  }

  return window.sessionStorage;
}

export function readStartDraft() {
  const storage = getStorage();
  if (!storage) {
    return null;
  }

  const raw = storage.getItem(START_DRAFT_KEY);
  if (!raw) {
    return null;
  }

  try {
    const parsed = JSON.parse(raw) as StartDraft;
    if (!parsed.rawText?.trim()) {
      storage.removeItem(START_DRAFT_KEY);
      return null;
    }

    return parsed;
  } catch {
    storage.removeItem(START_DRAFT_KEY);
    return null;
  }
}

export function writeStartDraft(rawText: string) {
  const storage = getStorage();
  if (!storage) {
    return;
  }

  storage.setItem(
    START_DRAFT_KEY,
    JSON.stringify({
      rawText,
      createdAt: new Date().toISOString()
    } satisfies StartDraft)
  );
}

export function clearStartDraft() {
  const storage = getStorage();
  storage?.removeItem(START_DRAFT_KEY);
}
