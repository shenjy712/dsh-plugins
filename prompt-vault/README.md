# Prompt Vault (`@local/prompt-vault`)

A Workspace plugin bundle for the DeepSeek Harness Web GUI.

> 中文文档：[**README_zh.md**](README_zh.md) —— 完整的中文说明（功能、目录与文件、安装、使用方式、数据位置、接口与范围、本地检查）。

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
| [`README.md`](README.md) | This English document. |
| [`README_zh.md`](README_zh.md) | The Simplified Chinese document (功能、安装、使用方式、数据位置等). |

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
