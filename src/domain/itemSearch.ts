import type { TodayItem } from "../types";
import type { ReviewPlanItem } from "./ReviewService";
import { KIND_LABEL } from "./uiModel";

/** 把搜索词拆成小写 token；空白分隔的多个词按 AND 匹配。 */
export function normalizeSearchQuery(raw: string): string[] {
  return raw
    .toLocaleLowerCase()
    .trim()
    .split(/\s+/)
    .filter((token) => token.length > 0);
}

/** 全部 token 都能在同一条记录的可搜索文本里找到时命中。 */
export function matchesSearch(text: string, tokens: string[]): boolean {
  if (!tokens.length) return true;
  const haystack = text.toLocaleLowerCase();
  return tokens.every((token) => haystack.includes(token));
}

function todayItemText(item: TodayItem): string {
  return [
    item.title,
    item.path,
    item.detail,
    item.date ?? "",
    KIND_LABEL[item.kind] ?? "",
    item.task?.text ?? "",
    item.task?.due ?? "",
  ].join(" ");
}

function reviewPlanText(item: ReviewPlanItem): string {
  return [
    item.title,
    item.path,
    item.from ?? "首次",
    item.nextDate,
    `阶段 ${item.stage}`,
    `下一轮 ${item.nextStage}`,
    `间隔 ${item.interval} 天`,
  ].join(" ");
}

/** 待办页搜索：覆盖标题、任务正文、日期、路径与分组名。 */
export function filterTodayItems(items: TodayItem[], query: string): TodayItem[] {
  const tokens = normalizeSearchQuery(query);
  if (!tokens.length) return items;
  return items.filter((item) => matchesSearch(todayItemText(item), tokens));
}

/** 复习页到期清单搜索：复用待办条目的匹配口径。 */
export function filterReviewItems(items: TodayItem[], query: string): TodayItem[] {
  return filterTodayItems(items, query);
}

/** 复习页排期预览搜索：覆盖笔记名、路径、上次日期、下次日期与轮次。 */
export function filterReviewPlanItems(
  items: ReviewPlanItem[],
  query: string,
): ReviewPlanItem[] {
  const tokens = normalizeSearchQuery(query);
  if (!tokens.length) return items;
  return items.filter((item) => matchesSearch(reviewPlanText(item), tokens));
}
