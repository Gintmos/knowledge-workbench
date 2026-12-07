import type { NoteRecord } from "../types";

const ROOT_LABEL = "（库根目录）";

/** Obsidian wiki 链接里的特殊字符转义，保证路径可被正确解析。 */
function wikiTarget(path: string): string {
  return path.replace(/\.md$/, "").replace(/\|/g, "\\|");
}

function safeLine(text: string): string {
  return text.replace(/\s+/g, " ").replace(/[[\]]/g, "").trim();
}

function folderOf(path: string): string {
  const normalized = path.replace(/\\/g, "/").replace(/^\.\//, "");
  const parts = normalized.split("/");
  parts.pop();
  return parts.length ? parts.join("/") : ROOT_LABEL;
}

interface FolderNode {
  /** 该层直接持有的笔记数；子目录另有自己的 count。 */
  count: number;
  children: Map<string, FolderNode>;
}

function newFolderNode(): FolderNode {
  return { count: 0, children: new Map() };
}

function subtreeCount(node: FolderNode): number {
  let total = node.count;
  for (const child of node.children.values()) total += subtreeCount(child);
  return total;
}

function compareKeys(a: string, b: string): number {
  if (a === ROOT_LABEL) return -1;
  if (b === ROOT_LABEL) return 1;
  return a < b ? -1 : a > b ? 1 : 0;
}

function appendTree(lines: string[], node: FolderNode, depth: number): void {
  const indent = "  ".repeat(depth);
  const entries = [...node.children.entries()].sort(([a], [b]) =>
    compareKeys(a, b),
  );
  for (const [name, child] of entries) {
    lines.push(
      `${indent}- ${safeLine(name)}/（${subtreeCount(child)} 篇）`,
    );
    appendTree(lines, child, depth + 1);
  }
  // 根目录下的散笔记单独列出；子目录的本层笔记已计入上方文件夹行的总数。
  if (node.count && depth === 0) {
    lines.push(`${indent}- ${ROOT_LABEL}（${node.count} 篇）`);
  }
}

/**
 * 生成「笔记目录」Markdown：先展示文件夹与子目录结构，再按完整文件夹路径分组。
 * 每条含标题（wiki 链接直达原文）、标签、日期字段与规则摘要。
 * 纯函数、零依赖，可在 node 单测里直接断言。
 */
export function renderCatalog(
  notes: NoteRecord[],
  generatedAt = new Date(),
): string {
  const groups = new Map<string, NoteRecord[]>();
  const tree = newFolderNode();
  for (const note of notes) {
    const folder = folderOf(note.path);
    const list = groups.get(folder) ?? [];
    list.push(note);
    groups.set(folder, list);

    if (folder === ROOT_LABEL) {
      tree.count += 1;
    } else {
      let node = tree;
      for (const segment of folder.split("/")) {
        let child = node.children.get(segment);
        if (!child) {
          child = newFolderNode();
          node.children.set(segment, child);
        }
        node = child;
      }
      node.count += 1;
    }
  }
  const keys = [...groups.keys()].sort(compareKeys);

  const lines: string[] = [
    "# 笔记目录",
    "",
    `> 由知识管理工作台生成于 ${generatedAt.toISOString().slice(0, 16).replace("T", " ")} UTC · 共 ${notes.length} 篇 · 按文件夹分组（含子目录）`,
    ">",
    "> 本文件是可重建的派生目录；点标题可在 Obsidian 内打开原文。",
    "",
  ];

  if (!notes.length) {
    lines.push("尚无已索引的笔记。");
    return `${lines.join("\n")}\n`;
  }

  lines.push("## 文件夹结构", "");
  appendTree(lines, tree, 0);
  lines.push("");

  for (const key of keys) {
    const list = groups.get(key) ?? [];
    lines.push(`## ${safeLine(key)}（${list.length} 篇）`, "");
    list.sort((a, b) =>
      a.title < b.title ? -1 : a.title > b.title ? 1 : 0,
    );
    for (const note of list) {
      const title = safeLine(note.title) || note.path;
      lines.push(`- [[${wikiTarget(note.path)}\\|${title}]]`);
      const tags = note.tags.length ? note.tags.map((t) => `#${t}`).join(" ") : "—";
      const dates: string[] = [];
      if (note.due) dates.push(`到期 ${note.due}`);
      if (note.review) dates.push(`复习 ${note.review}`);
      if (note.updated) dates.push(`更新 ${note.updated}`);
      lines.push(`  - 标签：${tags}`);
      lines.push(`  - 日期：${dates.length ? dates.join(" · ") : "—"}`);
      if (note.summary) lines.push(`  - 摘要：${safeLine(note.summary)}`);
    }
    lines.push("");
  }
  return `${lines.join("\n")}\n`;
}
