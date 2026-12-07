# Knowledge Workbench

一个把所有事都留在你自己的笔记库里的 Obsidian 小工具：今天做什么、哪些该复习、顺手听笔记，打开一个面板就够了。不用注册账号，不用云端服务，默认不联网。

A small Obsidian tool that keeps everything inside your own notes: what to do today, what to review, and listening to your notes — all in one panel. No account, no cloud service, and no network by default.

> 简单说：**默认离线，朗读是唯一会联网的功能**，而且需要你自己选了才连；其余功能一直不联网。关掉 Obsidian 后不会推送提醒，请把日历文件（`.ics`）导入手机或电脑的系统日历。
> In short: **offline by default; reading aloud is the only feature that ever uses the network**, and only after you choose to. Everything else stays offline. Reminders are never pushed while Obsidian is closed — import the calendar file (`.ics`) into your phone or computer calendar.

| 一句话问答 / Quick answer | 说明 / Answer |
| --- | --- |
| 我的笔记会被上传吗？ / Are my notes uploaded? | 不会。都留在你的库里。 / No. Everything stays in your vault. |
| 支持手机吗？ / Does it work on mobile? | 支持，电脑和手机用同一份插件。 / Yes — one plugin for both desktop and mobile. |
| 需要 Obsidian 什么版本？ / What Obsidian version? | 1.7.2 或更新。 / 1.7.2 or newer. |
| 要联网吗？ / Does it need the internet? | 默认不联网；只有朗读才可能联网。 / No by default; only reading aloud can go online. |

---

## 中文说明

### 安装

三选一即可：

1. **手动装（想先试试推荐这个）**：把 `main.js`、`manifest.json`、`styles.css` 三个文件放到库里的 `.obsidian/plugins/knowledge-workbench/` 文件夹，重启 Obsidian，再到「设置 → 第三方插件」里打开它。
2. **从 GitHub 下载**：到 [Releases 页面](https://github.com/Gintmos/knowledge-workbench/releases) 下载 `knowledge-workbench-<版本号>.zip`，解压后把三个文件放到上面的文件夹。下载的版本号和文件里的版本号一致（当前正式版是 `1.1.0`）。
3. **用 BRAT 自动更新**：在 BRAT 里添加 `https://github.com/Gintmos/knowledge-workbench`，之后跟着 Release 自动更新。

插件也已上架 Obsidian 社区插件目录，直接搜 **Knowledge Workbench** 也能装。装好后，点左侧图标，或在命令面板里搜「打开知识管理工作台」即可进入。

### 三步上手

1. **今天做什么**：打开「待办」页，到期和该催的事都在这里；点任务名会跳到原文那一句，也能在这里改日期和重复规则。
2. **哪些要复习**：想反复看的笔记，点「开始复习」；到期后会在「复习」页集中提醒你。
3. **别忘时间**：到「设置 → 导出 → 日历提醒文件」点「重建」，把生成的 `知识管理工作台/提醒.ics` 导入手机或电脑日历。这样就算没开 Obsidian，也能收到提醒。

什么都不配置也能用。朗读保持默认的「系统语音」就全程不联网。

### 四个页签

| 页签 | 你会看到什么 |
| --- | --- |
| **待办** | 顶部有搜索框，可按笔记名、任务内容、日期、路径找东西；只显示逾期、今天到期、该催的、普通待办四类，复习项不在这里。点任务名可跳到原文并直接编辑。 |
| **复习** | 顶部同样能搜索；显示今天到期要复习的，以及接下来几轮的安排。点「完成复习」会自动排下一轮。 |
| **统计** | 笔记按标签或文件夹的分布，每行一条小横条看多少；点开能看这一类有哪些笔记。调试用的数字收在折叠的「运行信息」里。 |
| **浏览历史** | 最近看过的 20 篇，点标题就能重新打开。 |

万一显示出错，会出现一张错误卡片和「重置视图」按钮，不会留下一片空白。

### 待办和提醒

待办来自你笔记里没打勾的任务行，例如：

```markdown
- [ ] 交季度报告 2026-12-24 前
- [ ] 每周整理一次笔记
```

- 给任务写上日期，它就会进「待办」和日历；写「每周」这类词，就会按周期重复提醒（这个自动识别可以在设置里关掉）。
- 没写日期的任务只会显示为待办，不进日历。
- 点任务名打开弹窗后，会直接定位到那一行；播放器下面能改这项任务的日期和重复规则，保存时只改这一行，其它任务和笔记属性都不动。点「在 Obsidian 中打开」也会跳到原文对应行。

### 复习

想让某篇笔记反复出现，点「开始复习」就行；到期后它会进「复习」页。点「完成复习」，工作台按固定的间隔（默认 1、2、4、7、15、30、60 天）安排下一轮；点「停止复习」就退出这个序列。间隔是固定的，不会按你答得好不好自动调整。

### 朗读

朗读在笔记窗口顶部控制，有播放、暂停、停止、进度条和语速。三种方式：

| 方式 | 联网吗 | 用在哪 | 要密钥吗 |
| --- | --- | --- | --- |
| 系统语音（默认） | 不联网 | 电脑 + 手机 | 不要 |
| Edge 自然语音 | 联网，免费 | **仅电脑** | **不要** |
| 自定义网关（自己填的语音服务） | 联网 | 电脑 + 手机 | 要你自己的密钥 |

- **电脑上**：推荐 Edge，免费、不用密钥、声音自然。
- **手机上**：设置里「朗读 → 手机 / 自定义语音」预置了几个国内能直连的服务（也叫自定义网关），选一个、贴上你自己的密钥就能用。密钥只存在你本机的插件配置里，不写进笔记；想清除，点「清空已保存的 API 密钥」即可。插件不会内置或共享任何账号密钥。
- 每次联网只发送正在朗读的那一段文字和你选的音色，不上传整篇笔记、文件位置或索引。

### 你的数据放在哪里

- 你写在笔记里的东西就是准数，工作台不会改坏它。
- 工作台会在库里生成一份笔记清单、一份日历提醒文件和一份可选的笔记目录；这些都是可以随时重新生成的，坏了也能自动重建，不会删你的笔记。
- 朗读设置和你自己填的密钥存在插件自己的配置文件里，只在本机。

这些文件都在你的库里，跟着你原有的同步方式走；不依赖旧云端数据。

### 设置里有啥

设置页顶部是三步大白话说明，主体只留「朗读 / 导出 / 关于」几块；朗读的细节收在几个默认折叠的小组里，想调再展开。日历提醒文件默认开启、位置固定，不用你操心，只保留「重建 / 复制」两个按钮。

### 要知道的限制

- **关掉 Obsidian 不会有推送提醒**。请用日历文件（`.ics`）导入系统日历来提醒自己；这是唯一可靠的办法。
- **Edge 自然语音只能在电脑用**，手机请用上面说的自定义语音服务；手机上朗读也可能因系统缺少语音而不可用，届时换自定义服务即可。
- 不提供云端数据导入、每天自动轮询、添加到主屏幕、AI 摘要这类功能。

### 隐私

默认不联网，除朗读外所有功能都不联网。朗读用的两种方式（电脑的 Edge、你自己填的语音服务）默认都不开，只有你选了并点了朗读才会连。密钥只存在本机，错误提示也会自动遮掉密钥内容。

### 命令清单

打开工作台、直达四个页签、重建 / 复制日历提醒、开始 / 停止复习、批量改名或合并标签、导出笔记目录、朗读当前笔记、播放 / 暂停、停止并记住断点。索引由插件自动维护，不用手动重建。

### 回滚

在「设置 → 第三方插件」里禁用或删除插件就行。笔记和库里的数据文件都不会被删掉；工作台生成的笔记清单删了也会在下次启动自动重建。在线版工作台和这个插件互不影响。

### 给开发者

```bash
npm install
npm run build          # 打包并做类型检查，产出 main.js
npm run typecheck      # 只做类型检查
npm run lint           # 代码风格检查
npm test               # 跑全部回归测试
npm run release:check  # 发布前静态自检
npm run audit:baseline # 功能验收基线
npm run lint:obsidian  # Obsidian 社区规则本地复核
npm run package        # 构建并产出可分发 zip
```

发布自检、社区规则复核都通过后才算可发布。明暗主题、真实发声、系统日历导入和手机端仍需人工看一眼。

---

## English

Everything you see below is the English version of the sections above.

### Installation

Pick one:

1. **Copy files manually** (best for a first try): put `main.js`, `manifest.json`, and `styles.css` into `.obsidian/plugins/knowledge-workbench/` inside your vault, restart Obsidian, then enable it under "Settings → Community plugins".
2. **Download from GitHub**: grab `knowledge-workbench-<version>.zip` from the [Releases page](https://github.com/Gintmos/knowledge-workbench/releases), unzip, and place the three files in the folder above. The downloaded version matches the version inside the files (the latest official Release is `1.1.0`).
3. **BRAT**: add `https://github.com/Gintmos/knowledge-workbench` in BRAT and it will follow new releases automatically.

The plugin is also listed in the Obsidian community plugin directory — search for **Knowledge Workbench**. After installing, click the ribbon icon or search "open knowledge workbench" in the command palette.

### Quick start

1. **What to do today**: open the "Todo" tab. Due and overdue items are there. Click a task name to jump to that exact line in your note, and edit its date or repeat rule in place.
2. **What to review**: for any note you want to revisit, click "Start review". When it's due, it shows up on the "Review" tab.
3. **Don't forget the time**: go to "Settings → Export → Calendar file" and click "Rebuild", then import the generated `知识管理工作台/提醒.ics` into your phone or computer calendar. That way you get reminders even when Obsidian is closed.

No setup required. Leave reading aloud on "System voice" and it stays completely offline.

### The four tabs

| Tab | What you'll see |
| --- | --- |
| **Todo** | A search box at the top (by note name, task text, date, or path). Only overdue, due-today, nagging, and normal to-dos show here — reviews are not mixed in. Click a task to jump to its line and edit it. |
| **Review** | Also searchable. Shows what's due to review today and the upcoming rounds. "Complete review" schedules the next round automatically. |
| **Statistics** | How your notes are spread across tags or folders, with a small bar per row; click to see the notes in a group. Debug numbers sit in a collapsed "Runtime info" section. |
| **History** | The last 20 notes you opened; click a title to reopen it. |

If something ever fails to render, an error card with a "Reset view" button appears instead of a blank page.

### Tasks and reminders

To-dos come from unfinished task lines in your notes, for example:

```markdown
- [ ] Submit the quarterly report by 2026-12-24
- [ ] Tidy up notes every week
```

- Add a date and the task appears in "Todo" and in the calendar. Add a word like "weekly" and it repeats on that schedule (auto-detection can be turned off in settings).
- A task without a date only shows as a to-do and is not added to the calendar.
- Clicking a task opens a popup positioned at that line. Under the player you can change the date or repeat rule; saving touches only that one line. "Open in Obsidian" also lands on the matching line.

### Review

Click "Start review" on a note you want to revisit. When due, it appears on the "Review" tab. "Complete review" schedules the next round at fixed gaps (1, 2, 4, 7, 15, 30, 60 days by default); "Stop review" removes it from the sequence. The gaps are fixed — there is no difficulty-based adaptation.

### Reading aloud

Playback lives at the top of the note window: play, pause, stop, a progress bar, and speed. Three options:

| Option | Online? | Where | Key needed? |
| --- | --- | --- | --- |
| System voice (default) | No | Desktop + mobile | No |
| Edge natural voice | Yes, free | **Desktop only** | **No** |
| Your own speech service | Yes | Desktop + mobile | Your own key |

- **On desktop**: Edge is recommended — free, no key, natural-sounding.
- **On mobile**: under "Reading → Phone / custom voice", several China-friendly services are pre-filled. Pick one, paste your own key, and you're set. The key is stored only on your device, never in your notes; "Clear saved API key" removes it instantly. No account keys are built in or shared.
- Each request sends only the paragraph being read and your chosen voice — never whole notes, file paths, or the index.

### Where your data lives

- What you write in your notes is the source of truth; the plugin won't corrupt it.
- The plugin keeps a note list, a calendar file, and an optional note catalog in your vault. All can be regenerated, and a broken one is rebuilt automatically — your notes are never deleted.
- Reading settings and your own key live in the plugin's own config file, on this device only.

All of these stay in your vault and follow your existing sync setup; nothing depends on old cloud data.

### Settings

The settings page opens with a plain-language three-step guide, then keeps just a few groups: "Reading / Export / About". Reading details are tucked into collapsed sections you can expand. The calendar file is on by default at a fixed location; only "Rebuild / Copy" buttons remain.

### Limitations

- **No push notifications while Obsidian is closed.** Import the calendar file (`.ics`) into your system calendar — that's the reliable way.
- **Edge natural voice is desktop only.** On mobile use a custom speech service; mobile reading may also be unavailable if the system has no voice installed, in which case switch to a custom service.
- No cloud import, daily polling, add-to-home-screen, or AI summaries.

### Privacy

Offline by default; every feature except reading aloud stays offline. Both reading options (Edge on desktop, your own service) are off until you choose one and start reading. Keys stay on this device and are masked in error messages.

### Commands

Open the workbench; jump to any of the four tabs; rebuild/copy the calendar file; start/stop review; bulk rename or merge tags; export the note catalog; read the current note; play/pause; stop and remember position. Indexing is automatic — no manual rebuild needed.

### Roll back

Just disable or delete the plugin under "Settings → Community plugins". Your notes and data files are never deleted; the generated note list is rebuilt on next launch. The online workbench and this plugin are independent.

### For developers

```bash
npm install
npm run build          # bundle + typecheck, produces main.js
npm run typecheck
npm run lint
npm test
npm run release:check
npm run audit:baseline
npm run lint:obsidian
npm run package        # build + distributable zip
```

A release is only ready when the static self-check and community rule checks pass. Light/dark themes, real playback, calendar import, and mobile still need a manual look.

---

## License / 许可证

MIT, see [LICENSE](LICENSE). Copyright (c) 2026 Gintmos. Source and releases: <https://github.com/Gintmos/knowledge-workbench>.

完整变更历史见 [CHANGELOG.md](CHANGELOG.md)。 / Full change history: [CHANGELOG.md](CHANGELOG.md).
