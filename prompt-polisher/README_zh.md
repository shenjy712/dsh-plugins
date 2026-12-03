# 提示词润色（Prompt Polisher，`@local/prompt-polisher`）

面向 DeepSeek Harness Web GUI 的 Workspace 插件包。

> 英文文档：[**README.md**](README.md)

## 功能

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

## 目录与文件

| 路径 | 作用 |
|---|---|
| [`index.js`](index.js) | Host 半部：注册 `POST /plugin/prompt-polisher/polish`，校验请求、解析模型路由、流式调用模型并清理输出。 |
| [`client.js`](client.js) | Client 半部：中英文词典、组件样式、润色按钮及「应用润色结果」状态。 |
| [`cordis.patch.yml`](cordis.patch.yml) | 向 Loader 插入 `prompt-polisher` 行。 |
| [`package.json`](package.json) | 包清单：导出入口、需要随包发布的文件、`dsh.bundle` / `dsh.client` 元数据。 |
| [`locale/`](locale/) | 插件管理器中显示的中英文标题与描述。 |
| [`icon.svg`](icon.svg) | 插件图标。 |
| `docs/images/*.png` | 使用方式一节引用的示意图。 |
| [`README.md`](README.md) | 该插件的英文说明与验证记录。 |
| [`README_zh.md`](README_zh.md) | 该插件的中文说明与验证记录。 |

## 安装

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

## 使用方式

> 下面的图片是按本插件自身样式表渲染的示意图，不是运行时的真实截图。

按钮位于输入框工具行左端、模型选择器旁边：

![润色按钮在输入框工具行中的位置](docs/images/usage-chip.png)

1. 打开或新建一个会话，并选好用于润色的模型；会话未选择模型时会回退到 Host 的默认模型。
2. 在输入框中输入要重写的提示词。不要附带文件或会话引用，否则按钮会被禁用。
3. 点击「润色」。按钮显示加载状态并保持禁用，直到模型返回结果。
4. 请求完成后，润色结果直接替换输入框中的草稿。

如果请求进行中你改动了草稿，结果**不会**自动覆盖，而是在按钮旁出现「应用润色结果」按钮和一行提示：

![草稿被修改时出现的应用按钮](docs/images/usage-apply.png)

点击「应用润色结果」采用该结果；继续输入则放弃它。

以下情况按钮保持禁用：草稿为空或只有空白；草稿包含文件或会话引用；输入框正在提交消息；已有请求正在进行中。

失败时按钮旁显示简短状态，例如「润色失败」「草稿已修改，未自动替换」「润色超时，请重试」或「无法连接润色服务」。

## 接口

默认端点：`POST /plugin/prompt-polisher/polish`（同源请求）。

请求体字段：

| 字段 | 必填 | 说明 |
|---|---|---|
| `text` | 是 | 待润色的草稿，默认最长 20,000 字符。 |
| `sessionId` | 否 | 会话 ID，用于复用该会话的模型路由。 |
| `provider` / `model` | 否 | 显式模型路由；缺省时使用 Host 默认模型。 |
| `reasoningEffort` | 否 | 推理强度，随 `provider` / `model` 一起传递。 |

成功响应为 `{ "ok": true, "text": "<润色后的提示词>" }`；失败响应为 `{ "ok": false, "error": { "code": "...", "message": "..." } }`。

## 配置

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

## 实现方式

- Host 半部为 Node.js ESM（`index.js`），由 DSH 宿主加载，通过 `webServer` 注册路由、通过 `llm` 发起模型调用。
- Client 半部为浏览器端 ESM（`client.js`），由 Web GUI 的 `window.__ModuleLoader__` 加载，使用宿主提供的 `react`，不引入第三方组件库。
- 样式由 Client 半部注入 `<style>`，颜色使用 DSH 的 `--dsw-*` 主题变量，跟随明暗主题。
- 没有第三方运行时依赖，也没有构建步骤。

## 本地检查与测试

无需安装依赖，在本目录运行：

```bash
node --check index.js
node --check client.js
```

Prompt Polisher 目前没有自动化测试。本地验证使用 Node.js v24.16.0；其他 Node.js / DSH 版本尚未声明或验证。

## 待补充

- **许可证**：仓库当前没有 `LICENSE` 文件，许可证待确认。
- **兼容版本**：`package.json` 没有声明 `engines` 或 DSH 版本要求，最低兼容版本待补充。
- **更细的验证记录**：见 [README.md](README.md) 的 “Verification status” 章节。
