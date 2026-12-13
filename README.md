# dsh-sidechat-rename

Rename and archive **side conversations** from the right Sidebar of
[DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness).

The official side-conversation plugin exposes renaming only through its own
context-menu target, which the right Sidebar's tab menu and the composer's
conversation switcher do not reach, so side conversations keep their default
names. This plugin adds the missing entries.

## Behaviour

- Right-click a side-conversation **tab** in the right Sidebar →
  **重命名侧边对话 / Archive**
- Right-click a row in the composer's **conversation switcher**
  (`main` / `Side conversation (1)`, …) → the same menu
- Rename pre-fills the current title; Enter submits, Esc cancels
- Rename calls the public `remote.session.rename` endpoint, so tabs, titles and
  the session list update together
- Archive calls the public `uiWorkspace.archiveSession` endpoint; the side
  conversation is archived and can be restored from the session list's archive
  view
- Other tabs (files, terminals, browsers) are unaffected

## How it reaches each surface

| Surface | Mechanism |
|---|---|
| Right Sidebar tab | public `tab` context-menu target, matched by the tab's `dsh-resource://sidechat/session/<id>` address |
| Switcher rows | capture-phase `contextmenu` listener; the row is matched by its text (`Side conversation (n)`), then resolved to a session through the live `sessions` snapshot |

The switcher rows are plain menu items without a context target, so the generic
context-menu service cannot see them; the DOM listener matches by text rather
than by CSS class names, which change on every DSH build.

## Compatibility

| DSH | Plugin |
|---|---|
| `>=0.3.0-rc.1 <0.4.0` | 1.2.0 |

The manifest declares `engines.dsh`. DSH refuses the bundle instead of loading it
when the range does not match, so a future 0.4 needs an explicit update here
rather than failing at runtime.

Services are resolved with `ctx.get('remote.session')` / `ctx.get('uiWorkspace')`:
namespaced services cannot be reached through property chains from another
plugin's fiber. If a service is missing the menu still opens and reports the
problem instead of throwing.

## Install

Through the **Plugins** page: **Add**, enter this directory's path (or a published
spec), install, then enable **sidechat-rename**. Restart DSH afterwards so the
bundle's host row is composed.

## Files

- `client.js` — context-menu items, the switcher listener, the rename dialog
- `index.js` — host half (no-op; the feature is client-side)
- `cordis.patch.yml` — bundle row

## License

MIT
