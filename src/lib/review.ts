import { formatDate, addDays, todayStr } from "./date-utils";

export const EBBINGHAUS_INTERVALS = [1, 2, 4, 7, 15, 30] as const;

export type ReviewItemType = "lesson" | "note";

export interface ReviewItem {
  id: string;
  type: ReviewItemType;
  targetId: string;
  title: string;
  moduleKey: string;
  firstStudied: number;
  lastReviewed: number;
  currentIntervalIndex: number;
  nextReviewDate: string;
  completed: boolean;
}

const REVIEW_KEY = "dc_review_items";
const STUDIED_KEY = "dc_studied_lessons";

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

export function getAllReviewItems(): ReviewItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(REVIEW_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveAllReviewItems(items: ReviewItem[]): void {
  localStorage.setItem(REVIEW_KEY, JSON.stringify(items));
}

function getStudiedLessons(): Record<string, number> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(STUDIED_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function setStudiedLessons(map: Record<string, number>): void {
  localStorage.setItem(STUDIED_KEY, JSON.stringify(map));
}

export function recordLessonStudy(
  lessonSlug: string,
  lessonTitle: string,
  moduleKey: string
): void {
  const studied = getStudiedLessons();
  if (studied[lessonSlug]) return;

  studied[lessonSlug] = Date.now();
  setStudiedLessons(studied);

  const now = new Date();
  const item: ReviewItem = {
    id: generateId(),
    type: "lesson",
    targetId: lessonSlug,
    title: lessonTitle,
    moduleKey,
    firstStudied: Date.now(),
    lastReviewed: Date.now(),
    currentIntervalIndex: 0,
    nextReviewDate: formatDate(addDays(now, EBBINGHAUS_INTERVALS[0])),
    completed: false,
  };

  const items = getAllReviewItems();
  items.push(item);
  saveAllReviewItems(items);
}

export function createNoteReview(
  noteId: string,
  noteTitle: string,
  moduleKey: string
): ReviewItem {
  const now = new Date();
  const item: ReviewItem = {
    id: generateId(),
    type: "note",
    targetId: noteId,
    title: noteTitle.length > 50 ? noteTitle.slice(0, 50) + "..." : noteTitle,
    moduleKey,
    firstStudied: Date.now(),
    lastReviewed: Date.now(),
    currentIntervalIndex: 0,
    nextReviewDate: formatDate(addDays(now, EBBINGHAUS_INTERVALS[0])),
    completed: false,
  };

  const items = getAllReviewItems();
  items.push(item);
  saveAllReviewItems(items);
  return item;
}

export function markReviewed(reviewItemId: string): ReviewItem | null {
  const items = getAllReviewItems();
  const index = items.findIndex((i) => i.id === reviewItemId);
  if (index === -1) return null;

  const item = items[index];
  const nextIndex = item.currentIntervalIndex + 1;

  if (nextIndex >= EBBINGHAUS_INTERVALS.length) {
    item.completed = true;
    item.lastReviewed = Date.now();
  } else {
    item.currentIntervalIndex = nextIndex;
    item.lastReviewed = Date.now();
    item.nextReviewDate = formatDate(
      addDays(new Date(), EBBINGHAUS_INTERVALS[nextIndex])
    );
  }

  items[index] = item;
  saveAllReviewItems(items);
  return item;
}

export function getDueReviewItems(): ReviewItem[] {
  const today = todayStr();
  return getAllReviewItems().filter(
    (item) => !item.completed && item.nextReviewDate <= today
  );
}

export function getDueCount(): number {
  return getDueReviewItems().length;
}

export function deleteReviewByTarget(targetId: string): void {
  const items = getAllReviewItems().filter((i) => i.targetId !== targetId);
  saveAllReviewItems(items);
}
