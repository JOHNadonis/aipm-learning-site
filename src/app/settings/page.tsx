import { getAllLessons } from "@/lib/content";
import AppShell from "@/components/layout/AppShell";
import SettingsForm from "./SettingsForm";

export default function SettingsPage() {
  const allLessons = getAllLessons();

  return (
    <AppShell lessons={allLessons} lessonTitle="设置" moduleTitle="AI 助手配置">
      <SettingsForm />
    </AppShell>
  );
}
