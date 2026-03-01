// Server-only: uses fs/path - only import in server components
import fs from "fs";
import path from "path";
import matter from "gray-matter";
import { LessonMeta, MODULE_CONFIG } from "./content-config";

export type { LessonMeta };
export { MODULE_CONFIG };

export interface Lesson extends LessonMeta {
  content: string;
}

const contentDir = path.join(process.cwd(), "content");

function extractTitleFromContent(content: string, filename: string): string {
  const h1Match = content.match(/^#\s+(.+)$/m);
  if (h1Match) return h1Match[1].trim();
  return filename.replace(/^M\d+-\d+-/, "").replace(/\.md$/, "").replace(/-/g, " ");
}

export function getAllLessons(): LessonMeta[] {
  const files = fs.readdirSync(contentDir).filter((f) => f.endsWith(".md") && !f.startsWith("._")).sort();
  return files.map((filename, index) => {
    const slug = filename.replace(/\.md$/, "");
    const moduleKey = slug.match(/^(M\d+)/)?.[1] || "M1";
    const moduleConf = MODULE_CONFIG[moduleKey] || MODULE_CONFIG.M1;
    const raw = fs.readFileSync(path.join(contentDir, filename), "utf-8");
    const { data, content } = matter(raw);
    const title = (data.title as string) || extractTitleFromContent(content, filename);
    return {
      slug, title, module: moduleKey,
      moduleTitle: moduleConf.title, moduleColor: moduleConf.color,
      order: index, filename,
    };
  });
}

export function getLessonBySlug(slug: string): Lesson | null {
  const filename = `${slug}.md`;
  const filePath = path.join(contentDir, filename);
  if (!fs.existsSync(filePath)) return null;
  const raw = fs.readFileSync(filePath, "utf-8");
  const { data, content } = matter(raw);
  const moduleKey = slug.match(/^(M\d+)/)?.[1] || "M1";
  const moduleConf = MODULE_CONFIG[moduleKey] || MODULE_CONFIG.M1;
  const title = (data.title as string) || extractTitleFromContent(content, filename);
  return {
    slug, title, module: moduleKey,
    moduleTitle: moduleConf.title, moduleColor: moduleConf.color,
    order: 0, filename, content,
  };
}

export function getLessonsByModule(): Record<string, LessonMeta[]> {
  const lessons = getAllLessons();
  const grouped: Record<string, LessonMeta[]> = {};
  for (const lesson of lessons) {
    if (!grouped[lesson.module]) grouped[lesson.module] = [];
    grouped[lesson.module].push(lesson);
  }
  return grouped;
}

export function getAllSlugs(): string[] {
  return fs
    .readdirSync(contentDir)
    .filter((f) => f.endsWith(".md") && !f.startsWith("._"))
    .map((f) => f.replace(/\.md$/, ""));
}
