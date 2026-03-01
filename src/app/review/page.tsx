import { getAllLessons } from "@/lib/content";
import AppShell from "@/components/layout/AppShell";
import ReviewPageClient from "./ReviewPageClient";

export default function ReviewPage() {
  const allLessons = getAllLessons();
  return (
    <AppShell lessons={allLessons} lessonTitle="复习计划" moduleTitle="艾宾浩斯复习">
      <ReviewPageClient />
    </AppShell>
  );
}
