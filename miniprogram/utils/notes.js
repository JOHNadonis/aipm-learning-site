// 笔记管理 - 使用 wx.getStorageSync / wx.setStorageSync

const STORAGE_KEY = 'dc_notes';

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function getAllNotes() {
  try {
    return wx.getStorageSync(STORAGE_KEY) || [];
  } catch (e) {
    return [];
  }
}

function saveAll(notes) {
  wx.setStorageSync(STORAGE_KEY, notes);
}

function saveNote(note) {
  const notes = getAllNotes();
  const newNote = {
    ...note,
    id: generateId(),
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
  notes.unshift(newNote);
  saveAll(notes);
  return newNote;
}

function updateNote(id, updates) {
  const notes = getAllNotes();
  const index = notes.findIndex(n => n.id === id);
  if (index === -1) return null;
  notes[index] = { ...notes[index], ...updates, updatedAt: Date.now() };
  saveAll(notes);
  return notes[index];
}

function deleteNote(id) {
  const notes = getAllNotes();
  const filtered = notes.filter(n => n.id !== id);
  if (filtered.length === notes.length) return false;
  saveAll(filtered);
  return true;
}

function searchNotes(query) {
  const lower = query.toLowerCase();
  return getAllNotes().filter(n =>
    n.content.toLowerCase().includes(lower) ||
    (n.tags || []).some(t => t.toLowerCase().includes(lower)) ||
    n.lessonTitle.toLowerCase().includes(lower)
  );
}

module.exports = { getAllNotes, saveNote, updateNote, deleteNote, searchNotes };
