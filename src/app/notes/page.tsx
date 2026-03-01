import { getAllLessons } from "@/lib/content";
import AppShell from "@/components/layout/AppShell";
import NotesPageClient from "./NotesPageClient";

export default function NotesPage() {
  const allLessons = getAllLessons();
  return (
    <AppShell lessons={allLessons} lessonTitle="我的笔记" moduleTitle="学习笔记">
      <NotesPageClient />
    </AppShell>
  );
}
