# Prompt Polisher (`@local/prompt-polisher`)

A Workspace plugin bundle for the DeepSeek Harness Web GUI.

## What it does

A **润色 / Polish** chip appears in the composer tool row, immediately left of
the model selector (`conversation.input.right`, which renders before
`conversation.input.model`). Clicking it:

1. reads the current composer draft,
2. asks the Host to rewrite that prompt with the model the Session has selected
   (`modelSelection` projection; the Host's default model when the Session has
   none),
3. replaces the draft with the polished prompt (`InputActions.setDraft`).

While the request runs the chip shows a spinner and is disabled. If the draft
changes during the request, the result is not applied automatically: a
**应用润色结果** button appears next to the chip so the user can still accept it.
The chip is disabled for an empty draft, for drafts that carry file/session
reference chips, and while the composer is submitting a message.

The polishing request is an auxiliary model call: it never enters the Session
log, never lands in the Agent inbox, and carries no tools.

## Pieces

| File | Role |
|---|---|
| `index.js` | Host half: registers `POST /plugin/prompt-polisher/polish` on `ctx.webServer`, streams `ctx.llm.prepareCall(...)` → `call.stream(...)`, and returns the rewritten prompt. |
| `client.js` | Client half: locale dictionaries, component-local styles, and the `conversation.input.right` chip. |
| `cordis.patch.yml` | Inserts the `prompt-polisher` Loader row. |
| `locale/*.json` | Plugin Manager display metadata (zh/en). |
| `icon.svg` | Bundle icon. |

## Configuration

The Host half reads these optional keys from the Loader row config (set them in
the profile's `cordis.patch.yml` under this row's `config`):

| Key | Default | Meaning |
|---|---|---|
| `endpoint` | `/plugin/prompt-polisher/polish` | Absolute same-origin path of the polishing endpoint. |
| `systemPrompt` | built-in Chinese prompt-engineering instruction | Instruction that drives the rewrite. |
| `maxOutputTokens` | `4096` | Output cap passed to the adapter. |
| `temperature` | `0.3` | Sampling temperature of the polishing call. |
| `timeoutMs` | `90000` | Host-side deadline; the Client aborts at 120 s. |
| `maxInputChars` | `20000` | Longest accepted draft. |
| `maxBodyBytes` | `262144` | Request body cap. |

Example:

```yaml
- id: prompt-polisher
  config:
    temperature: 0.2
    maxOutputTokens: 8192
```

## Verification status

- Syntax: `node --check index.js client.js` passes; both locale files and
  `cordis.patch.yml` parse; `icon.svg` is well-formed XML.
- Installed into the `desktop` profile with `plugin_manager` `install_bundle`
  (`application: applied`, no warnings, no build scripts). Bundle source stays
  linked from `E:\vibe-coding\prompt-polisher`.
- Host row `include:prompt-polisher` is active; `POST
  /plugin/prompt-polisher/polish` answers `200 {"ok":true,...}` for both a
  Chinese and an English draft, using the explicit provider/model route and
  the Host default-model fallback.
- Client: `conversation.input.right` lists the live occupant
  `@local/prompt-polisher` (`active: true`) in this page.
- Not verified: the rendered chip itself (no browser control in this session),
  the click-to-replace path in a real composer, and the Desktop `file://`
  shell, where the relative endpoint URL would need the IPC fetch bridge.

---

## 中文说明

### 功能

在输入框工具行、模型选择器左侧加入一个 **润色 / Polish** 按钮（槽位 `conversation.input.right`，`order: 10`）。点击后：

1. 读取当前输入框草稿；
2. 将草稿发给 Host 半部，由 Host 用当前会话选中的模型（`modelSelection`）重写；
3. 将润色结果通过 `InputActions.setDraft` 替换回输入框。

运行时行为：

- 请求进行中，按钮显示加载状态并禁用；
- 草稿为空、包含文件/会话引用、或输入框正在提交消息时，按钮禁用；
- 如果请求期间用户修改了草稿，结果**不会**自动覆盖，而是出现「应用润色结果」按钮，由用户决定是否采用；
- 润色调用是辅助模型调用：不写入会话日志、不进入 Agent 收件箱、不携带工具，浏览器端也接触不到凭据；
- Host 侧默认超时 90 秒，Client 侧在 120 秒时中止请求。

### 目录与文件

| 路径 | 作用 |
|---|---|
| [`index.js`](index.js) | Host 半部：注册 `POST /plugin/prompt-polisher/polish`，校验请求、解析模型路由、流式调用模型并清理输出。 |
| [`client.js`](client.js) | Client 半部：中英文词典、组件样式、润色按钮及「应用润色结果」状态。 |
| [`cordis.patch.yml`](cordis.patch.yml) | 向 Loader 插入 `prompt-polisher` 行。 |
| [`package.json`](package.json) | 包清单：导出入口、需要随包发布的文件、`dsh.bundle` / `dsh.client` 元数据。 |
| [`locale/`](locale/) | 插件管理器中显示的中英文标题与描述。 |
| [`icon.svg`](icon.svg) | 插件图标。 |
| [`README.md`](README.md) | 该插件的详细说明与验证记录。 |

### 安装

1. 启动 DSH 并打开 Web GUI。
2. 在插件管理入口选择 **Add plugin**，然后选择本目录（目录中应包含 `package.json`）。
3. 若润色按钮没有立即出现，刷新页面。

也可以在已安装 `plugin_manager` 工具的 Agent 会话中执行：

```text
plugin_manager install_bundle target=<仓库绝对路径>/prompt-polisher
```

Windows 示例：

```text
plugin_manager install_bundle target=E:\github\dsh-plugins\prompt-polisher
```

本仓库不是 npm workspace，根目录没有 `package.json`；请安装本目录，而不是仓库根目录。安装按插件独立进行，可以只安装本插件；两个插件可以同时安装。本插件不能独立启动，必须由 DSH 加载。

### 使用方式

1. 安装插件并刷新页面。
2. 打开或新建一个会话，确认已选择模型；未选择时会回退到 Host 的默认模型。
3. 在输入框中输入要润色的提示词，避免带有文件或会话引用。
4. 点击「润色」，等待结果自动替换草稿。
5. 如果润色期间草稿被修改，点击旁边的「应用润色结果」手动采用。

### 接口

默认端点：`POST /plugin/prompt-polisher/polish`（同源请求）。

请求体字段：

| 字段 | 必填 | 说明 |
|---|---|---|
| `text` | 是 | 待润色的草稿，默认最长 20,000 字符。 |
| `sessionId` | 否 | 会话 ID，用于复用该会话的模型路由。 |
| `provider` / `model` | 否 | 显式模型路由；缺省时使用 Host 默认模型。 |
| `reasoningEffort` | 否 | 推理强度，随 `provider` / `model` 一起传递。 |

成功响应为 `{ "ok": true, "text": "<润色后的提示词>" }`；失败响应为 `{ "ok": false, "error": { "code": "...", "message": "..." } }`。

### 配置

可选的 Loader 行配置（写在 profile 的 `cordis.patch.yml` 中该插件行的 `config` 下）：

| 键 | 默认值 | 含义 |
|---|---|---|
| `endpoint` | `/plugin/prompt-polisher/polish` | 润色端点的同源绝对路径。 |
| `systemPrompt` | 内置中文提示词工程指令 | 驱动重写的系统提示词。 |
| `maxOutputTokens` | `4096` | 模型输出上限。 |
| `temperature` | `0.3` | 采样温度（0–2）。 |
| `timeoutMs` | `90000` | Host 侧超时时间。 |
| `maxInputChars` | `20000` | 允许的最长草稿长度。 |
| `maxBodyBytes` | `262144` | 请求体字节上限。 |

示例：

```yaml
- id: prompt-polisher
  config:
    temperature: 0.2
    maxOutputTokens: 8192
```

### 实现方式

- Host 半部为 Node.js ESM（`index.js`），由 DSH 宿主加载，通过 `webServer` 注册路由、通过 `llm` 发起模型调用。
- Client 半部为浏览器端 ESM（`client.js`），由 Web GUI 的 `window.__ModuleLoader__` 加载，使用宿主提供的 `react`，不引入第三方组件库。
- 样式由 Client 半部注入 `<style>`，颜色使用 DSH 的 `--dsw-*` 主题变量，跟随明暗主题。
- 没有第三方运行时依赖，也没有构建步骤。

### 本地检查与测试

无需安装依赖，在本目录运行：

```bash
node --check index.js
node --check client.js
```

Prompt Polisher 目前没有自动化测试。本地验证使用 Node.js v24.16.0；其他 Node.js / DSH 版本尚未声明或验证。

### 待补充

- **许可证**：仓库当前没有 `LICENSE` 文件，许可证待确认。
- **兼容版本**：`package.json` 没有声明 `engines` 或 DSH 版本要求，最低兼容版本待补充。
- **更细的验证记录**：见上方 “Verification status” 章节。
