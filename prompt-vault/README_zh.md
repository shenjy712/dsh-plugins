# 提示词收藏（Prompt Vault，`@local/prompt-vault`）

面向 DeepSeek Harness Web GUI 的 Workspace 插件包。

> 英文文档：[**README.md**](README.md)

## 功能

在输入框工具行、润色按钮左侧加入一个 **提示词 / Prompts** 按钮（槽位 `conversation.input.right`，`order: 9`）。点击后打开提示词面板，支持：

- **新增**：填写标题与正文，保存后立即出现在列表顶部；
- **浏览与搜索**：按标题或正文内容过滤；
- **插入**：点击某条提示词，将其正文追加到当前草稿末尾（保留已有内容，以空行分隔）；
- **复制**：将提示词正文复制到剪贴板；
- **编辑 / 删除**：编辑使用弹窗；删除需要二次确认。

面板、弹窗、按钮、输入框和轻提示均复用 DSH Client 的组件规范与 `--dsw-alias-*` 主题变量，在明暗主题下保持与 Web GUI 一致。

## 目录与文件

| 路径 | 作用 |
|---|---|
| [`index.js`](index.js) | Host 半部：注册认证路由 `GET/POST /api/prompt-vault`，处理列表、新增、更新、删除。 |
| [`store.js`](store.js) | 本地 JSON 存储：校验、串行化写入、原子替换、损坏文件隔离。 |
| [`client.js`](client.js) | Client 半部：词典、样式、工具栏按钮、面板、表单/确认弹窗和 Toast。 |
| [`cordis.patch.yml`](cordis.patch.yml) | 向 Loader 插入 `prompt-vault` 行。 |
| [`package.json`](package.json) | 包清单：导出入口、随包文件、`dsh.bundle` / `dsh.client` 元数据。 |
| [`locale/`](locale/) | 插件管理器中显示的中英文标题与描述。 |
| [`docs/DETAIL.md`](docs/DETAIL.md) | 功能、外观、数据与限制的详细说明。 |
| [`test/`](test/) | 存储、路由和 Client 注册的自动化测试。 |
| [`icon.svg`](icon.svg) | 插件图标。 |
| `docs/images/*.png` | 使用方式一节引用的示意图。 |
| [`README.md`](README.md) | 该插件的英文说明与验证记录。 |
| [`README_zh.md`](README_zh.md) | 该插件的中文说明与验证记录。 |

## 安装

1. 启动 DSH 并打开 Web GUI。
2. 在插件管理入口选择 **Add plugin**，然后选择本目录（目录中应包含 `package.json`）。
3. 若工具行没有立即出现「提示词」按钮，刷新页面。

也可以在已安装 `plugin_manager` 工具的 Agent 会话中执行：

```text
plugin_manager install_bundle target=<仓库绝对路径>/prompt-vault
```

Windows 示例：

```text
plugin_manager install_bundle target=E:\github\dsh-plugins\prompt-vault
```

本仓库不是 npm workspace，根目录没有 `package.json`；请安装本目录，而不是仓库根目录。安装按插件独立进行，可以只安装本插件；两个插件可以同时安装。本插件不能独立启动，必须由 DSH 加载。

## 使用方式

> 下面的图片是按本插件自身样式表渲染的示意图，不是运行时的真实截图。

「提示词」按钮位于输入框工具行左端、润色按钮左侧；点击后在输入框上方打开面板：

![提示词按钮与展开的面板](docs/images/usage-panel.png)

1. 打开或新建一个会话。
2. 点击工具行中的「提示词」按钮。
3. 点击面板底部的「新增」，填写标题和正文，然后「保存」；新提示词立即出现在列表顶部。

![新增 / 编辑弹窗](docs/images/usage-form.png)

保存之后，列表支持以下操作：

| 操作 | 说明 |
|---|---|
| **插入** | 点击某一行的标题或正文区域，正文会追加到输入框草稿末尾；已有内容会保留，两者之间以空行分隔。面板随即关闭，焦点回到输入框。 |
| **复制** | 悬停一行，点击右侧的复制图标；顶部出现「已复制」轻提示。 |
| **编辑** | 悬停一行，点击铅笔图标，修改后「保存」。 |
| **删除** | 悬停一行，点击垃圾桶图标，在「删除这条？」弹窗中确认。 |
| **搜索** | 在搜索框输入关键词，按标题和正文过滤（不区分大小写），头部计数变为「已显示/总数 条」。 |
| **关闭** | 按 `Esc`、点击面板外部，或再次点击「提示词」。 |

限制：标题最多 120 字符，正文最多 20,000 字符，最多保存 500 条；达到上限后「新增」按钮禁用。

数据保存在本机，关闭面板、刷新页面或重启应用后仍然保留。

## 数据位置

```text
<DSH_PROFILE_DIR>/data/prompt-vault.json
```

当 Host 没有 profile 时，使用 `<DSH_HOME>/data/prompt-vault.json`；若 `DSH_HOME` 也未设置，则使用 `~/.dsh/data/prompt-vault.json`。

文件结构为 `{ "version": 1, "prompts": [...] }`。写入采用「临时文件 + 原子重命名」；如果文件损坏，会被改名为 `.corrupt-<时间戳>` 保留，插件以空收藏启动，而不是报错。

限制：最多 500 条；标题最多 120 字符；正文最多 20,000 字符。数据仅保存在本机，没有账号体系或云同步。

## 接口与范围

- `GET /api/prompt-vault`：返回全部提示词；
- `POST /api/prompt-vault`：通过 `action` 执行 `create`、`update` 或 `delete`；
- 路由挂在 Web GUI 的认证 `/api` 通道上，请求体上限 256 KiB，响应不缓存。

当前范围仅覆盖本地持久化、列表/搜索、插入/复制、编辑和删除；不提供导入/导出、标签、排序、跨设备同步或多人协作。

## 实现方式

- Host 半部为 Node.js ESM（`index.js`），由 DSH 宿主加载，通过 `connection` 的认证 `/api` 通道注册路由；`store.js` 负责本地 JSON 持久化。
- Client 半部为浏览器端 ESM（`client.js`），由 Web GUI 的 `window.__ModuleLoader__` 加载，使用宿主提供的 `react` / `react-dom`，不引入第三方组件库。
- 样式由 Client 半部注入 `<style>`，颜色使用 DSH 的 `--dsw-*` / `--dsh-*` 主题变量，跟随明暗主题。
- 没有第三方运行时依赖，也没有构建步骤。

## 本地检查与测试

无需安装依赖，在本目录运行。

语法检查：

```bash
node --check index.js
node --check client.js
node --check store.js
```

运行测试：

```bash
node --test "test/*.test.mjs"
```

测试使用 Node.js 内置的 `node:test` 与 `node:assert`，没有测试框架依赖。测试覆盖存储的增删改查、校验与损坏文件恢复，`/api/prompt-vault` 路由契约，以及 Client 半部的模块 ID、词典、样式生命周期、portal 容器和槽位注册。本地验证使用 Node.js v24.16.0，全部 8 项测试通过；其他 Node.js / DSH 版本尚未声明或验证。

## 待补充

- **许可证**：仓库当前没有 `LICENSE` 文件，许可证待确认。
- **兼容版本**：`package.json` 没有声明 `engines` 或 DSH 版本要求，最低兼容版本待补充。
- **更细的验证记录**：见 [README.md](README.md) 的 “Verification status” 章节。
