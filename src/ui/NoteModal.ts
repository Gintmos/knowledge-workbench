import {
  Component,
  MarkdownRenderer,
  MarkdownView,
  Modal,
  TFile,
  type App,
} from "obsidian";
import type { SpeechService } from "../data/SpeechService";
import {
  isInlineSchedule,
  type TaskSchedulePatch,
} from "../domain/taskEdit";
import type { TaskRef } from "../types";
import { SpeechBar } from "./SpeechBar";

/** 渲染后的 DOM 文本与任务原文做宽松比对：去标记、折叠空白。 */
function cleanForMatch(value: string): string {
  return value
    .replace(/@due\s*[（(][^)）]*[)）]/gi, "")
    .replace(/@every\s*[（(][^)）]*[)）]/gi, "")
    .replace(/\s+/g, " ")
    .trim();
}

function formatFrontmatter(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (Array.isArray(value)) return value.map((item) => String(item)).join(", ");
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

export interface NoteModalOptions {
  speech?: SpeechService;
  /** 命令「朗读当前笔记」打开时自动开始播放。 */
  autoPlay?: boolean;
  /** 从设置读取：打开笔记时若有断点是否自动续读。 */
  autoResume?: () => boolean;
  /** 从待办 / 复习条目打开时带上的任务引用，用于原文定位与任务安排编辑。 */
  taskRef?: TaskRef;
  /** 写回任务行的 @due / @every 标记；返回是否成功。 */
  onEditTask?: (ref: TaskRef, patch: TaskSchedulePatch) => Promise<boolean>;
  /** 语速变化：持久化到设置，供下次朗读沿用。 */
  onRateChange?: (rate: number) => void;
  /** 复习闭环：两个回调都针对本弹窗的笔记，不依赖当前活动文件。 */
  onStartReview?: () => void;
  onStopReview?: () => void;
}

/**
 * 所有 Markdown 原文窗口的统一入口：交给宿主 MarkdownRenderer 渲染，
 * 用 Component 管理渲染子组件的生命周期，全程不拼接 HTML 字符串。
 * 内部链接显式接管，避免在弹窗里出现无响应的 [[wiki]] 链接。
 * P5：顶部挂一条朗读控制条，关闭窗口时停止语音并保存断点。
 */
export class NoteModal extends Modal {
  private readonly component = new Component();
  private readonly file: TFile;
  private readonly speech: SpeechService | null;
  private readonly autoPlay: boolean;
  private readonly autoResume: (() => boolean) | undefined;
  private readonly taskRef: TaskRef | undefined;
  private readonly onEditTask: ((ref: TaskRef, patch: TaskSchedulePatch) => Promise<boolean>) | undefined;
  private readonly onRateChange: ((rate: number) => void) | undefined;
  private readonly onStartReview: (() => void) | undefined;
  private readonly onStopReview: (() => void) | undefined;
  private speechBar?: SpeechBar;
  private taskHintEl?: HTMLElement;

  constructor(app: App, file: TFile, options: NoteModalOptions = {}) {
    super(app);
    this.file = file;
    this.speech = options.speech ?? null;
    this.autoPlay = options.autoPlay ?? false;
    this.autoResume = options.autoResume;
    this.taskRef = options.taskRef;
    this.onEditTask = options.onEditTask;
    this.onRateChange = options.onRateChange;
    this.onStartReview = options.onStartReview;
    this.onStopReview = options.onStopReview;
  }

  onOpen(): void {
    this.modalEl.classList.add("kw-note-modal");
    this.titleEl.setText(this.file.basename);
    this.component.load();
    if (this.speech) {
      this.speechBar = new SpeechBar(this.contentEl, {
        speech: this.speech,
        autoPlay: this.autoPlay,
        autoResume: this.autoResume,
        onRateChange: this.onRateChange,
      });
    }
    void this.renderBody();
  }

  onClose(): void {
    this.speechBar?.dispose();
    this.speechBar = undefined;
    this.component.unload();
    this.contentEl.empty();
  }

  private async renderBody(): Promise<void> {
    const host = this.contentEl.createDiv({ cls: "kw-modal-scroll" });

    // 1.1.0：播放器正下方是任务安排编辑区（仅待办 / 复习入口有 taskRef）。
    this.renderTaskEditor(host);

    // 复习闭环：朗读条下方只保留「开始复习 / 停止复习」两个纯文字入口。
    // 按钮针对本弹窗的笔记，不依赖当前活动文件；回调由 plugin 提供，复用同一套写回。
    if (this.onStartReview || this.onStopReview) {
      const ops = host.createDiv({ cls: "kw-note-ops" });
      ops.createSpan({ cls: "kw-note-ops-label", text: "复习：" });
      const add = (text: string, run: () => void): void => {
        const btn = ops.createEl("button", { cls: "kw-note-ops-btn", text });
        btn.setAttr("type", "button");
        btn.addEventListener("click", run);
      };
      if (this.onStartReview) {
        const start = this.onStartReview;
        add("开始复习", () => start());
      }
      if (this.onStopReview) {
        const stop = this.onStopReview;
        add("停止复习", () => stop());
      }
    }

    const actions = host.createDiv({ cls: "kw-modal-actions" });
    const open = actions.createEl("button", { text: "在 Obsidian 中打开" });
    open.addEventListener("click", () => void this.openOriginalAtTask());
    actions.createSpan({
      cls: "kw-hint",
      text: `来源：${this.file.path}`,
    });

    const frontmatter = host.createDiv({ cls: "kw-modal-frontmatter" });
    this.renderFrontmatter(frontmatter);

    const body = host.createDiv({ cls: "kw-modal-markdown" });
    let markdown = "";
    try {
      markdown = await this.app.vault.cachedRead(this.file);
    } catch {
      body.createDiv({ cls: "kw-hint", text: "无法读取该笔记，请直接打开原文查看。" });
      this.speechBar?.attach(this.file.path, this.file.basename, "");
      return;
    }
    this.speechBar?.attach(this.file.path, this.file.basename, markdown);
    try {
      await MarkdownRenderer.render(
        this.app,
        markdown,
        body,
        this.file.path,
        this.component,
      );
    } catch {
      body.createDiv({ cls: "kw-hint", text: "渲染失败，请直接打开笔记查看。" });
      return;
    }
    this.wireInternalLinks(body);
    this.revealTask(body);
  }

  /** 打开原文时把编辑器光标与视图直接落到待办所在行。 */
  private async openOriginalAtTask(): Promise<void> {
    const line = this.taskRef?.line;
    if (typeof line === "number") {
      await this.app.workspace.openLinkText(
        this.file.basename,
        this.file.path,
        false,
        { eState: { line } },
      );
      // eState 是首选路径；拿到编辑器句柄后再显式 setCursor 作为兜底。
      const view = this.app.workspace.getActiveViewOfType(MarkdownView);
      if (view?.editor) {
        view.editor.setCursor({ line, ch: 0 });
        view.editor.scrollIntoView(
          { from: { line, ch: 0 }, to: { line, ch: 0 } },
          true,
        );
      }
    } else {
      await this.app.workspace.openLinkText(
        this.file.basename,
        this.file.path,
        false,
      );
    }
    this.close();
  }

  /**
   * 渲染后的任务定位：优先匹配 Obsidian 渲染的任务列表项，再退回任意文本节点。
   * 匹配不到时保留顶部视角并给出提示，不阻塞阅读。
   */
  private revealTask(root: HTMLElement, attempt = 0): void {
    const ref = this.taskRef;
    if (!ref?.text) return;
    const needle = cleanForMatch(ref.text);
    let target = Array.from(
      root.querySelectorAll<HTMLElement>("li.task-list-item"),
    ).find((el) => cleanForMatch(el.textContent ?? "").includes(needle));
    if (!target) {
      target = Array.from(
        root.querySelectorAll<HTMLElement>("p, li, div"),
      ).find((el) => {
        const text = cleanForMatch(el.textContent ?? "");
        return text.includes(needle) && text.length <= needle.length + 60;
      });
    }
    if (!target) {
      // 宿主会在 render() 返回后继续跑任务列表后处理，首次匹配可能命中即将被替换的节点。
      // 短暂重试两次，直到拿到稳定的任务行；仍失败才给出提示。
      if (attempt < 2) {
        window.setTimeout(
          () => this.revealTask(root, attempt + 1),
          180 * (attempt + 1),
        );
        return;
      }
      this.taskHintEl?.setText("未在预览中精确匹配到该任务，请点「在 Obsidian 中打开」跳到原文。");
      return;
    }
    target.classList.add("kw-task-target");
    target.scrollIntoView({ block: "center" });
    // 再补一次：若这次仍命中被后处理替换前的旧节点，下一轮会重新匹配新节点。
    if (attempt < 2) {
      window.setTimeout(() => this.revealTask(root, attempt + 1), 260);
    }
    window.setTimeout(() => target.classList.remove("kw-task-target"), 6000);
  }

  /** 任务安排编辑区：日期与循环规则空串即清除对应行内标记。 */
  private renderTaskEditor(host: HTMLElement): void {
    const ref = this.taskRef;
    if (!ref) return;
    const box = host.createDiv({ cls: "kw-task-editor" });
    box.createDiv({ cls: "kw-task-editor-title", text: "任务安排" });
    const row = box.createDiv({ cls: "kw-task-editor-row" });

    const dateLabel = row.createEl("label", { text: "完成日期 " });
    const dateInput = dateLabel.createEl("input");
    dateInput.setAttr("type", "date");
    dateInput.value = ref.due ?? "";
    dateInput.setAttr("aria-label", "任务完成日期");

    const everyLabel = row.createEl("label", { text: "循环规则 " });
    const everyInput = everyLabel.createEl("input", { cls: "kw-task-every" });
    everyInput.setAttr("type", "text");
    everyInput.setAttr("placeholder", "如 7d / weekly / 每月，留空为一次性");
    everyInput.value = ref.periodDays ? `${ref.periodDays}d` : "";
    everyInput.setAttr("aria-label", "任务循环规则");

    const save = box.createEl("button", { cls: "kw-task-save", text: "保存任务安排" });
    save.setAttr("type", "button");
    const hint = box.createDiv({ cls: "kw-hint kw-task-editor-hint" });
    this.taskHintEl = hint;
    hint.setText(
      isInlineSchedule(ref)
        ? "当前按任务行内标记判定；保存后写回这一行，其它任务与笔记属性不受影响。"
        : "留空即清除对应标记。保存后写回这一行，其它任务与笔记属性不受影响。",
    );

    save.addEventListener("click", () => {
      if (!this.onEditTask) {
        hint.setText("当前入口不支持编辑任务安排，请从「待办」或「复习」页进入。");
        return;
      }
      save.setAttr("disabled", "true");
      void this.onEditTask(this.taskRef!, {
        due: dateInput.value,
        every: everyInput.value,
      }).then((ok) => {
        save.removeAttribute("disabled");
        if (!ok) {
          hint.setText("保存失败：行号或任务文本已变化，请关闭窗口后从清单重新进入。");
          return;
        }
        const current = this.taskRef!;
        current.due = dateInput.value.trim() || null;
        current.periodDays = everyInput.value.trim()
          ? (current.periodDays ?? 1)
          : null;
        current.source = current.due ? "due" : current.periodDays ? "every" : "none";
        hint.setText("已更新任务安排，清单与日历会在索引刷新后同步。");
      });
    });
  }

  private renderFrontmatter(parent: HTMLElement): void {
    const frontmatter = this.app.metadataCache.getFileCache(this.file)?.frontmatter;
    if (!frontmatter) return;
    const keys = Object.keys(frontmatter).filter((key) => key !== "position");
    if (!keys.length) return;

    // U-9：Obsidian 已在正文顶部渲染属性，这里默认折叠，避免属性区与正文重复堆叠。
    const head = parent.createDiv({ cls: "kw-fm-head" });
    const toggle = head.createEl("button", {
      cls: "kw-fold-btn kw-fm-toggle",
      text: "笔记属性 ⌄",
    });
    toggle.setAttr("type", "button");
    toggle.setAttr("aria-expanded", "false");

    const grid = parent.createDiv({ cls: "kw-fm-grid" });
    grid.setAttr("hidden", "true");
    for (const key of keys) {
      const row = grid.createDiv({ cls: "kw-fm-row" });
      row.createSpan({ cls: "kw-fm-key", text: key });
      row.createSpan({
        cls: "kw-fm-val",
        text: formatFrontmatter(frontmatter[key]),
      });
    }
    toggle.addEventListener("click", () => {
      const open = grid.hasAttribute("hidden");
      if (open) grid.removeAttribute("hidden");
      else grid.setAttr("hidden", "true");
      toggle.setAttr("aria-expanded", String(open));
      toggle.setText(open ? "笔记属性 ⌃" : "笔记属性 ⌄");
    });

    parent.createDiv({
      cls: "kw-hint kw-fm-hint",
      text: "此处与正文顶部的「属性」一致（插件读取的原始 frontmatter），默认折叠以减少重复扫读；点上方标题查看。",
    });
  }

  private wireInternalLinks(root: HTMLElement): void {
    const anchors = root.querySelectorAll<HTMLAnchorElement>("a.internal-link");
    for (const anchor of Array.from(anchors)) {
      anchor.addEventListener(
        "click",
        (event: MouseEvent) => {
          const linktext =
            anchor.getAttribute("data-href") ??
            anchor.getAttribute("href") ??
            anchor.textContent ??
            "";
          if (!linktext) return;
          event.preventDefault();
          event.stopPropagation();
          void this.app.workspace.openLinkText(linktext, this.file.path, false);
          this.close();
        },
        true,
      );
    }
  }
}
