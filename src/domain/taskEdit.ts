import type { TaskRef } from "../types";
import { cleanText, parseEvery } from "./taskParse";

/**
 * 1.1.0：弹窗内编辑单条任务安排。
 * 纯函数层，不 import obsidian：只改目标任务行上的 @due / @every 行内标记，
 * 其余正文、frontmatter 与其它任务行一概不动。行内标记优先级最高，可覆盖
 * frontmatter 推断与中文周期词。
 */

export interface TaskSchedulePatch {
  /**
   * yyyy-mm-dd。空串表示清除一次性完成日期；undefined 表示保留原值。
   */
  due?: string;
  /**
   * 循环规则，如 7d / weekly / 每月；空串表示清除循环；undefined 表示保留原值。
   */
  every?: string;
}

const TASK_LINE = /^(\s*[-*+]\s+\[)([ xX])(\]\s+)(.*)$/;
const DUE_MARK = /@due\s*[（(][^)）]*[)）]/gi;
const EVERY_MARK = /@every\s*[（(][^)）]*[)）]/gi;
const DUE_VALUE = /@due\s*[（(]([^)）]*)[)）]/i;
const EVERY_VALUE = /@every\s*[（(]([^)）]*)[)）]/i;

/** 严格 yyyy-mm-dd 校验（拒绝 2026-02-30、补零错误与任何非日期文本）。 */
function parseIsoDate(value: string): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }
  return `${match[1]}-${match[2]}-${match[3]}`;
}

/**
 * 生成修改后的全文；任何校验失败返回 null，真正无变化返回原文。
 * expectedText 用于防行号漂移：目标行的可读任务文本必须与条目一致。
 */
export function editTaskSchedule(
  text: string,
  line: number,
  patch: TaskSchedulePatch,
  expectedText?: string,
): string | null {
  if (!Number.isInteger(line) || line < 0) return null;
  const lines = text.split(/\r?\n/);
  if (line >= lines.length) return null;
  const match = TASK_LINE.exec(lines[line]);
  if (!match || match[2].toLowerCase() === "x") return null;

  const raw = match[4] ?? "";
  if (expectedText !== undefined && cleanText(raw) !== expectedText) return null;

  const dueRaw =
    patch.due === undefined
      ? (DUE_VALUE.exec(raw)?.[1] ?? null)
      : patch.due.trim() || null;
  const everyRaw =
    patch.every === undefined
      ? (EVERY_VALUE.exec(raw)?.[1] ?? null)
      : patch.every.trim() || null;

  let due: string | null = null;
  if (dueRaw !== null) {
    due = parseIsoDate(dueRaw);
    if (!due) return null;
  }
  if (everyRaw !== null && parseEvery(everyRaw) === null) return null;

  const base = raw
    .replace(DUE_MARK, "")
    .replace(EVERY_MARK, "")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
  if (!base) return null;

  let description = base;
  if (due) description += ` @due(${due})`;
  if (everyRaw !== null) description += ` @every(${everyRaw})`;

  const updated = `${match[1]}${match[2]}${match[3]}${description}`;
  if (updated === lines[line]) return text;
  lines[line] = updated;
  return lines.join("\n");
}

/** 供界面回显：当前任务安排是否来自行内标记（优先级最高）。 */
export function isInlineSchedule(ref: TaskRef | undefined): boolean {
  return Boolean(ref && (ref.source === "due" || ref.source === "every"));
}
