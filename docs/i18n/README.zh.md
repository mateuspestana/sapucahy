<p align="center">
  <img src="../../public/star.svg" alt="" width="72" height="72">
</p>

<h1 align="center">Sapucahy</h1>

<p align="center">
  一款自托管的个人规划工具，AI 智能体通过 <b>Skill + CLI + API</b>（不使用 MCP）与你协作。<br>
  它们读取你允许的内容，提出由你批准的修改，并记录自己做了什么。所有数据都存放在你服务器上的一个 SQLite 文件中。
</p>

<p align="center">
  <a href="../../README.md">Português</a> ·
  <a href="README.en.md">English</a> ·
  <a href="README.es.md">Español</a> ·
  <a href="README.fr.md">Français</a> ·
  <a href="README.it.md">Italiano</a> ·
  <a href="README.ru.md">Русский</a> ·
  <b>中文</b> ·
  <a href="README.la.md">Latine</a>
</p>


![今天，浅色主题](../screenshots/zh/hoje-light-1366.png)

## 简介

Sapucahy 管理项目、卡片（任务）、带自定义字段的集合、卡片之间的依赖关系，以及日程中的时间块。它运行在你自己的服务器上，每个实例只有一位所有者。不用 AI 也能完整使用。需要智能体（Claude Code、Codex、Telegram 机器人、cron 脚本）帮忙时，在 **Agentes** 页面为它创建令牌，并按 Space 逐一设定它能做什么。

名字来自 sapucaia，一种巴西大西洋沿岸森林的树木。标志上的星形是杨桃。

## 为什么不用 MCP

Model Context Protocol 是目前把应用接入智能体最常见的方式。Notion、Todoist、Asana 和 Trello 都提供官方托管的 MCP 服务器。Sapucahy 走另一条路，由三个简单部分组成：

1. **REST API**：OpenAPI 3.1（`/api/v1/openapi.json`），包含请求与响应模式、`Idempotency-Key` 和逐条记录的版本控制。
2. **CLI** `sapucahy`：两个不依赖 npm 包的 Node 文件，给人看表格，给智能体输出 `--json`。
3. **Skill**（`skills/sapucahy`）：一个简短的 `SKILL.md` 及参考文件，智能体只在需要时打开。它说明何时使用哪个命令、如何处理 409，以及为什么要先提议再写入。

实际效果：

- 客户端无需运行额外进程。有 shell 的智能体用 CLI，能发 HTTP 的机器人用 API。
- Skill 只在相关话题出现时才占用上下文。MCP 服务器通常在会话开始时就加载其全部工具定义。
- 规则在服务器端执行：按 Space 和操作划分的权限、需要批准的提议、不可变的历史记录、声明的来源（客户端、模型和版本）。配置错误的智能体也无法绕过，因为 CLI 只是一个客户端。
- 一切都可以用 `curl` 审计和调试。

Obsidian 也提供官方 CLI（自 1.12 安装包起），用于脚本、自动化以及与外部工具集成。

## 对比

依据 2026 年 12 月各产品的公开文档核对。这些产品变化很快，如有过时内容欢迎提 issue。

| | Sapucahy | Notion | Todoist | Trello / Asana | Obsidian |
|---|---|---|---|---|---|
| 数据存放位置 | 你服务器上的一个 SQLite 文件 | Notion 云端 | Doist 云端 | Atlassian / Asana 云端 | 你磁盘上的 Markdown 文件 |
| 自托管 | 支持（Docker Compose） | 不支持 | 不支持 | 不支持 | 本地应用；同步可选 |
| 智能体接入方式 | Skill + CLI + REST，每个智能体一个令牌 | 托管 MCP 服务器（OAuth）和 API | 托管 MCP 服务器（OAuth）和 API | 托管 MCP 服务器和 API | 官方 CLI；MCP 依赖社区插件 |
| 智能体能做什么 | 按 Space 设定：`read`、`suggest`、`log` 或 `write`。没有 `write` 时，所有修改都成为待你批准的提议 | 与所连接账户相同 | 与所连接账户相同 | 与所连接账户相同 | 取决于插件或 CLI |
| 团队协作 | 不支持：每个实例一位所有者 | 支持 | 支持 | 支持 | 有限 |
| 原生应用与离线 | 不支持：响应式网页，需要连接服务器 | 支持（自 2025 年起按设备离线） | 支持 | 支持 | 支持 |

Sapucahy 的优势：数据放在哪里、每个智能体能看什么做什么，都由你决定。私密区域（如“健康”）对任何令牌都不可见；不可变的历史记录为每次修改保存智能体、客户端和其声明的模型。它不打算竞争的方面：团队协作、自由页面编辑、原生应用和离线使用。如果你需要这些，其他工具更合适。

## 功能

| | |
|---|---|
| ![看板，深色主题](../screenshots/zh/quadro-dark-1366.png) | ![依赖关系图](../screenshots/zh/grafo-dark-1366.png) |
| **看板**：支持鼠标和触控拖动；用键盘时，通过状态标签移动卡片 | **地图**：依赖关系一览；点击卡片会点亮它之前和之后的内容 |
| ![打开的卡片](../screenshots/zh/ficha-light-1366.png) | ![每周回顾](../screenshots/zh/revisao-light-1366.png) |
| **卡片**：清单、Markdown 笔记、进展记录和历史 | **每周回顾**：七个步骤的引导 |
| ![自然语言录入](../screenshots/zh/captura-light-1366.png) | <img src="../screenshots/zh/hoje-dark-390.png" alt="手机上的今天视图，深色主题" width="260"> |
| **快速录入**：自然语言，识别结果可逐项删除 | **手机**，深色主题 |

**组织方式。** Space（生活领域）包含项目和子项目。项目包含卡片和集合。集合有自己的字段（文本、数字、选项、日期、URL、复选框），以及表格、看板和日历视图。卡片有状态、负责人、截止日期、跟进日期、下一步行动、清单、Markdown 笔记和“今日优先”标记。

**自然语言录入**，不需要 AI，可在浏览器中（按 `C`）和 CLI 中使用：

```
明天 审查合同 #Atlas @Bruno ! +索取草稿
```

会生成卡片“审查合同”，截止日期为明天，属于 Atlas 项目，负责人 Bruno，列为今日优先，下一步为“索取草稿”。中文解析器能识别今天、明天、后天、星期几（“周五”“下周五”）、“20号”、12/20、ISO 日期、“3天后”“2周后”“下周”和“月底”。保存前，每个识别出的部分都会显示为可删除的标签。

**语言。** 界面提供葡萄牙语、英语、西班牙语、法语、意大利语、拉丁语、俄语和中文。语言选择器位于侧边栏底部和登录页；命令面板（`⌘K`）也能切换语言，选择保存在浏览器中。日期、复数和星期名称随语言变化，录入也按所选语言识别日期：

| 语言 | 录入能识别的日期 |
|---|---|
| Português | `amanhã`, `sexta`, `dia 20`, `em 3 dias`, `fim do mês` |
| English | `tomorrow`, `next friday`, `in 3 days`, `on the 20th`, `12/20` |
| Español | `mañana`, `pasado mañana`, `el viernes`, `en 3 días`, `el día 20` |
| Français | `demain`, `après-demain`, `vendredi prochain`, `dans 3 jours`, `le 20` |
| Italiano | `domani`, `dopodomani`, `venerdì`, `tra 3 giorni`, `entro fine mese` |
| Latina | `cras`, `perendie`, `die Veneris`, `post 3 dies` |
| Русский | `завтра`, `в пятницу`, `через 3 дня`, `20 числа` |
| 中文 | `明天`, `周五`, `3天后`, `12月25日` |

切换语言不会改动数据库：状态、页面名称和视图块名称都以葡萄牙语存储，只改变显示。API、CLI 和 skill 以葡萄牙语回复。在 CLI 中，`--lang zh`（或 `sapucahy config set lang zh`）让录入按另一种语言识别日期。

**每周回顾。** 分步骤的页面：清空收件箱、没有下一步行动的项目、N 天未更新的卡片、逾期的跟进、逾期的截止日期、未来 7 天，以及阻塞项及其在关系图中拖住的全部内容。完成回顾会写入历史记录。

**进展记录。** 每张卡片和每个项目都有一条 Markdown 进展时间线。拥有 `log` 权限的智能体可以追加进展，但不能修改其他任何内容，也无需批准。智能体就这样说明“我做了这个，还差那个”，而不碰卡片本身。

**依赖关系。** 卡片之间可以是“依赖于”“产生”和“取代”关系。每张卡片都会显示它在等待什么、会解锁什么，输入名称即可关联另一张卡片。分层关系图（dagre）出现在每个项目、每个 Space，以及侧边栏的“地图”中，后者汇集所有 Space。点击一张卡片会突出显示它的整条链，其余部分变淡。已完成的卡片默认隐藏，需要时再显示；在手机上，各层从上往下排列，而不是从左往右。

**重复。** 每天、每周、每月或每年，可设间隔和结束日期。“完成后”模式下，完成当前卡片时才生成下一张；“日历”模式下，即使上一张仍未完成，后续日期也会以预测形式显示。

**日历（.ics）。** 只读、可撤销、按 Space 限定范围的订阅源，可用于 Apple 日历、Google 日历或 Thunderbird。截止日期成为全天事件，工作时间块保留具体时间，重复项标注为“(prevista)”（预计）。

**导入 CSV。** 向导可读取 Notion、Trello、Todoist 或电子表格的导出文件（逗号、分号或制表符分隔），建议列和状态的映射，显示预览，并在一个事务中完成导入。一个按钮即可撤销整次导入，之后被你编辑过的卡片会保留。

**键盘。** `⌘K` 打开命令面板（搜索和命令），`C` 快速录入，`?` 显示快捷键，`g h`/`g e`/`g r`/`g m` 前往今天、收件箱、回顾和地图，`j`/`k` 在行间移动，`x` 完成，`1` 到 `7` 修改状态。

**外观。** 浅色和深色主题（自动或固定），标题使用 Piazzolla 字体，简短的过渡动画遵循 `prefers-reduced-motion`，布局在 1366 和 390 像素宽度下测试过。端到端测试会在两种主题下对主要页面运行 axe。

## 架构

```mermaid
flowchart LR
  subgraph 客户端
    B[浏览器<br/>React 19]
    C[sapucahy CLI<br/>+ Skill]
    H[HTTP 机器人]
    K[日历应用]
  end
  subgraph 服务器["服务器（Docker）"]
    A[Hono 4 · Node 26<br/>/api/v1 + OpenAPI]
    S[(SQLite<br/>WAL · 迁移)]
  end
  B -- 会话 cookie --> A
  C -- Bearer 令牌 --> A
  H -- Bearer 令牌 --> A
  K -- /cal/TOKEN.ics --> A
  A --> S
```

一切都是记录（`records`：Space、项目、集合、卡片、时间块、关联、视图、进展），以经 zod 校验的 JSON 存储。每次修改都会写入一条不可变事件（SQLite 触发器禁止对 `events` 执行 `UPDATE` 和 `DELETE`）。写入使用 `BEGIN IMMEDIATE`，检查记录的 `version`，并接受 `Idempotency-Key`，因此重试不确定的请求不会产生重复。

### 智能体的工作流程

```mermaid
sequenceDiagram
  participant G as 智能体（CLI + Skill）
  participant A as API
  participant D as 所有者（浏览器）
  G->>A: GET /context/{项目}
  A-->>G: 未完成卡片、依赖、进展
  G->>A: POST /propose（id、version、修改）+ Idempotency-Key
  A-->>G: 待处理的提议
  D->>A: 在“建议”页面批准
  A-->>A: 应用并记录“提议 · 所有者已批准”
  G->>A: POST /log "完成 X；还差 Y"
  A-->>G: 进展已记录（log 权限，无需批准）
  G->>A: GET /history?since=SEQ
```

## 快速开始（Docker）

需要带 Compose 的 Docker，以及前置的 HTTPS 代理（Caddy、Tailscale Serve、Cloudflare Tunnel 等）。

```sh
git clone https://github.com/mateuspestana/sapucahy.git
cd sapucahy
cp .env.example .env          # 设置 ORIGIN 和 OWNER_NAME
mkdir -p ~/.config/sapucahy && openssl rand -hex 24 > ~/.config/sapucahy/setup
docker compose up -d --build --wait
```

打开 `ORIGIN` 对应的地址，粘贴激活码（`cat ~/.config/sapucahy/setup`）并设置密码。激活码只在尚未创建账户时有效。

默认端口绑定在 `127.0.0.1:3110`。Caddy 示例：

```
planner.example.com {
  reverse_proxy 127.0.0.1:3110
}
```

## 本地开发

需要 Node 26（服务器使用 `node:sqlite` 和 `crypto.argon2Sync`，旧版本没有）。

```sh
npm ci
npm run build                  # tsc + vite
npm run seed:demo              # 创建带虚构数据的 data-demo/ 并打印密码
DATA=data-demo npm start       # http://127.0.0.1:3111
```

`npm test` 运行单元测试和集成测试（vitest）。`npm run e2e` 启动临时服务器，载入演示数据，用 Playwright 在 Chromium 中走遍界面，覆盖浅色和深色主题、1366 和 390 像素宽度，并用 axe 检查。e2e 需要打包好的 CLI（`ops/package.sh`）；设置 `CHROMIUM_PATH` 可使用系统自带的 Chromium。

`npm run seed:demo -- data-demo zh` 用另一种语言生成演示数据，`npm run screenshots` 会在 `docs/screenshots/<语言>/` 中重新生成本 README 的八种语言截图。

## 配置

| 变量 | 默认值 | 用途 |
|---|---|---|
| `ORIGIN` | （Compose 中必填） | 精确的公开地址。启用 HTTPS 下的 `__Host-` cookie、Origin 校验和 OpenAPI 的 `servers` |
| `OWNER_NAME` | `Proprietário` | 历史记录中显示的名字（“提议 · 某人已批准”） |
| `PRIVATE_AREAS` | `Saúde` | 创建时即为私密的 Space/项目标题，用逗号分隔；忽略重音和大小写 |
| `PLANNER_TZ` | `America/Sao_Paulo` | 日期所用时区：今天、截止日期、重复 |
| `BIND`、`PORT` | `127.0.0.1`、`3110` | Compose 发布端口的位置 |
| `SETUP_HOST_FILE` | `~/.config/sapucahy/setup` | 存放首次访问激活码的文件 |
| `DATA` | `data`（镜像中为 `/data`） | 数据库目录（不使用 Docker 时） |

## 智能体

1. 在 **Agentes** 页面创建令牌、命名，并为每个 Space 选择权限：

   | 权限 | 允许 |
   |---|---|
   | `read` | 查看卡片、上下文、关系图、历史和回顾 |
   | `suggest` | 发送提议，等待你批准 |
   | `log` | 追加进展；不修改其他任何字段 |
   | `write` | 直接应用修改（`--direct`） |

   令牌只显示一次。请保存在权限为 600 的文件中。

2. 安装 CLI 和 skill：

   ```sh
   ops/package.sh                          # 生成 sapucahy-2.1.2.tgz
   npm install -g ./sapucahy-2.1.2.tgz
   sapucahy config set url https://planner.example.com
   sapucahy config set tokenFile ~/.config/sapucahy/my-agent.token
   sapucahy config set client "Claude Code"
   sapucahy skill install --dir ~/.claude/skills   # 或你的智能体的 skills 目录
   sapucahy whoami
   ```

3. 对智能体说类似“接着做 Orion 项目，告诉我下一步”的话，其余由 skill 引导。

没有 shell？直接调用 API：

```sh
curl -s https://planner.example.com/api/v1/log \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -H "X-Client: My bot" -H "Idempotency-Key: $(uuidgen)" \
  -d '{"parent":"卡片ID","text":"已运行采集；3 个来源失败。"}'
```

错误以 `{"error": "消息"}` 返回。401：令牌无效。403/404：超出范围。409：版本已变化，重试前请重新读取。422：请求体无效。

## CLI

```
sapucahy today                     今天：优先事项、逾期、跟进、日程
sapucahy next --project ID         按截止日期排列的下一步行动
sapucahy review                    每周回顾
sapucahy context --project ID      继续一个项目
sapucahy capture "文本"            自然语言录入（--raw 关闭解析）
sapucahy capture "文本" --lang zh   用另一种语言识别日期（或 config set lang）
sapucahy log ID "文本"             记录进展
sapucahy done ID                   提议完成（--direct 直接应用）
sapucahy archive ID                提议归档（从列表中隐藏；可在历史中撤销）
sapucahy tasks list --status "Bloqueado"
sapucahy create task --project ID --data '{"title":"..."}'
sapucahy update ID --record-version 3 --next "..."
sapucahy propose update ID ...     始终作为提议
sapucahy proposals list
sapucahy graph --item ID
sapucahy occurrences --from 2027-01-01 --to 2027-01-31
sapucahy history --since 120
sapucahy help 命令
```

不加选项时输出易读的表格。`--json` 返回紧凑 JSON，`--pretty` 返回缩进 JSON。

## API 与日历

- `GET /api/v1/openapi.json`：完整契约，含响应模式。
- `GET /api/v1/history?since=SEQ&limit=N`：增量读取。
- `GET /api/v1/review?stale=14`：回顾数据。
- `POST /api/v1/import` 和 `POST /api/v1/import/{批次}/undo`：导入（仅所有者）。
- `GET /cal/{令牌}.ics`：日历订阅源。在 **Agentes** 页面创建时地址只显示一次，可随时撤销。

## 备份与恢复

`ops/deploy.sh` 在每次更新前备份，把上一个镜像标记为 `sapucahy:previous`，并安装每天运行 `ops/backup.sh` 的 systemd 定时器。

- `ops/backup.sh`：一致的 SQLite 副本（通过 `backup.mjs`，不联网），附清单，保留 7 个日备份、4 个周备份和 3 个月备份。
- `ops/restore-test.sh`：把最新备份恢复到临时目录，检查完整性和记录数量。
- `ops/offsite.sh --destino-aprovado`：用 `restic` 发送备份目录（需设置 `RESTIC_REPOSITORY` 和 `RESTIC_PASSWORD_FILE`）。
- `ops/smoke.sh`：重建容器并确认数据仍在。

回滚到上一版本：`RELEASE=previous docker compose up -d`。

## 安全

- 密码使用 argon2id；会话 cookie 为 `HttpOnly`、`SameSite=Strict`，HTTPS 下使用 `__Host-`；每分钟最多 10 次登录尝试。
- 浏览器写入要求 `Origin` 与 `ORIGIN` 一致；智能体写入需要 Bearer 令牌（以哈希形式存储）。
- CSP 为 `default-src 'self'`，不加载外部脚本；Markdown 经 DOMPurify 处理。
- 容器只读，移除所有 capabilities，启用 `no-new-privileges`，端口绑定在 `127.0.0.1`。
- 私密区域及其下的所有内容对智能体和日历订阅源都不可见。
- 规划工具把来自智能体的文本当作数据。Skill 也要求智能体同样对待来自规划工具的文本，以防指令注入。

发现漏洞？请提交不含细节的 issue，并请求私下沟通的渠道。

## 限制与路线图

- 每个实例只有一个人。智能体可以有很多，所有者只有一位。
- 界面在窗口重新获得焦点和每次操作后刷新；暂不支持实时更新（SSE）。
- 尚不是可安装、可离线使用的 PWA。
- 面向个人使用。每次查询时，服务器读取 SQLite 中的全部记录并在内存中按权限过滤；在个人规模下简单且快速，但未在大数据量下测量。

## 许可证

[AGPL-3.0](../../LICENSE)。如果你以网络服务形式提供修改后的版本，必须向其用户提供该版本的源代码。

作者：Matheus C. Pestana。
