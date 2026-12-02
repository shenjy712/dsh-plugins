window.__ModuleLoader__.load({
  id: '@local/prompt-polisher',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    /** Dictionary namespace owned by this plugin. */
    const NS = 'prompt-polisher'
    /** Same-origin endpoint registered by the Host half. */
    const ENDPOINT = '/plugin/prompt-polisher/polish'
    /** Client-side backstop for the Host's own deadline. */
    const REQUEST_TIMEOUT_MS = 120000

    const zh = {
      'action.label': '润色',
      'action.busy': '润色中',
      'action.title': '用当前选择的模型润色输入框里的提示词',
      'action.titleEmpty': '先输入要润色的提示词',
      'action.titleBusy': '正在润色当前提示词…',
      'action.titleRefs': '输入框含文件或会话引用，暂不支持润色',
      'action.titleFrozen': '输入框正在提交，暂不能润色',
      'action.retry': '重试',
      'apply.label': '应用润色结果',
      'apply.title': '草稿在润色期间被修改，点击应用这份润色结果',
      'error.failed': '润色失败',
      'error.changed': '草稿已修改，未自动替换',
      'error.empty': '模型没有返回可用的提示词',
      'error.network': '无法连接润色服务',
      'error.timeout': '润色超时，请重试',
    }

    const en = {
      'action.label': 'Polish',
      'action.busy': 'Polishing',
      'action.title': 'Polish the composer prompt with the selected model',
      'action.titleEmpty': 'Type a prompt to polish first',
      'action.titleBusy': 'Polishing the current prompt…',
      'action.titleRefs': 'Composer file or session references are not polished',
      'action.titleFrozen': 'The composer is submitting right now',
      'action.retry': 'Retry',
      'apply.label': 'Use polished prompt',
      'apply.title': 'The draft changed while polishing; click to use this result',
      'error.failed': 'Polishing failed',
      'error.changed': 'Draft changed, not replaced',
      'error.empty': 'The model returned no usable prompt',
      'error.network': 'Cannot reach the polishing service',
      'error.timeout': 'Polishing timed out, try again',
    }

    const CSS = [
      '.ppol-wrap{display:inline-flex;align-items:center;gap:6px;min-width:0}',
      '.ppol-btn{display:inline-flex;align-items:center;gap:4px;height:28px;min-width:28px;padding:0 8px;border:none;',
      'border-radius:8px;background:transparent;color:var(--dsw-alias-label-secondary);font-size:13px;font-weight:500;',
      'line-height:20px;font-family:inherit;cursor:pointer;white-space:nowrap;flex:none}',
      '.ppol-btn:hover:not(:disabled){background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary)}',
      '.ppol-btn:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-brand-primary));outline-offset:2px}',
      '.ppol-btn:disabled{opacity:.55;cursor:default}',
      '.ppol-btn[data-busy=true] .ppol-glyph{color:var(--dsw-alias-brand-primary)}',
      '.ppol-glyph{display:inline-flex;flex:none;width:14px;height:14px;color:currentColor}',
      '.ppol-glyph svg{display:block;width:100%;height:100%}',
      '.ppol-spin{transform-origin:50% 50%;animation:ppol-spin 1s linear infinite}',
      '.ppol-apply{height:28px;padding:0 8px;border:1px solid var(--dsw-alias-border-l1);border-radius:8px;background:transparent;',
      'color:var(--dsw-alias-label-secondary);font-size:12px;font-weight:500;line-height:18px;font-family:inherit;cursor:pointer;',
      'white-space:nowrap;flex:none}',
      '.ppol-apply:hover{background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary)}',
      '.ppol-apply:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-brand-primary));outline-offset:2px}',
      '.ppol-status{color:var(--dsw-alias-state-error-primary);font-size:12px;line-height:18px;max-width:140px;',
      'overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '@keyframes ppol-spin{to{transform:rotate(360deg)}}',
    ].join('')

    /** A sparkle mark for the action: four points around one small accent. */
    function SparkleGlyph() {
      return h('span', { className: 'ppol-glyph', 'aria-hidden': true },
        h('svg', { viewBox: '0 0 16 16', width: 14, height: 14, fill: 'currentColor' },
          h('path', { d: 'M7.2 1.4c.22-.5.93-.5 1.15 0l1.03 2.35c.06.14.17.25.31.31l2.35 1.03c.5.22.5.93 0 1.15l-2.35 1.03a.72.72 0 0 0-.31.31L8.35 9.93c-.22.5-.93.5-1.15 0L6.17 7.58a.72.72 0 0 0-.31-.31L3.51 6.24c-.5-.22-.5-.93 0-1.15l2.35-1.03c.14-.06.25-.17.31-.31z' }),
          h('path', { d: 'M12.3 9.6c.13-.3.56-.3.69 0l.55 1.28c.03.08.1.14.17.17l1.28.55c.3.13.3.56 0 .69l-1.28.55a.39.39 0 0 0-.17.17l-.55 1.28c-.13.3-.56.3-.69 0l-.55-1.28a.39.39 0 0 0-.17-.17l-1.28-.55c-.3-.13-.3-.56 0-.69l1.28-.55a.39.39 0 0 0 .17-.17z' }),
        ),
      )
    }

    /** Circular progress mark shown while a request is in flight. */
    function BusyGlyph() {
      return h('span', { className: 'ppol-glyph ppol-spin', 'aria-hidden': true },
        h('svg', { viewBox: '0 0 16 16', width: 14, height: 14 },
          h('circle', { cx: 8, cy: 8, r: 6, fill: 'none', stroke: 'currentColor', strokeWidth: 2, opacity: 0.25 }),
          h('path', { d: 'M14 8a6 6 0 0 0-6-6', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' }),
        ),
      )
    }

    /**
     * Compact control left of the composer's model selector: rewrite the draft
     * with the Session's selected model and replace it once the answer lands.
     */
    function PolishChip(props) {
      const { inputActions, sessionId, useInput, useProjection, t } = props
      const draft = useInput((state) => state.draft)
      const phase = useInput((state) => state.phase)
      const hasReferences = useInput((state) => Array.isArray(state.occurrences) && state.occurrences.length > 0)
      const selection = useProjection('modelSelection')

      const [busy, setBusy] = React.useState(false)
      const [failure, setFailure] = React.useState(null)
      const [pendingText, setPendingText] = React.useState(null)

      const draftRef = React.useRef(draft)
      const selectionRef = React.useRef(selection)
      const runRef = React.useRef(0)
      const abortRef = React.useRef(null)
      draftRef.current = draft
      selectionRef.current = selection

      React.useEffect(() => () => {
        runRef.current += 1
        abortRef.current?.abort()
        abortRef.current = null
      }, [])

      React.useEffect(() => {
        if (failure === null) return undefined
        const timer = setTimeout(() => setFailure(null), 8000)
        return () => clearTimeout(timer)
      }, [failure])

      const text = typeof draft === 'string' ? draft : ''
      const trimmed = text.trim()
      const frozen = phase === 'claimed' || phase === 'adjudicating' || phase === 'submitting' || phase === 'frozen'
      const disabled = busy || trimmed === '' || hasReferences || frozen
      const reason = busy
        ? t('action.titleBusy')
        : hasReferences
          ? t('action.titleRefs')
          : frozen
            ? t('action.titleFrozen')
            : trimmed === ''
              ? t('action.titleEmpty')
              : t('action.title')

      const polish = async () => {
        const source = (draftRef.current ?? '').trim()
        if (source === '') return
        const token = runRef.current + 1
        runRef.current = token
        const controller = new AbortController()
        abortRef.current = controller
        const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)
        setBusy(true)
        setFailure(null)
        setPendingText(null)
        try {
          const selected = selectionRef.current
          const route = selected === undefined || selected === null
            ? null
            : selected.next ?? selected.lastUsed
          const body = { text: source }
          if (typeof sessionId === 'string' && sessionId !== '') body.sessionId = sessionId
          if (route !== null && typeof route === 'object') {
            if (typeof route.provider === 'string') body.provider = route.provider
            if (typeof route.model === 'string') body.model = route.model
            if (typeof route.reasoningEffort === 'string') body.reasoningEffort = route.reasoningEffort
          }
          const response = await fetch(ENDPOINT, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify(body),
            signal: controller.signal,
          })
          let payload = null
          try {
            payload = await response.json()
          } catch {
            payload = null
          }
          if (token !== runRef.current) return
          if (!response.ok || payload === null || payload.ok !== true) {
            const detail = payload?.error?.message
            setFailure({
              label: t('error.failed'),
              message: typeof detail === 'string' && detail !== '' ? detail : `${t('error.failed')} (HTTP ${response.status})`,
            })
            return
          }
          const polished = typeof payload.text === 'string' ? payload.text.trim() : ''
          if (polished === '') {
            setFailure({ label: t('error.empty'), message: t('error.empty') })
            return
          }
          if ((draftRef.current ?? '').trim() !== source) {
            setPendingText(polished)
            setFailure({ label: t('error.changed'), message: t('error.changed') })
            return
          }
          inputActions.setDraft(polished)
        } catch (error) {
          if (token !== runRef.current) return
          const aborted = controller.signal.aborted
          setFailure(aborted
            ? { label: t('error.timeout'), message: t('error.timeout') }
            : { label: t('error.network'), message: t('error.network') })
        } finally {
          clearTimeout(timer)
          if (abortRef.current === controller) abortRef.current = null
          if (token === runRef.current) setBusy(false)
        }
      }

      const applyPending = () => {
        if (pendingText === null) return
        inputActions.setDraft(pendingText)
        setPendingText(null)
        setFailure(null)
      }

      return h('span', { className: 'ppol-wrap' },
        pendingText === null ? null : h('button', {
          type: 'button',
          className: 'ppol-apply',
          title: t('apply.title'),
          onMouseDown: (event) => event.preventDefault(),
          onClick: applyPending,
        }, t('apply.label')),
        failure === null ? null : h('span', {
          className: 'ppol-status',
          role: 'status',
          title: failure.message,
        }, failure.label),
        h('button', {
          type: 'button',
          className: 'ppol-btn',
          'data-busy': busy ? 'true' : 'false',
          'aria-label': busy ? t('action.busy') : t('action.label'),
          'aria-busy': busy ? 'true' : undefined,
          'aria-disabled': disabled && !busy ? 'true' : undefined,
          disabled,
          title: reason,
          onMouseDown: (event) => event.preventDefault(),
          onClick: () => {
            if (disabled) return
            void polish()
          },
        },
        busy ? h(BusyGlyph) : h(SparkleGlyph),
        h('span', null, busy ? t('action.busy') : t('action.label')),
        ),
      )
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => {
          if (typeof document === 'undefined') return () => {}
          const tag = document.createElement('style')
          tag.dataset.plugin = '@local/prompt-polisher'
          tag.textContent = CSS
          document.head.appendChild(tag)
          return () => {
            tag.remove()
          }
        }, 'prompt-polisher: styles')
        ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'prompt-polisher: dictionaries')
        const t = ctx.locale.bind(NS)
        ctx.slots.inject('conversation.input.right', () => ctx.slots.register({
          name: 'conversation.input.right',
          id: '@local/prompt-polisher',
          order: 10,
          locale: NS,
        }, (props) => h(PolishChip, { ...props, t })))
      },
    }
  },
})
