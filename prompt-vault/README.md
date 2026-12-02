# Prompt Vault (`@local/prompt-vault`)

A Workspace plugin bundle for the DeepSeek Harness Web GUI.

## What it does

A **提示词 / Prompts** control appears in the composer tool row
(`conversation.input.right`), immediately to the left of the Prompt Polisher
chip. It opens a panel where you can:

- **add** a prompt with a title and text;
- **browse** saved prompts, with search over title and text;
- **insert** a prompt by appending it to the composer draft, or **copy** it;
- **edit** or **delete** existing prompts (delete asks once for confirmation).

The panel, dialogs, buttons, fields, and toast reuse the Harness Client's own
component recipes and `--dsw-alias-*` tokens, so the plugin looks and behaves
like a native part of the Web GUI in both light and dark themes.

The data is one local JSON document, so reloading the page or restarting the app
does not lose anything.

## Use it

1. Open the Web GUI and select or start a Session.
2. Click **提示词** in the composer toolbar, immediately left of the Polish chip.
3. Click **新增** at the bottom of the panel, enter a title and the prompt text,
   then **保存**.
4. Close the panel, reload the page (or restart the app), and open the panel
   again — the prompt is still listed.
5. Click a prompt row to append its text to the composer draft; hover the row to
   copy, edit, or delete it.

## Pieces

| File | Role |
|---|---|
| `index.js` | Host half: registers `GET/POST /api/prompt-vault` on the authenticated Web carrier. |
| `store.js` | Validated JSON-file store with serialized, atomic writes. |
| `client.js` | Client half: locale dictionaries, Harness-native styles, the toolbar control, the portaled panel, form/confirm dialogs, and toast. |
| `cordis.patch.yml` | Inserts the `prompt-vault` Loader row. |
| `locale/*.json` | Plugin Manager display metadata (zh/en). |
| `docs/DETAIL.md` | The bundle's detail page. |
| `icon.svg` | Bundle icon. |

## Data location

```text
<DSH_PROFILE_DIR>/data/prompt-vault.json
```

When the Host runs without a profile, `<DSH_HOME>/data/prompt-vault.json` (or
`~/.dsh/data/prompt-vault.json`) is used. The file holds
`{ "version": 1, "prompts": [...] }`; titles are capped at 120 characters,
bodies at 20,000 characters, and the vault at 500 prompts. Writes use a temporary
file plus an atomic rename, and an unreadable document is moved aside instead of
blocking the feature.

## Install

From the DSH Web GUI: **Plugins → Add plugin**, then choose this directory
(`E:\vibe-coding\prompt-vault`). Or, from an agent session with the
`plugin_manager` tool:

```text
plugin_manager install_bundle target=E:\vibe-coding\prompt-vault
```

No build step and no third-party dependencies are involved. Refresh the page if
the control does not appear in an already open tab.

## Scope

Only the requested MVP: local persistence, list, search, insert/copy, edit, and
delete. No account system, cloud sync, tags, import/export, or reordering.

## Verification status

- `node --check index.js store.js client.js` passes; both locale files and the
  patch parse; `icon.svg` is well-formed XML.
- `test/store.test.mjs`, `test/route.test.mjs`, and
  `test/client-registration.test.mjs` (8 tests) cover create/list across a fresh
  store, update, delete, validation, corrupt-document recovery, the
  `GET/POST /api/prompt-vault` contract, and the Client half's module id,
  dictionaries, style lifetime, portal container, and
  `conversation.input.right` registration.
- Installed into the `desktop` profile; the Host row `include:prompt-vault` is
  active and `GET /api/prompt-vault` answers `401` without a browser cookie
  rather than `404`, confirming the authenticated route is mounted.
- The UI was re-styled against the Harness Client's own recipes and token names
  (composer chip, menu popover, list rows, Modal, settings fields, Button, icon
  actions, Toast); the Client half imports no Harness Client package and its
  stylesheet references only `--dsw-*` / `--dsh-*` variables.
- Insertion uses the documented `inputActions.setDraft` write path and appends
  to the current draft; the Composer exposes no public caret/selection API, so
  the plugin does not attempt to restore one.
- A UI/UX review was run against the user goal. Its blocking findings were
  fixed: insertion now uses the public `setDraft` face, the popover no longer
  sits above an open dialog, dialogs keep focus and footer padding, the dirty
  check compares against the opening baseline, the destructive dialog is not
  pre-focused, and the icons/toast/keyboard model follow the Harness recipes.
- Not verified in this session: the live slot rendering inside the running Web
  GUI, its light/dark appearance beside a host page, and the real
  click-to-insert path, because the session has no browser control. The module
  route serves `client.js` from disk with `cache-control: no-cache`, so a page
  refresh picks up the new code.

---

## 中文说明

### 功能

在输入框工具行、润色按钮左侧加入一个 **提示词 / Prompts** 按钮（槽位 `conversation.input.right`，`order: 9`）。点击后打开提示词面板，支持：

- **新增**：填写标题与正文，保存后立即出现在列表顶部；
- **浏览与搜索**：按标题或正文内容过滤；
- **插入**：点击某条提示词，将其正文追加到当前草稿末尾（保留已有内容，以空行分隔）；
- **复制**：将提示词正文复制到剪贴板；
- **编辑 / 删除**：编辑使用弹窗；删除需要二次确认。

面板、弹窗、按钮、输入框和轻提示均复用 DSH Client 的组件规范与 `--dsw-alias-*` 主题变量，在明暗主题下保持与 Web GUI 一致。

### 目录与文件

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
| [`README.md`](README.md) | 该插件的详细说明与验证记录。 |

### 安装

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

### 使用方式

1. 安装插件并刷新页面。
2. 打开或新建一个会话。
3. 点击工具行中的「提示词」按钮。
4. 点击面板底部的「新增」，填写标题和正文，保存。
5. 在搜索框输入关键词可按标题或正文过滤。
6. 点击列表中的一行，将其追加到输入框；悬停一行可复制、编辑或删除。
7. 关闭面板或刷新页面后，收藏内容仍然保留。

### 数据位置

```text
<DSH_PROFILE_DIR>/data/prompt-vault.json
```

当 Host 没有 profile 时，使用 `<DSH_HOME>/data/prompt-vault.json`；若 `DSH_HOME` 也未设置，则使用 `~/.dsh/data/prompt-vault.json`。

文件结构为 `{ "version": 1, "prompts": [...] }`。写入采用「临时文件 + 原子重命名」；如果文件损坏，会被改名为 `.corrupt-<时间戳>` 保留，插件以空收藏启动，而不是报错。

限制：最多 500 条；标题最多 120 字符；正文最多 20,000 字符。数据仅保存在本机，没有账号体系或云同步。

### 接口与范围

- `GET /api/prompt-vault`：返回全部提示词；
- `POST /api/prompt-vault`：通过 `action` 执行 `create`、`update` 或 `delete`；
- 路由挂在 Web GUI 的认证 `/api` 通道上，请求体上限 256 KiB，响应不缓存。

当前范围仅覆盖本地持久化、列表/搜索、插入/复制、编辑和删除；不提供导入/导出、标签、排序、跨设备同步或多人协作。

### 实现方式

- Host 半部为 Node.js ESM（`index.js`），由 DSH 宿主加载，通过 `connection` 的认证 `/api` 通道注册路由；`store.js` 负责本地 JSON 持久化。
- Client 半部为浏览器端 ESM（`client.js`），由 Web GUI 的 `window.__ModuleLoader__` 加载，使用宿主提供的 `react` / `react-dom`，不引入第三方组件库。
- 样式由 Client 半部注入 `<style>`，颜色使用 DSH 的 `--dsw-*` / `--dsh-*` 主题变量，跟随明暗主题。
- 没有第三方运行时依赖，也没有构建步骤。

### 本地检查与测试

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

### 待补充

- **许可证**：仓库当前没有 `LICENSE` 文件，许可证待确认。
- **兼容版本**：`package.json` 没有声明 `engines` 或 DSH 版本要求，最低兼容版本待补充。
- **更细的验证记录**：见上方 “Verification status” 章节。
