/**
 * 1.1.0 防回归：待办页 / 复习页分工、任务安排写回纯函数、朗读稿与批量写回彻底移除。
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { editTaskSchedule } from "../domain/taskEdit";

const source = (relative: string): string =>
  readFileSync(join(process.cwd(), relative), "utf8");

const NOTE = [
  "---",
  "title: 示例",
  "---",
  "",
  "- [ ] 买牛奶 @due(2026-11-01)",
  "- [ ] 每周复盘 @every(7d)",
  "- [ ] 普通任务",
  "- [x] 已完成任务 @due(2026-11-01)",
].join("\n");

test("1.1.0 01 · 改完成日期只动目标行的 @due 标记", () => {
  const next = editTaskSchedule(NOTE, 4, { due: "2026-12-07" }, "买牛奶");
  assert.ok(next);
  assert.ok(next.includes("- [ ] 买牛奶 @due(2026-12-07)"));
  assert.ok(next.includes("- [ ] 每周复盘 @every(7d)"));
  assert.equal(next.split("\n").length, NOTE.split("\n").length);
});

test("1.1.0 02 · 改循环规则并保留其它标记", () => {
  const next = editTaskSchedule(NOTE, 5, { every: "每周" }, "每周复盘");
  assert.ok(next);
  assert.ok(next.includes("- [ ] 每周复盘 @every(每周)"));
  assert.ok(next.includes("- [ ] 买牛奶 @due(2026-11-01)"));
});

test("1.1.0 03 · 空串清除日期 / 循环，undefined 保留原值", () => {
  const cleared = editTaskSchedule(NOTE, 4, { due: "", every: "" }, "买牛奶");
  assert.ok(cleared);
  assert.ok(cleared.includes("- [ ] 买牛奶"));
  assert.equal(cleared.includes("买牛奶 @due"), false);

  const kept = editTaskSchedule(NOTE, 4, { due: "2026-12-07" }, "买牛奶");
  assert.ok(kept && kept.includes("@due(2026-12-07)"));
});

test("1.1.0 04 · 非法日期 / 非法周期 / 行号漂移 / 文本不匹配一律拒绝", () => {
  assert.equal(editTaskSchedule(NOTE, 4, { due: "2026-02-30" }, "买牛奶"), null);
  assert.equal(editTaskSchedule(NOTE, 4, { due: "明天" }, "买牛奶"), null);
  assert.equal(editTaskSchedule(NOTE, 5, { every: "随便" }, "每周复盘"), null);
  assert.equal(editTaskSchedule(NOTE, 99, { due: "2026-12-07" }), null);
  assert.equal(editTaskSchedule(NOTE, 4, { due: "2026-12-07" }, "别的任务"), null);
  assert.equal(editTaskSchedule(NOTE, 7, { due: "2026-12-07" }, "已完成任务"), null);
  assert.equal(editTaskSchedule(NOTE, 2, { due: "2026-12-07" }), null);
});

test("1.1.0 05 · 无变化返回原文，便于调用方避免无意义写回", () => {
  assert.equal(editTaskSchedule(NOTE, 4, { due: "2026-11-01" }, "买牛奶"), NOTE);
});

test("1.1.0 06 · 待办页过滤复习项，复习页不再有批量应用按钮", () => {
  const view = source(join("src", "ui", "WorkbenchView.ts"));
  assert.ok(view.includes('item.kind !== "review"'));
  assert.ok(view.includes("this.renderTaskEditor") === false);
  assert.equal(view.includes("应用复习排期到笔记"), false);
  assert.ok(view.includes("this.openNote(item.path, item.task)"));
  const model = source(join("src", "domain", "uiModel.ts"));
  assert.ok(model.includes('today: "待办"'));
  assert.ok(model.includes("`待办 · ${day}`"));
});

test("1.1.0 07 · 弹窗定位与编辑链路接通", () => {
  const modal = source(join("src", "ui", "NoteModal.ts"));
  for (const token of [
    "taskRef",
    "openOriginalAtTask",
    "eState: { line }",
    "setCursor({ line, ch: 0 })",
    "revealTask",
    "kw-task-target",
    "renderTaskEditor",
  ]) {
    assert.ok(modal.includes(token), `弹窗缺少 ${token}`);
  }
});

test("1.1.0 08 · 朗读稿功能从 UI / 服务 / 主入口整链清零", () => {
  const bar = source(join("src", "ui", "SpeechBar.ts"));
  const modal = source(join("src", "ui", "NoteModal.ts"));
  const main = source(join("src", "main.ts"));
  const speech = source(join("src", "data", "SpeechService.ts"));
  for (const text of ["复制朗读稿", "保存朗读稿到库内", "onExport", "getPlainText", "saveSpeechDraft"]) {
    assert.equal(bar.includes(text), false, `SpeechBar 残留 ${text}`);
    assert.equal(modal.includes(text), false, `NoteModal 残留 ${text}`);
    assert.equal(main.includes(text), false, `main 残留 ${text}`);
    assert.equal(speech.includes(text), false, `SpeechService 残留 ${text}`);
  }
  // 朗读分块清洗是另一套能力，保留。
  assert.ok(source(join("src", "speech", "speechText.ts")).length > 100);
});

test("1.1.0 09 · 三个批量写回入口与两个开关彻底删除", () => {
  const main = source(join("src", "main.ts"));
  const settings = source(join("src", "ui", "SettingsTab.ts"));
  const view = source(join("src", "ui", "WorkbenchView.ts"));
  const front = source(join("src", "data", "FrontmatterService.ts"));
  const types = source(join("src", "types.ts"));
  const pluginData = source(join("src", "domain", "pluginData.ts"));
  for (const text of [
    "apply-review-plan",
    "write-summaries",
    "applyReviewPlan",
    "writeSummaries",
    "writeSummaryToFrontmatter",
    "writeReviewToFrontmatter",
  ]) {
    assert.equal(main.includes(text), false, `main 残留 ${text}`);
    assert.equal(settings.includes(text), false, `设置页残留 ${text}`);
    assert.equal(types.includes(text), false, `types 残留 ${text}`);
    assert.equal(pluginData.includes(text), false, `归一化残留 ${text}`);
  }
  assert.equal(view.includes("应用复习排期"), false);
  assert.equal(front.includes("writeSummary"), false);
  // 保留：逐条完成复习与排期预览。
  assert.ok(main.includes("writeReview("));
  assert.ok(view.includes("planReview("));
  assert.ok(source(join("src/domain/noteRecord.ts")).includes("kw-summary"));
});
