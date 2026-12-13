# dsh-sidechat-rename

Adds a **Rename** entry for side-conversation tabs in the right Sidebar of
[DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness).

The official side-conversation plugin exposes renaming only through its own
context-menu target, which the right Sidebar's tab menu does not reach, so tabs
keep the default name. This plugin registers the same action on the public `tab`
context menu instead.

## Behaviour

- Right-click a side-conversation tab → **重命名侧边对话 / Rename side conversation**
- A small dialog pre-fills the current title; Enter submits, Esc cancels
- Renaming calls the public `remote.session.rename` endpoint, so tabs, titles, and
  the session list all update together
- Non-sidechat tabs (files, terminals, browsers) are unaffected

## Compatibility

| DSH | Plugin |
|---|---|
| `>=0.3.0-rc.1 <0.4.0` | 1.0.0 |

The manifest declares `engines.dsh`. DSH refuses the bundle instead of loading it
when the range does not match, so a future 0.4 needs an explicit update here
rather than failing at runtime.

Only public surfaces are used: the `tab` context-menu target, the
`dsh-resource://sidechat/session/<id>` content address, and `remote.session.rename`.
No CSS class names or private plugin internals are touched; if the context-menu or
remote services are unavailable the plugin registers nothing and does not affect
startup.

## Install

Through the **Plugins** page: **Add**, enter this repository's directory path (or a
published spec), install, then enable **sidechat-rename**.

Restart DSH after installing, so the bundle's host row is composed.

## Files

- `client.js` — the context-menu item and the rename dialog
- `index.js` — host half (no-op; the feature is client-side)
- `cordis.patch.yml` — bundle row

## License

MIT
