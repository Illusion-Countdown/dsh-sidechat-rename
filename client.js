/**
 * Side-conversation rename entry.
 *
 * The right Sidebar's tab context menu (target `tab`) is extended with a
 * "重命名侧边对话" item whenever the tab is a side conversation, i.e. its
 * contentId is the `dsh-resource://sidechat/session/<id>` address. Renaming
 * goes through the public `remote.session.rename` call the official plugin
 * uses, so no private DOM or class names are involved.
 */
window.__ModuleLoader__.load({
  id: '@local/sidechat-rename',
  factory(require) {
    const PLUGIN_ID = '@local/sidechat-rename'
    const ADDRESS_PREFIX = 'dsh-resource://sidechat/session/'

    /** Read the child session id out of a sidechat tab, or undefined. */
    function sidechatIdOf(tab) {
      if (tab === null || tab === undefined || typeof tab !== 'object') return undefined
      const address = typeof tab.contentId === 'string' ? tab.contentId : undefined
      if (address === undefined || !address.startsWith(ADDRESS_PREFIX)) return undefined
      const encoded = address.slice(ADDRESS_PREFIX.length)
      if (encoded === '' || /[/?#]/u.test(encoded)) return undefined
      try {
        return decodeURIComponent(encoded)
      } catch {
        return undefined
      }
    }

    const DIALOG_CSS = `
.dssr-overlay {
  position: fixed;
  inset: 0;
  z-index: 100000;
  display: flex;
  align-items: center;
  justify-content: center;
  background: color-mix(in srgb, var(--dsw-alias-label-primary, #000) 24%, transparent);
}
.dssr-card {
  width: min(420px, calc(100vw - 48px));
  padding: 18px;
  border-radius: 14px;
  background: var(--dsw-alias-bg-layer-1, #fff);
  color: var(--dsw-alias-label-primary, #1a1a1a);
  box-shadow: 0 18px 48px color-mix(in srgb, var(--dsw-alias-label-primary, #000) 22%, transparent);
  font-size: 14px;
}
.dssr-title {
  font-size: 15px;
  font-weight: 500;
  margin-bottom: 12px;
}
.dssr-input {
  box-sizing: border-box;
  width: 100%;
  padding: 8px 10px;
  border-radius: 8px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(0, 0, 0, 0.16));
  background: var(--dsw-alias-bg-base, #fff);
  color: inherit;
  font: inherit;
  outline: none;
}
.dssr-input:focus {
  border-color: var(--dsw-alias-state-business-primary, #2f75c3);
}
.dssr-error {
  min-height: 18px;
  margin-top: 8px;
  font-size: 12px;
  color: var(--dsw-alias-state-error-primary, #d33);
}
.dssr-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 12px;
}
.dssr-btn {
  padding: 6px 14px;
  border-radius: 8px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(0, 0, 0, 0.16));
  background: transparent;
  color: inherit;
  font: inherit;
  cursor: pointer;
}
.dssr-btn:disabled {
  opacity: 0.5;
  cursor: default;
}
.dssr-primary {
  border-color: transparent;
  background: var(--dsw-alias-state-business-primary, #2f75c3);
  color: #fff;
}
`

    function ensureCss() {
      if (document.querySelector('style[data-plugin="' + PLUGIN_ID + '"]') !== null) return
      const style = document.createElement('style')
      style.dataset.plugin = PLUGIN_ID
      style.textContent = DIALOG_CSS
      document.head.appendChild(style)
    }

    /**
     * Read a service outside the plugin's injected scope. The context menu
     * callback runs on another fiber, where `ctx.remote` throws
     * `cannot get property "remote.session" without inject`; the reflect store
     * lookup with `strict = false` returns the live service regardless.
     */
    function serviceOf(ctx, name) {
      try {
        if (ctx.reflect !== undefined && typeof ctx.reflect.get === 'function') {
          const viaReflect = ctx.reflect.get(name, false)
          if (viaReflect !== undefined && viaReflect !== null) return viaReflect
        }
      } catch { /* reflect unavailable */ }
      try {
        const direct = ctx[name]
        if (direct !== undefined && direct !== null) return direct
      } catch { /* not injected in this scope */ }
      return undefined
    }

    /** Minimal rename dialog; resolves (and closes) when the rename lands. */
    function openRenameDialog(ctx, sessionId, initialTitle, injectedRemote) {
      if (typeof document === 'undefined') return
      ensureCss()

      const overlay = document.createElement('div')
      overlay.className = 'dssr-overlay'
      const card = document.createElement('div')
      card.className = 'dssr-card'
      const heading = document.createElement('div')
      heading.className = 'dssr-title'
      heading.textContent = '重命名侧边对话'
      const input = document.createElement('input')
      input.className = 'dssr-input'
      input.type = 'text'
      input.maxLength = 200
      input.value = typeof initialTitle === 'string' ? initialTitle : ''
      const error = document.createElement('div')
      error.className = 'dssr-error'
      const actions = document.createElement('div')
      actions.className = 'dssr-actions'
      const cancel = document.createElement('button')
      cancel.type = 'button'
      cancel.className = 'dssr-btn'
      cancel.textContent = '取消'
      const submit = document.createElement('button')
      submit.type = 'button'
      submit.className = 'dssr-btn dssr-primary'
      submit.textContent = '重命名'

      const close = () => {
        overlay.remove()
        document.removeEventListener('keydown', onKey, true)
      }

      const run = async () => {
        const title = input.value.trim()
        if (title === '') {
          error.textContent = '名称不能为空'
          return
        }
        submit.disabled = true
        error.textContent = ''
        try {
          const remote = injectedRemote ?? serviceOf(ctx, 'remote')
          if (remote === undefined || remote.session === undefined) {
            error.textContent = '重命名服务不可用（remote 未注入）'
            submit.disabled = false
            return
          }
          const result = await remote.session.rename({ sessionId, title })
          if (result === undefined || result.ok !== true) {
            error.textContent = '重命名失败，请重试'
            submit.disabled = false
            return
          }
          close()
        } catch (reason) {
          error.textContent = reason instanceof Error ? reason.message : String(reason)
          submit.disabled = false
        }
      }

      const onKey = event => {
        if (event.key === 'Escape') {
          event.preventDefault()
          close()
        } else if (event.key === 'Enter' && event.target === input) {
          event.preventDefault()
          run()
        }
      }

      cancel.addEventListener('click', close)
      submit.addEventListener('click', run)
      overlay.addEventListener('mousedown', event => {
        if (event.target === overlay) close()
      })
      document.addEventListener('keydown', onKey, true)

      card.append(heading, input, error, actions)
      actions.append(cancel, submit)
      overlay.append(card)
      document.body.appendChild(overlay)
      input.focus()
      input.select()
    }

    const inject = ['locale', 'contextMenus', 'remote']

    function apply(ctx) {
      if (typeof document === 'undefined') return
      if (ctx.contextMenus === undefined) return
      const remote = serviceOf(ctx, 'remote')

      ctx.effect(() => ctx.contextMenus.register({
        id: 'sidechat-rename.tab',
        target: 'tab',
        order: 150,
        resolve: ({ tab }) => {
          const sessionId = sidechatIdOf(tab)
          if (sessionId === undefined) return []
          return [{
            id: 'sidechat-rename',
            label: '重命名侧边对话',
            icon: { key: 'workspace.rename' },
            separatorBefore: true,
            run: () => openRenameDialog(ctx, sessionId, tab.title, remote),
          }]
        },
      }), 'sidechat-rename: tab context menu')
    }

    return { inject, apply }
  },
})
