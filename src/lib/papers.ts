// Server-only: uses fs/path - only import in server components
import fs from "fs";
import path from "path";
import matter from "gray-matter";
import { PaperMeta, PAPER_CATEGORIES } from "./papers-config";

export type { PaperMeta };
export { PAPER_CATEGORIES };

export interface Paper extends PaperMeta {
  content: string;
}

const papersDir = path.join(process.cwd(), "content/papers");

function ensureDir() {
  if (!fs.existsSync(papersDir)) {
    fs.mkdirSync(papersDir, { recursive: true });
  }
}

export function getAllPapers(): PaperMeta[] {
  ensureDir();
  const files = fs
    .readdirSync(papersDir)
    .filter((f) => f.endsWith(".md") && !f.startsWith("._"))
    .sort();

  return files.map((filename, index) => {
    const slug = filename.replace(/\.md$/, "");
    const raw = fs.readFileSync(path.join(papersDir, filename), "utf-8");
    const { data } = matter(raw);

    const category = (data.category as string) || "foundation";
    const catConf = PAPER_CATEGORIES[category] || PAPER_CATEGORIES.foundation;

    return {
      slug,
      title: (data.title as string) || slug,
      authors: (data.authors as string) || "",
      year: (data.year as number) || 2023,
      category,
      categoryTitle: catConf.title,
      categoryColor: catConf.color,
      importance: (data.importance as PaperMeta["importance"]) || "recommended",
      oneLiner: (data.oneLiner as string) || "",
      filename,
      order: index,
    };
  });
}

export function getPaperBySlug(slug: string): Paper | null {
  ensureDir();
  const filename = `${slug}.md`;
  const filePath = path.join(papersDir, filename);
  if (!fs.existsSync(filePath)) return null;

  const raw = fs.readFileSync(filePath, "utf-8");
  const { data, content } = matter(raw);

  const category = (data.category as string) || "foundation";
  const catConf = PAPER_CATEGORIES[category] || PAPER_CATEGORIES.foundation;

  return {
    slug,
    title: (data.title as string) || slug,
    authors: (data.authors as string) || "",
    year: (data.year as number) || 2023,
    category,
    categoryTitle: catConf.title,
    categoryColor: catConf.color,
    importance: (data.importance as PaperMeta["importance"]) || "recommended",
    oneLiner: (data.oneLiner as string) || "",
    filename,
    order: 0,
    content,
  };
}

export function getPapersByCategory(): Record<string, PaperMeta[]> {
  const papers = getAllPapers();
  const grouped: Record<string, PaperMeta[]> = {};
  for (const paper of papers) {
    if (!grouped[paper.category]) grouped[paper.category] = [];
    grouped[paper.category].push(paper);
  }
  return grouped;
}

export function getAllPaperSlugs(): string[] {
  ensureDir();
  return fs
    .readdirSync(papersDir)
    .filter((f) => f.endsWith(".md") && !f.startsWith("._"))
    .map((f) => f.replace(/\.md$/, ""));
}
