# Prompt Polisher (`@local/prompt-polisher`)

A Workspace plugin bundle for the DeepSeek Harness Web GUI.

> 中文文档：[**README_zh.md**](README_zh.md) —— 完整的中文说明（功能、目录与文件、安装、使用方式、接口、配置、实现方式与本地检查）。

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

## Usage

> The pictures below are illustrations rendered from this plugin's own
> stylesheet, not captures of a running app.

The chip sits at the left end of the composer tool row, next to the model
selector:

![The Polish chip in the composer tool row](docs/images/usage-chip.png)

1. Open or start a Session and select the model to polish with. When the Session
   has no model selected, the Host's default model is used.
2. Type the prompt you want rewritten. Do not attach file or session references —
   the chip is disabled for those drafts.
3. Click **Polish**. The chip shows a spinner and stays disabled until the
   answer arrives.
4. The polished text replaces the draft as soon as the request finishes.

If you edit the draft while the request is running, the result is **not** applied
automatically. An **应用润色结果** (use the polished prompt) button and a short
notice appear beside the chip instead:

![The apply button shown when the draft changed during polishing](docs/images/usage-apply.png)

Click that button to accept the result, or keep typing to discard it.

The chip stays disabled when the draft is empty or whitespace only, when the
draft carries file or session reference chips, when the composer is submitting a
message, and while a request is already running.

Failures surface as a short status beside the chip — with the Chinese locale
these read `润色失败`, `草稿已修改，未自动替换`, `润色超时，请重试`, or
`无法连接润色服务`.

## Pieces

| File | Role |
|---|---|
| `index.js` | Host half: registers `POST /plugin/prompt-polisher/polish` on `ctx.webServer`, streams `ctx.llm.prepareCall(...)` → `call.stream(...)`, and returns the rewritten prompt. |
| `client.js` | Client half: locale dictionaries, component-local styles, and the `conversation.input.right` chip. |
| `cordis.patch.yml` | Inserts the `prompt-polisher` Loader row. |
| `locale/*.json` | Plugin Manager display metadata (zh/en). |
| `icon.svg` | Bundle icon. |
| `docs/images/*.png` | Pictures used by the usage section. |
| [`README.md`](README.md) | This English document. |
| [`README_zh.md`](README_zh.md) | The Simplified Chinese document (功能、安装、使用方式、接口、配置等). |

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
