export type NoteSourceType = "ai-message" | "ai-conversation" | "text-selection" | "manual";

export interface Note {
  id: string;
  content: string;
  lessonSlug: string;
  lessonTitle: string;
  moduleKey: string;
  sourceType: NoteSourceType;
  tags: string[];
  createdAt: number;
  updatedAt: number;
}

const STORAGE_KEY = "dc_notes";

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

export function getAllNotes(): Note[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveAll(notes: Note[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
}

export function saveNote(note: Omit<Note, "id" | "createdAt" | "updatedAt">): Note {
  const notes = getAllNotes();
  const newNote: Note = {
    ...note,
    id: generateId(),
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
  notes.unshift(newNote);
  saveAll(notes);
  return newNote;
}

export function updateNote(id: string, updates: Partial<Pick<Note, "content" | "tags">>): Note | null {
  const notes = getAllNotes();
  const index = notes.findIndex((n) => n.id === id);
  if (index === -1) return null;
  notes[index] = { ...notes[index], ...updates, updatedAt: Date.now() };
  saveAll(notes);
  return notes[index];
}

export function deleteNote(id: string): boolean {
  const notes = getAllNotes();
  const filtered = notes.filter((n) => n.id !== id);
  if (filtered.length === notes.length) return false;
  saveAll(filtered);
  return true;
}

export function searchNotes(query: string): Note[] {
  const lower = query.toLowerCase();
  return getAllNotes().filter(
    (n) =>
      n.content.toLowerCase().includes(lower) ||
      n.tags.some((t) => t.toLowerCase().includes(lower)) ||
      n.lessonTitle.toLowerCase().includes(lower)
  );
}
