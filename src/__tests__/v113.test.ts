/**
 * 1.1.0 增量防回归：待办 / 复习搜索、设置页精简、.ics 与目录导出。
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import {
  filterReviewItems,
  filterReviewPlanItems,
  filterTodayItems,
  normalizeSearchQuery,
} from "../domain/itemSearch";
import type { ReviewPlanItem } from "../domain/ReviewService";
import type { TaskRef, TodayItem } from "../types";

const source = (relative: string): string =>
  readFileSync(join(process.cwd(), relative), "utf8");

const ref = (text: string, due: string | null = null): TaskRef => ({
  text,
  due,
  periodDays: null,
  source: "due",
  line: 7,
});

const item = (
  path: string,
  title: string,
  kind: TodayItem["kind"],
  detail = "",
  date: string | null = null,
  task?: TaskRef,
): TodayItem => ({
  path,
  title,
  kind,
  detail,
  date,
  days: 0,
  task,
});

const TODAY_ITEMS: TodayItem[] = [
  item("项目/甲/权力与安排.md", "权力与安排", "todo", "科特的组织理论", "2026-12-07", ref("整理权力结构")),
  item("项目/乙/周会.md", "周会记录", "followup", "每周复盘", "2026-12-08", ref("准备周会", "2026-12-08")),
  item("阅读/认知.md", "认知笔记", "overdue", "延期两天", "2026-12-05"),
  item("项目/甲/复习卡.md", "复习卡", "review", "到期复习", "2026-12-07"),
];

test("1.1.0 10 · 搜索词归一化与多词 AND 匹配", () => {
  assert.deepEqual(normalizeSearchQuery("  科特   权力  "), ["科特", "权力"]);
  assert.deepEqual(normalizeSearchQuery("   "), []);
  assert.equal(filterTodayItems(TODAY_ITEMS, "").length, TODAY_ITEMS.length);
  assert.deepEqual(
    filterTodayItems(TODAY_ITEMS, "权力 科特").map((entry) => entry.title),
    ["权力与安排"],
  );
  assert.equal(filterTodayItems(TODAY_ITEMS, "权力 不存在").length, 0);
});

test("1.1.0 11 · 待办搜索覆盖正文、日期、路径与分组名，且不泄漏复习项", () => {
  assert.deepEqual(
    filterTodayItems(TODAY_ITEMS, "整理权力结构").map((entry) => entry.title),
    ["权力与安排"],
  );
  assert.deepEqual(
    filterTodayItems(TODAY_ITEMS, "2026-12-08").map((entry) => entry.title),
    ["周会记录"],
  );
  assert.deepEqual(
    filterTodayItems(TODAY_ITEMS, "项目/乙").map((entry) => entry.title),
    ["周会记录"],
  );
  assert.deepEqual(
    filterTodayItems(TODAY_ITEMS, "催办").map((entry) => entry.title),
    ["周会记录"],
  );
  // 调用方先过滤 kind=review 再搜索，复习项不会从待办页漏回。
  const todoOnly = TODAY_ITEMS.filter((entry) => entry.kind !== "review");
  assert.equal(filterTodayItems(todoOnly, "复习卡").length, 0);
});

test("1.1.0 12 · 复习搜索覆盖到期清单与排期预览", () => {
  const plans: ReviewPlanItem[] = [
    {
      path: "项目/甲/复习卡.md",
      title: "复习卡",
      from: "2026-12-01",
      stage: 0,
      nextStage: 1,
      nextDate: "2026-12-08",
      interval: 7,
    },
  ];
  assert.equal(filterReviewItems(TODAY_ITEMS, "复习").length, 1);
  assert.equal(filterReviewPlanItems(plans, "项目 12-08").length, 1);
  assert.equal(filterReviewPlanItems(plans, "阶段 1").length, 1);
  assert.equal(filterReviewPlanItems(plans, "12-09").length, 0);
});

test("1.1.0 13 · 设置页快速上手改为大白话，无专业术语", () => {
  const settings = source(join("src", "ui", "SettingsTab.ts"));
  const quick = settings.slice(
    settings.indexOf('cls: "kw-quickstart"'),
    settings.indexOf('cls: "kw-settings-feedback"'),
  );
  assert.ok(quick.includes("快速上手 3 步"));
  assert.ok(quick.includes("今天做什么"));
  assert.ok(quick.includes("该复习什么"));
  assert.ok(quick.includes("别忘时间"));
  for (const term of ["frontmatter", "@due", "@every", ".ics"]) {
    assert.equal(quick.includes(term), false, `快速上手不应出现 ${term}`);
  }
});

test("1.1.0 14 · 设置页删除索引 / 批量标签入口，.ics 并入导出", () => {
  const settings = source(join("src", "ui", "SettingsTab.ts"));
  for (const token of [
    "索引与备份",
    'setName("批量管理标签")',
    'setName(".ics 提醒")',
    "启用 .ics 提醒文件",
    ".ics 路径",
    "icsEnabled",
    "icsPath",
    'setName("朗读（通用）").setHeading()',
    'setName("自定义 TTS 网关").setHeading()',
  ]) {
    assert.equal(settings.includes(token), false, `设置页不应残留 ${token}`);
  }
  assert.ok(settings.includes("日历提醒文件（.ics）"));
  assert.ok(settings.includes("知识管理工作台/提醒.ics"));
  assert.ok(settings.includes("导出笔记目录"));
  assert.ok(settings.includes("createSpeechGroup"));
  assert.ok(settings.includes("电脑上的自然语音（Edge）"));
  assert.ok(settings.includes("手机 / 自定义语音"));
  assert.ok(settings.includes("更多朗读偏好"));
});

test("1.1.0 15 · 命令、数据与目录导出口径同步", () => {
  const main = source(join("src", "main.ts"));
  assert.equal(main.includes('id: "rebuild-index"'), false);
  assert.equal(main.includes('id: "write-index-snapshot"'), false);
  assert.ok(main.includes("renderCatalog(notes)"));
  assert.ok(main.includes('id: "rebuild-ics"'));

  const pluginData = source(join("src", "domain", "pluginData.ts"));
  assert.ok(pluginData.includes("icsEnabled: true"));
  assert.ok(pluginData.includes("icsPath: DEFAULT_SETTINGS.icsPath"));

  const catalog = source(join("src", "domain", "catalog.ts"));
  assert.equal(catalog.includes("primaryCategory"), false);
  assert.equal(catalog.includes("classifyBy"), false);
  assert.ok(catalog.includes("文件夹结构"));

  const view = source(join("src", "ui", "WorkbenchView.ts"));
  for (const token of [
    "renderSearchBar",
    "filterTodayItems",
    "filterReviewItems",
    "filterReviewPlanItems",
    "queueSearchRender",
    "kw-search-input",
  ]) {
    assert.ok(view.includes(token), `WorkbenchView 应接入 ${token}`);
  }
  const css = source("styles.css");
  for (const token of [".kw-search-bar", ".kw-search-input", ".kw-settings-fold"]) {
    assert.ok(css.includes(token), `styles.css 应包含 ${token}`);
  }
});
