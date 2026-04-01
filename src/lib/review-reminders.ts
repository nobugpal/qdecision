import type { ReviewReminderRecord } from "@/types/api";

const STORAGE_KEY = "qdecision.review.reminders";

function readRecords() {
  if (typeof window === "undefined") {
    return [] as ReviewReminderRecord[];
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return [];
    }

    const parsed = JSON.parse(raw) as ReviewReminderRecord[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeRecords(records: ReviewReminderRecord[]) {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
}

export function listReviewReminders() {
  return readRecords();
}

export function hasReviewReminder(sessionId: string) {
  return readRecords().some((item) => item.sessionId === sessionId);
}

export function saveReviewReminder(record: ReviewReminderRecord) {
  const records = readRecords();
  const next = [...records.filter((item) => item.sessionId !== record.sessionId), record];
  writeRecords(next);
}
