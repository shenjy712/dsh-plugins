window.__ModuleLoader__.load({
  id: '@local/prompt-vault',
  factory(require) {
    const React = require('react')
    const { createPortal } = require('react-dom')
    const h = React.createElement

    /** Dictionary namespace owned by this plugin. */
    const NS = 'prompt-vault'
    /** Same-origin authenticated route registered by the Host half. */
    const ROUTE = '/api/prompt-vault'
    const MAX_TITLE = 120
    const MAX_BODY = 20000
    const MAX_PROMPTS = 500

    const zh = {
      'action.label': '提示词',
      'action.title': '打开常用提示词收藏',
      'action.close': '关闭',
      'action.new': '新增',
      'action.cancel': '取消',
      'action.save': '保存',
      'action.saving': '保存中…',
      'action.insert': '插入',
      'action.copy': '复制',
      'action.edit': '编辑',
      'action.delete': '删除',
      'action.retry': '重试',
      'panel.title': '常用提示词',
      'panel.count': '{count} 条',
      'panel.countFiltered': '{shown}/{total} 条',
      'loading': '加载中…',
      'search.placeholder': '搜索标题或内容',
      'empty.title': '还没有收藏的提示词',
      'empty.body': '把常用的指令存下来，下次一键插入或复制。',
      'empty.cta': '新增第一条',
      'empty.search': '没有匹配的提示词',
      'form.newTitle': '新增提示词',
      'form.editTitle': '编辑提示词',
      'form.titleLabel': '标题',
      'form.titlePlaceholder': '例如：代码审查',
      'form.bodyLabel': '提示词内容',
      'form.bodyPlaceholder': '粘贴或输入要反复使用的提示词…',
      'delete.confirm': '删除这条？',
      'error.load': '读取收藏失败',
      'error.save': '保存失败，请重试',
      'error.delete': '删除失败，请重试',
      'error.copy': '复制失败，请手动选择文本',
      'error.insert': '插入失败，请重试',
      'error.expired': '登录状态已失效，请刷新页面',
      'error.unsaved': '有未保存的内容；保存，或点击“取消”放弃修改',
      'error.limit': '最多保存 500 条，请先删除一条',
      'notice.created': '已保存',
      'notice.updated': '已更新',
      'notice.deleted': '已删除',
      'notice.copied': '已复制',
    }

    const en = {
      'action.label': 'Prompts',
      'action.title': 'Open saved prompts',
      'action.close': 'Close',
      'action.new': 'New',
      'action.cancel': 'Cancel',
      'action.save': 'Save',
      'action.saving': 'Saving…',
      'action.insert': 'Insert',
      'action.copy': 'Copy',
      'action.edit': 'Edit',
      'action.delete': 'Delete',
      'action.retry': 'Retry',
      'panel.title': 'Saved prompts',
      'panel.count': '{count} saved',
      'panel.countFiltered': '{shown}/{total}',
      'loading': 'Loading…',
      'search.placeholder': 'Search title or text',
      'empty.title': 'No saved prompts yet',
      'empty.body': 'Keep the instructions you reuse, then insert or copy them in one click.',
      'empty.cta': 'Add the first prompt',
      'empty.search': 'No matching prompts',
      'form.newTitle': 'New prompt',
      'form.editTitle': 'Edit prompt',
      'form.titleLabel': 'Title',
      'form.titlePlaceholder': 'e.g. Code review',
      'form.bodyLabel': 'Prompt text',
      'form.bodyPlaceholder': 'Paste or type the prompt you reuse…',
      'delete.confirm': 'Delete this prompt?',
      'error.load': 'Could not load saved prompts',
      'error.save': 'Could not save, please retry',
      'error.delete': 'Could not delete, please retry',
      'error.copy': 'Copy failed; select the text manually',
      'error.insert': 'Could not insert, please retry',
      'error.expired': 'Your session expired; reload the page',
      'error.unsaved': 'Unsaved changes; save, or choose Cancel to discard them',
      'error.limit': 'At most 500 prompts; delete one first',
      'notice.created': 'Saved',
      'notice.updated': 'Updated',
      'notice.deleted': 'Deleted',
      'notice.copied': 'Copied',
    }

    // Copied from the Harness Client's own component recipes:
    // - composer tool chip: InputBar .select (28px, 13/500, radius 8)
    // - popover: Menu list + input-trigger popup (radius 12, padding 4, shadow-lv3)
    // - list row: Menu item (min-height 40, radius 10)
    // - dialog: primitives Modal (radius 24, mask-1 + mask-blur, 380px)
    // - fields: settings value field (input 34px, radius 8, layer-3)
    // - buttons: primitives Button (radius 18, height 36) and icon actions (28px)
    const CSS = [
      '.pv-root{display:inline-flex;align-items:center;min-width:0}',
      '.pv-trigger{display:inline-flex;align-items:center;gap:6px;height:28px;min-width:28px;padding:0 8px;border:none;',
      'border-radius:8px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:13px;',
      'font-weight:500;line-height:22px;cursor:pointer;white-space:nowrap;flex:none}',
      '.pv-trigger:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}',
      '.pv-trigger[data-open=true]{background:var(--dsw-alias-button-ghost-active-fill);color:var(--dsw-alias-label-primary)}',
      '.pv-trigger:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}',
      '.pv-trigger-label{min-width:0;overflow:hidden;text-overflow:ellipsis}',
      '.pv-trigger-chevron{display:inline-flex;align-items:center;justify-content:center;width:12px;height:12px;flex:none;color:var(--dsw-alias-label-tertiary)}',
      '.pv-trigger-chevron .pv-glyph{width:12px;height:12px}',
      '@container (max-width:560px){.pv-trigger-label{display:none}.pv-trigger{padding:0 6px}}',
      '.pv-glyph{display:inline-flex;flex:none;width:16px;height:16px;color:currentColor}',
      '.pv-glyph svg{display:block;width:100%;height:100%}',
      '.pv-panel{position:fixed;z-index:1100;box-sizing:border-box;display:flex;flex-direction:column;overflow:hidden;padding:4px;',
      'border:1px solid var(--dsw-alias-border-inverted);border-radius:12px;background:var(--dsw-specific-menu);',
      'box-shadow:var(--dsw-shadow-lv3);color:var(--dsw-alias-label-primary);font:inherit;font-size:14px;line-height:22px;text-align:left;',
      '--dsh-scrollbar-thumb:var(--dsw-alias-scrollbar-bg-l2);--dsh-scrollbar-thumb-hover:var(--dsw-alias-scrollbar-hover-l2)}',
      '.pv-search{display:flex;align-items:center;gap:6px;height:32px;padding:0 8px;margin-bottom:4px;flex:none;',
      'border:1px solid var(--dsw-alias-border-l2);border-radius:8px;background:var(--dsw-alias-bg-layer-1);',
      'color:var(--dsw-alias-label-tertiary)}',
      '.pv-search:focus-within{border-color:var(--dsw-alias-brand-primary)}',
      '.pv-search input{flex:1;min-width:0;border:none;outline:none;background:transparent;color:var(--dsw-alias-label-primary);',
      'font:inherit;font-size:14px;line-height:22px}',
      '.pv-search input::placeholder{color:var(--dsw-alias-label-dimmed)}',
      '.pv-group{flex:none;color:var(--dsw-alias-label-tertiary);padding:8px 10px;font-size:12px;line-height:16px}',
      '.pv-list{display:flex;flex-direction:column;min-height:0;overflow-y:auto;overscroll-behavior:contain}',
      '.pv-item{display:flex;align-items:center;gap:4px;min-height:40px;padding:2px 4px 2px 10px;border-radius:10px}',
      '.pv-item:hover,.pv-item:focus-within{background:var(--dsw-alias-interactive-bg-hover)}',
      '.pv-item-main{flex:1;min-width:0;display:flex;flex-direction:column;gap:0;padding:6px 0;border:none;',
      'background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer}',
      '.pv-item-main:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:0;border-radius:6px}',
      '.pv-item-title{font-size:14px;line-height:22px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.pv-item-body{font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.pv-actions{display:flex;align-items:center;flex:none;opacity:0;transition:opacity 80ms}',
      '.pv-item:hover .pv-actions,.pv-item:focus-within .pv-actions{opacity:1}',
      '@media (hover:none){.pv-actions{opacity:1}}',
      '.pv-action{display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;padding:6px;flex:none;',
      'border:none;border-radius:28px;background:transparent;color:var(--dsw-alias-label-tertiary);cursor:pointer}',
      '.pv-action:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-secondary)}',
      '.pv-action-danger:hover{background:var(--dsw-alias-interactive-bg-hover-danger);color:var(--dsw-alias-state-error-primary)}',
      '.pv-action:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:-1px}',
      '.pv-action:disabled{opacity:.4;cursor:default}',
      '.pv-empty{display:flex;flex-direction:column;align-items:center;gap:6px;padding:24px 16px 26px;text-align:center}',
      '.pv-empty-icon{display:flex;align-items:center;justify-content:center;width:32px;height:32px;color:var(--dsw-alias-label-tertiary)}',
      '.pv-empty-icon .pv-glyph{width:24px;height:24px}',
      '.pv-empty-title{color:var(--dsw-alias-label-secondary);font-size:14px;line-height:22px}',
      '.pv-empty-body{max-width:260px;color:var(--dsw-alias-label-tertiary);font-size:12px;line-height:18px}',
      '.pv-footer{flex:none;display:flex;flex-direction:column;margin-top:4px;padding-top:4px;border-top:1px solid var(--dsw-alias-border-l2)}',
      '.pv-menu-item{display:flex;align-items:center;gap:8px;width:100%;min-height:40px;padding:8px 10px;border:none;border-radius:10px;',
      'background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:14px;line-height:22px;text-align:left;cursor:pointer}',
      '.pv-menu-item:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover)}',
      '.pv-menu-item:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:-2px}',
      '.pv-menu-item:disabled{opacity:.4;cursor:not-allowed}',
      '.pv-menu-icon{display:inline-flex;align-items:center;justify-content:center;width:16px;height:16px;flex:none;color:var(--dsw-alias-label-tertiary)}',
      '.pv-status{padding:0 10px 6px;font-size:12px;line-height:18px;flex:none}',
      '.pv-status-error{color:var(--dsw-alias-state-error-primary)}',
      '.pv-modal-root{position:fixed;inset:0;z-index:1000;display:flex;align-items:center;justify-content:center;padding:24px}',
      '.pv-modal-mask{position:absolute;inset:0;background:var(--dsw-alias-bg-mask-1);',
      '-webkit-backdrop-filter:var(--dsw-mask-blur);backdrop-filter:var(--dsw-mask-blur)}',
      '.pv-modal{position:relative;z-index:1;display:flex;flex-direction:column;gap:20px;width:min(380px,100%);',
      'padding:0 0 24px;overflow:hidden;border:1px solid var(--dsw-alias-border-inverted);border-radius:24px;',
      'background:var(--dsw-alias-bg-layer-2);box-shadow:var(--dsw-shadow-lv3)}',
      '.pv-modal-header{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:22px 14px 12px 24px}',
      '.pv-modal-title{margin:0;font-size:16px;line-height:24px;font-weight:500;color:var(--dsw-alias-label-primary)}',
      '.pv-modal-close{display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;flex:none;',
      'border:none;border-radius:8px;background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer}',
      '.pv-modal-close:hover{background:var(--dsw-alias-interactive-bg-hover)}',
      '.pv-modal-close .pv-glyph{width:14px;height:14px}',
      '.pv-modal-close:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}',
      '.pv-modal-body{display:flex;flex-direction:column;gap:12px;min-width:0;padding:0 24px}',
      '.pv-modal-text{margin:0;color:var(--dsw-alias-label-secondary);font-size:14px;line-height:22px;overflow-wrap:anywhere}',
      '.pv-field{display:flex;flex-direction:column;gap:6px}',
      '.pv-field-label{font-size:13px;font-weight:500;line-height:1.5;color:var(--dsw-alias-label-primary)}',
      '.pv-input,.pv-textarea{box-sizing:border-box;width:100%;border:1px solid var(--dsw-alias-border-l2);border-radius:8px;',
      'background:var(--dsw-alias-bg-layer-3);color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;line-height:1.5}',
      '.pv-input{height:34px;padding:0 12px}',
      '.pv-textarea{min-height:160px;max-height:320px;padding:8px 12px;resize:vertical}',
      '.pv-input:focus-visible,.pv-textarea:focus-visible{border-color:var(--dsw-alias-brand-primary);outline:none}',
      '.pv-input::placeholder,.pv-textarea::placeholder{color:var(--dsw-alias-label-dimmed)}',
      '.pv-form-error{margin:0;color:var(--dsw-alias-state-error-primary);font-size:12px;line-height:1.5}',
      '.pv-modal-footer{display:flex;align-items:center;justify-content:flex-end;gap:8px;padding:0 24px}',
      '.pv-btn{display:inline-flex;align-items:center;justify-content:center;gap:4px;height:36px;padding:0 14px;border:none;',
      'border-radius:18px;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:14px;line-height:22px;cursor:pointer}',
      '.pv-btn:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}',
      '.pv-btn:disabled{opacity:.4;cursor:not-allowed}',
      '.pv-btn-outline{border:1px solid var(--dsw-alias-border-l2)}',
      '.pv-btn-outline:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover)}',
      '.pv-btn-primary{background:var(--dsw-alias-button-primary-fill);color:var(--dsw-alias-label-primary-foreground)}',
      '.pv-btn-primary:hover:not(:disabled){background:var(--dsw-alias-button-primary-hover)}',
      '.pv-btn-danger{color:var(--dsw-alias-state-error-primary)}',
      '.pv-btn-danger:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover-danger)}',
      '.pv-toast{position:fixed;top:120px;left:50%;z-index:1100;pointer-events:none;display:flex;align-items:center;gap:10px;',
      'max-width:min(560px,calc(100vw - 48px));padding:12px 16px;border-radius:14px;background:var(--dsw-alias-button-contrast-fill);',
      'color:var(--dsw-alias-label-primary-inverted);font-size:14px;line-height:22px;box-shadow:var(--dsw-shadow-lv3);',
      'transform:translate(-50%);animation:pv-toast-in .16s ease-out,pv-toast-fade 1s ease 3s forwards}',
      '.pv-toast-icon{display:inline-flex;align-items:center;justify-content:center;width:16px;height:16px;flex:none;color:var(--dsw-alias-state-success-primary)}',
      '@keyframes pv-toast-in{from{opacity:0;transform:translate(-50%,-6px)}to{opacity:1;transform:translate(-50%)}}',
      '@keyframes pv-toast-fade{to{opacity:0}}',
      '@media (prefers-reduced-motion:reduce){.pv-toast{animation:pv-toast-fade 1s ease 3s forwards}}',
      '.pv-sr{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}',
    ].join('')

    // Path data copied from the Harness icon set (filled, currentColor) so the
    // artwork matches the native toolbar and dialog icons.
    const ICON_LIST_PEN = [
      'M10.8239 3.54733V4.78443H4.63437V3.54733H10.8239Z',
      'M10.8239 6.12629V7.36338H4.63437V6.12629H10.8239Z',
      'M9.073 8.70524V9.94234H4.63437V8.70524H9.073Z',
      'M9.13321 0.573526C10.0076 0.573525 10.7179 0.572522 11.285 0.63397C11.8645 0.696791 12.3743 0.831648 12.8193 1.1548C13.0776 1.34246 13.3056 1.57047 13.4933 1.82875C13.8164 2.2737 13.9513 2.7836 14.0141 3.36303C14.0755 3.93015 14.0745 4.64049 14.0745 5.51485V6.1757L12.7327 7.5629V5.51485C12.7327 4.61092 12.732 3.9862 12.6803 3.5081C12.6298 3.0427 12.5379 2.79497 12.4083 2.61654C12.3033 2.47211 12.176 2.34472 12.0315 2.23977C11.8531 2.11016 11.6054 2.01823 11.14 1.96777C10.6618 1.91601 10.0372 1.91539 9.13321 1.91539H6.32658C5.42262 1.91539 4.79796 1.91604 4.31983 1.96777C3.85451 2.01819 3.60672 2.11029 3.42827 2.23977C3.28392 2.34465 3.15643 2.47223 3.0515 2.61654C2.9219 2.79496 2.82997 3.04274 2.7795 3.5081C2.72774 3.9862 2.72712 4.61092 2.72712 5.51485V10.023C2.72712 10.9273 2.72773 11.5525 2.7795 12.0307C2.82992 12.4959 2.92205 12.7429 3.0515 12.9213C3.15645 13.0657 3.28384 13.1931 3.42827 13.2981C3.60676 13.4277 3.85408 13.5206 4.31983 13.5711C4.79797 13.6228 5.42259 13.6234 6.32658 13.6234H6.87057L5.57707 14.9593C5.03527 14.9556 4.57031 14.9467 4.17476 14.9039C3.59508 14.841 3.08558 14.7063 2.64048 14.383C2.38215 14.1953 2.15422 13.9684 1.96653 13.7101C1.64319 13.2649 1.50851 12.7546 1.4457 12.1748C1.38432 11.6076 1.38525 10.8974 1.38525 10.023V5.51485C1.38525 4.64049 1.38426 3.93015 1.4457 3.36303C1.50853 2.78363 1.64341 2.27368 1.96653 1.82875C2.15417 1.57059 2.38228 1.34239 2.64048 1.1548C3.08544 0.831805 3.59533 0.696762 4.17476 0.63397C4.74193 0.572552 5.45218 0.573525 6.32658 0.573526H9.13321Z',
      'M14.2193 14.9553H10.0124L11.3744 13.6134H14.2193V14.9553Z',
      'M8.24493 13.3711L7.49015 14.8806C7.40148 15.058 7.58961 15.2461 7.76695 15.1574L9.27651 14.4027L14.6147 9.09934L13.5832 8.06775L8.24493 13.3711Z',
    ]
    const ICON_SEARCH = [
      'M11.894845 6.647401C11.894845 3.725463 9.534486 1.356779 6.623219 1.35657C3.711786 1.35657 1.351635 3.725338 1.351635 6.647401C1.351843 9.569296 3.711911 11.938273 6.623219 11.938273C9.534361 11.938064 11.894637 9.569171 11.894845 6.647401ZM13.245462 6.647401C13.245254 10.317935 10.280401 13.293613 6.623219 13.293821C2.965871 13.293821 0.000204 10.31806 0 6.647401C0 2.976574 2.965746 0 6.623219 0C10.280526 0.000205 13.245462 2.9767 13.245462 6.647401Z',
      'M16.000417 15.041079L15.044449 16.000433L11.530434 12.473588L12.486298 11.514234L16.000417 15.041079Z',
    ]
    const ICON_COPY = [
      'M6.14929 4.02032C7.11197 4.02032 7.87983 4.02016 8.49597 4.07598C9.12128 4.13269 9.65792 4.25188 10.1415 4.53106C10.7202 4.8653 11.2008 5.3459 11.535 5.92462C11.8142 6.40818 11.9334 6.94481 11.9901 7.57012C12.0459 8.18625 12.0458 8.95419 12.0458 9.9168C12.0458 10.8795 12.0459 11.6473 11.9901 12.2635C11.9334 12.8888 11.8142 13.4254 11.535 13.909C11.2008 14.4877 10.7202 14.9683 10.1415 15.3025C9.65792 15.5817 9.12128 15.7009 8.49597 15.7576C7.87984 15.8134 7.11196 15.8133 6.14929 15.8133C5.18667 15.8133 4.41874 15.8134 3.80261 15.7576C3.1773 15.7009 2.64067 15.5817 2.1571 15.3025C1.5784 14.9683 1.09778 14.4877 0.76355 13.909C0.484366 13.4254 0.365184 12.8888 0.308472 12.2635C0.252649 11.6473 0.252808 10.8795 0.252808 9.9168C0.252808 8.95418 0.252664 8.18625 0.308472 7.57012C0.365184 6.94481 0.484366 6.40818 0.76355 5.92462C1.09777 5.34589 1.57839 4.86529 2.1571 4.53106C2.64067 4.25188 3.1773 4.13269 3.80261 4.07598C4.41874 4.02017 5.18666 4.02032 6.14929 4.02032ZM6.14929 5.37774C5.16181 5.37774 4.46634 5.37761 3.92566 5.42657C3.39434 5.47472 3.07859 5.56574 2.83582 5.70587C2.4632 5.92106 2.15354 6.2307 1.93835 6.60333C1.79823 6.8461 1.70721 7.16185 1.65906 7.69317C1.6101 8.23385 1.61023 8.92933 1.61023 9.9168C1.61023 10.9043 1.61009 11.5998 1.65906 12.1404C1.70721 12.6717 1.79823 12.9875 1.93835 13.2303C2.15356 13.6029 2.46321 13.9126 2.83582 14.1277C3.07859 14.2679 3.39434 14.3589 3.92566 14.407C4.46634 14.456 5.16182 14.4559 6.14929 14.4559C7.13682 14.4559 7.83224 14.456 8.37292 14.407C8.90425 14.3589 9.21999 14.2679 9.46277 14.1277C9.83535 13.9126 10.145 13.6029 10.3602 13.2303C10.5004 12.9875 10.5914 12.6717 10.6395 12.1404C10.6885 11.5998 10.6884 10.9043 10.6884 9.9168C10.6884 8.92934 10.6885 8.23384 10.6395 7.69317C10.5914 7.16185 10.5004 6.8461 10.3602 6.60333C10.1451 6.23071 9.83536 5.92107 9.46277 5.70587C9.21999 5.56574 8.90424 5.47472 8.37292 5.42657C7.83224 5.3776 7.13682 5.37774 6.14929 5.37774Z',
      'M9.80164 0.367975C10.7638 0.367975 11.5314 0.36788 12.1473 0.423639C12.7726 0.480307 13.3093 0.598759 13.7928 0.877741C14.3717 1.21192 14.8521 1.69355 15.1864 2.27227C15.4655 2.75574 15.5857 3.29164 15.6425 3.9168C15.6983 4.53301 15.6971 5.3016 15.6971 6.26446V7.82989C15.6971 8.29264 15.6989 8.58993 15.6649 8.84844C15.4668 10.3525 14.401 11.5738 12.9833 11.9988V10.5467C13.6973 10.1903 14.2105 9.49662 14.3192 8.67169C14.3387 8.52347 14.3407 8.3358 14.3407 7.82989V6.26446C14.3407 5.27706 14.3398 4.58149 14.2909 4.04083C14.2428 3.50968 14.1526 3.19372 14.0126 2.95098C13.7974 2.57849 13.4876 2.26869 13.1151 2.05352C12.8724 1.91347 12.5564 1.82237 12.0253 1.77423C11.4847 1.72528 10.7888 1.7254 9.80164 1.7254H7.71472C6.7562 1.72558 5.92665 2.27697 5.52332 3.07891H4.07019C4.54221 1.51132 5.9932 0.368186 7.71472 0.367975H9.80164Z',
    ]
    const ICON_EDIT = [
      'M9.94076 1.34942C10.7047 0.90231 11.6503 0.902415 12.4143 1.34942C12.7061 1.52015 12.9688 1.79118 13.3104 2.13284C13.6521 2.47448 13.9231 2.73721 14.0939 3.02894C14.5408 3.79294 14.5409 4.73856 14.0939 5.50251C13.9231 5.79415 13.652 6.05704 13.3104 6.39861L6.65932 13.0497C6.28068 13.4284 6.00695 13.7108 5.66543 13.9097C5.32391 14.1085 4.94315 14.2074 4.42705 14.3498L3.24394 14.6761C2.77527 14.8054 2.34538 14.9262 2.00131 14.9684C1.65196 15.0112 1.17964 15.0013 0.810764 14.6325C0.441921 14.2637 0.432107 13.7913 0.47486 13.442C0.517035 13.0979 0.6379 12.668 0.767181 12.1993L1.09352 11.0162C1.23588 10.5001 1.33481 10.1193 1.5336 9.77784C1.7325 9.43632 2.0149 9.1626 2.39355 8.78395L9.04466 2.13284C9.38625 1.79126 9.64911 1.52016 9.94076 1.34942ZM15.5427 14.8398H7.55223L8.96707 13.425H15.5427V14.8398ZM3.39382 9.78422C2.965 10.213 2.84244 10.3436 2.75709 10.49C2.67183 10.6366 2.61862 10.8079 2.45733 11.3925L2.13099 12.5756C2.00183 13.0439 1.92194 13.3419 1.88863 13.5536C2.10041 13.5204 2.39872 13.4416 2.86764 13.3123L4.05075 12.9859C4.63544 12.8246 4.80669 12.7715 4.95323 12.6862C5.09968 12.6008 5.23022 12.4783 5.65905 12.0494L10.721 6.98644L8.45577 4.72121L3.39382 9.78422ZM11.7 2.57079C11.3774 2.38198 10.9777 2.38198 10.6551 2.57079C10.5602 2.62647 10.4487 2.72931 10.0449 3.13311L9.45604 3.72094L11.7213 5.98617L12.3102 5.39833C12.7139 4.99457 12.8168 4.88307 12.8725 4.78818C13.0613 4.46561 13.0612 4.06585 12.8725 3.74326C12.8169 3.64827 12.7146 3.53752 12.3102 3.13311C11.9057 2.72863 11.795 2.6264 11.7 2.57079Z',
    ]
    const ICON_TRASH = [
      'M14.4782 4.84067L14.2138 10.1152C14.1102 12.1872 14.067 13.0115 13.3866 13.9607C13.1044 14.3546 12.7498 14.6912 12.3424 14.9535C11.8239 15.2872 11.2415 15.4316 10.5585 15.4998C9.88727 15.5668 9.04946 15.5656 7.99998 15.5656C6.95051 15.5656 6.1127 15.5668 5.44142 15.4998C4.75851 15.4316 4.17602 15.2872 3.65753 14.9535C3.25012 14.6912 2.89559 14.3546 2.61332 13.9607C1.93296 13.0115 1.88979 12.1872 1.78619 10.1152L1.52179 4.84067L2.89006 4.77277L3.15343 10.0463C3.26221 12.2218 3.32452 12.6015 3.72646 13.1624C3.90825 13.4161 4.13686 13.6334 4.39927 13.8023C4.66204 13.9714 5.00263 14.0792 5.57825 14.1367C6.16562 14.1953 6.92298 14.1963 7.99998 14.1963C9.07699 14.1963 9.83434 14.1953 10.4217 14.1367C10.9973 14.0792 11.3379 13.9714 11.6007 13.8023C11.8631 13.6334 12.0917 13.4161 12.2735 13.1624C12.6755 12.6015 12.7378 12.2218 12.8465 10.0463L13.1099 4.77277L14.4782 4.84067ZM5.43011 6.22849H6.7994V11.3909H5.43011V6.22849ZM9.20056 6.22849H10.5699V11.3909H9.20056V6.22849ZM8.53597 0.434431C9.17976 0.434431 9.6522 0.426926 10.0966 0.571258C10.2357 0.616451 10.3717 0.672554 10.502 0.738948C10.9182 0.951107 11.2464 1.29099 11.7015 1.74612L12.4978 2.54136H15.3742V3.91169H0.625732V2.54136H3.50218L4.29845 1.74612C4.75358 1.29099 5.08174 0.951107 5.49801 0.738948C5.62831 0.672554 5.76425 0.616451 5.90334 0.571258C6.34776 0.426926 6.82021 0.434431 7.46399 0.434431H8.53597ZM7.46399 1.80476C6.73208 1.80476 6.51641 1.81187 6.32617 1.87369C6.25545 1.89667 6.18668 1.92533 6.12041 1.95907C5.96398 2.03878 5.82348 2.16253 5.44142 2.54136H10.5585C10.1765 2.16253 10.036 2.03878 9.87955 1.95907C9.81329 1.92533 9.74452 1.89667 9.6738 1.87369C9.48356 1.81187 9.26789 1.80476 8.53597 1.80476H7.46399Z',
    ]
    const ICON_PLUS = [
      'M8.64453 1.5V7.34961H14.5V8.65039H8.64453V14.5H7.34473V8.65039H1.5V7.34961H7.34473V1.5H8.64453Z',
    ]
    const ICON_CLOSE_14 = [
      'M10.6074 4.40278L8.00975 6.99973L10.6074 9.59739L9.59736 10.6074L6.9997 8.00978L4.40274 10.6074L3.3927 9.59739L5.98966 6.99973L3.3927 4.40278L4.40274 3.39273L6.9997 5.98969L9.59736 3.39273L10.6074 4.40278Z',
    ]
    const ICON_CHEVRON_14 = [
      'M11.8486 5.5L11.4238 5.92383L8.69727 8.65137C8.44157 8.90706 8.21562 9.13382 8.01172 9.29785C7.79912 9.46883 7.55595 9.61756 7.25 9.66602C7.08435 9.69222 6.91565 9.69222 6.75 9.66602C6.44405 9.61756 6.20088 9.46883 5.98828 9.29785C5.78438 9.13382 5.55843 8.90706 5.30273 8.65137L2.57617 5.92383L2.15137 5.5L3 4.65137L3.42383 5.07617L6.15137 7.80273C6.42595 8.07732 6.59876 8.24849 6.74023 8.3623C6.87291 8.46904 6.92272 8.47813 6.9375 8.48047C6.97895 8.48703 7.02105 8.48703 7.0625 8.48047C7.07728 8.47813 7.12709 8.46904 7.25977 8.3623C7.40124 8.24849 7.57405 8.07732 7.84863 7.80273L10.5762 5.07617L11 4.65137L11.8486 5.5Z',
    ]
    const ICON_CHECK = [
      'M15.0498 3.92579L8.49512 12.3818C8.25774 12.6881 8.04517 12.9645 7.84668 13.1689C7.63947 13.3823 7.38732 13.5841 7.04492 13.6719C6.86373 13.7183 6.6757 13.7346 6.48926 13.7197C6.13666 13.6915 5.8528 13.5355 5.6123 13.3604C5.38201 13.1926 5.12573 12.9567 4.83984 12.6953L1.03125 9.21289L1.96875 8.1875L5.77734 11.6699C6.08684 11.9529 6.27773 12.1249 6.43066 12.2363C6.50183 12.2882 6.54699 12.3135 6.57324 12.3252C6.58525 12.3305 6.59269 12.3322 6.5957 12.333C6.59802 12.3336 6.59961 12.334 6.59961 12.334C6.63317 12.3367 6.66758 12.3335 6.7002 12.3252C6.7002 12.3252 6.70211 12.3251 6.7041 12.3242C6.70698 12.3229 6.71348 12.319 6.72461 12.3115C6.74849 12.2956 6.78843 12.2642 6.84961 12.2012C6.98138 12.0654 7.13957 11.8628 7.39648 11.5313L13.9502 3.07422L15.0498 3.92579Z',
    ]

    /**
     * Build one 16px filled glyph from Harness path data.
     * @param {string[]} paths - filled path data.
     * @param {string} viewBox - source view box.
     * @returns {React.ReactElement} the glyph.
     */
    function glyph(paths, viewBox = '0 0 16 16') {
      return h('span', { className: 'pv-glyph', 'aria-hidden': true },
        h('svg', {
          viewBox,
          width: 16,
          height: 16,
          fill: 'none',
          focusable: 'false',
        }, paths.map((d, index) => h('path', { key: index, d, fill: 'currentColor' }))),
      )
    }

    /** List with a pen: saved prompt text. */
    function VaultGlyph() {
      return glyph(ICON_LIST_PEN)
    }

    /** Plus. */
    function PlusGlyph() {
      return glyph(ICON_PLUS)
    }

    /** Magnifier. */
    function SearchGlyph() {
      return glyph(ICON_SEARCH)
    }

    /** Copy: two sheets. */
    function CopyGlyph() {
      return glyph(ICON_COPY)
    }

    /** Pencil. */
    function EditGlyph() {
      return glyph(ICON_EDIT)
    }

    /** Trash. */
    function TrashGlyph() {
      return glyph(ICON_TRASH)
    }

    /** Close, 14px like the native dialog close icon. */
    function CloseGlyph() {
      return glyph(ICON_CLOSE_14, '0 0 14 14')
    }

    /** Chevron, 14px like the native select trigger. */
    function ChevronGlyph() {
      return glyph(ICON_CHEVRON_14, '0 0 14 14')
    }

    /** Check: successful notice. */
    function CheckGlyph() {
      return glyph(ICON_CHECK)
    }

    /**
     * Read the anchor's viewport rectangle into fixed panel positioning.
     * @param {HTMLElement | null} anchor - trigger element.
     * @returns {{ left: number, bottom: number, width: number, maxHeight: number }} panel placement.
     */
    function positionFor(anchor) {
      const viewportWidth = window.innerWidth
      const viewportHeight = window.innerHeight
      // The Harness menu popover keeps a 4px gap above its trigger and never
      // exceeds the space the trigger leaves on screen.
      const width = Math.max(160, Math.min(360, viewportWidth - 16))
      const rect = anchor === null ? null : anchor.getBoundingClientRect()
      const anchorLeft = rect === null ? 16 : rect.left
      const anchorTop = rect === null ? viewportHeight - 60 : rect.top
      const left = Math.max(8, Math.min(anchorLeft, viewportWidth - width - 8))
      const bottom = Math.max(8, viewportHeight - anchorTop + 4)
      const maxHeight = Math.max(160, Math.min(420, anchorTop - 12, viewportHeight - 24))
      return { left, bottom, width, maxHeight }
    }

    /**
     * Copy text with the async clipboard API, falling back to a temporary
     * textarea for shells where it is unavailable.
     * @param {string} text - text to copy.
     * @returns {Promise<boolean>} whether the copy was accepted.
     */
    async function copyText(text) {
      try {
        if (navigator.clipboard !== undefined && typeof navigator.clipboard.writeText === 'function') {
          await navigator.clipboard.writeText(text)
          return true
        }
      } catch {
        // Fall through to the legacy path.
      }
      const area = document.createElement('textarea')
      area.value = text
      area.setAttribute('readonly', '')
      area.style.position = 'fixed'
      area.style.top = '-1000px'
      area.style.opacity = '0'
      document.body.appendChild(area)
      try {
        area.select()
        return document.execCommand('copy')
      } catch {
        return false
      } finally {
        area.remove()
      }
    }

    /**
     * Call the vault route.
     * @param {Record<string, unknown> | undefined} payload - POST body, or undefined for GET.
     * @returns {Promise<any>} parsed successful payload.
     */
    async function callRoute(payload) {
      const response = await fetch(ROUTE, {
        method: payload === undefined ? 'GET' : 'POST',
        credentials: 'same-origin',
        cache: 'no-store',
        ...(payload === undefined ? {} : {
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(payload),
        }),
      })
      let data = null
      try {
        data = await response.json()
      } catch {
        data = null
      }
      if (!response.ok || data === null || data.ok !== true) {
        const detail = data !== null && data.error !== undefined && typeof data.error.message === 'string'
          ? data.error.message
          : `HTTP ${response.status}`
        const error = new Error(detail)
        error.status = response.status
        throw error
      }
      return data
    }

    /**
     * Composer-toolbar control and prompt panel.
     * @param {{ input?: { draft?: string }, inputActions?: object, t: (key: string, params?: object) => string }} props - slot props.
     * @returns {React.ReactElement} the trigger plus, while open, the portaled panel.
     */
    function PromptVault(props) {
      const { input, inputActions, t } = props
      const tr = typeof t === 'function' ? t : (key) => key

      const [open, setOpen] = React.useState(false)
      const [items, setItems] = React.useState([])
      const [loading, setLoading] = React.useState(false)
      const [error, setError] = React.useState(null)
      const [notice, setNotice] = React.useState(null)
      const [query, setQuery] = React.useState('')
      const [view, setView] = React.useState('list')
      const [editing, setEditing] = React.useState(null)
      const [formTitle, setFormTitle] = React.useState('')
      const [formBody, setFormBody] = React.useState('')
      const [busy, setBusy] = React.useState(false)
      const [confirmId, setConfirmId] = React.useState(null)
      const [position, setPosition] = React.useState(null)

      const rootRef = React.useRef(null)
      const triggerRef = React.useRef(null)
      const panelRef = React.useRef(null)
      const titleRef = React.useRef(null)
      const searchRef = React.useRef(null)
      const modalRef = React.useRef(null)
      const focusReturnRef = React.useRef(null)
      const mountedRef = React.useRef(true)

      // Event handlers read the latest form and submit state without rebuilding
      // the document listeners on every keystroke.
      const viewRef = React.useRef(view)
      viewRef.current = view
      const busyRef = React.useRef(busy)
      busyRef.current = busy
      const confirmRef = React.useRef(confirmId)
      confirmRef.current = confirmId
      const formRef = React.useRef({ title: '', body: '' })
      formRef.current = { title: formTitle, body: formBody }
      const formBaselineRef = React.useRef({ title: '', body: '' })

      React.useEffect(() => {
        mountedRef.current = true
        return () => {
          mountedRef.current = false
        }
      }, [])

      const failureText = React.useCallback((cause, fallbackKey) => {
        if (cause !== null && typeof cause === 'object' && cause.status === 401) return tr('error.expired')
        if (cause !== null && typeof cause === 'object' && cause.status === 409) return tr('error.limit')
        return tr(fallbackKey)
      }, [tr])

      const load = React.useCallback(async () => {
        setLoading(true)
        setError(null)
        try {
          const data = await callRoute(undefined)
          if (!mountedRef.current) return
          setItems(Array.isArray(data.prompts) ? data.prompts : [])
        } catch (cause) {
          if (!mountedRef.current) return
          console.error('[prompt-vault] load failed', cause)
          setError(failureText(cause, 'error.load'))
        } finally {
          if (mountedRef.current) setLoading(false)
        }
      }, [failureText])

      const rememberFocus = React.useCallback(() => {
        const active = document.activeElement
        focusReturnRef.current = active instanceof HTMLElement && active !== document.body ? active : null
      }, [])

      const restoreFocus = React.useCallback(() => {
        const target = focusReturnRef.current
        if (target !== null && target.isConnected) {
          target.focus({ preventScroll: true })
          return
        }
        triggerRef.current?.focus({ preventScroll: true })
      }, [])

      // Dirty means changed from the values the dialog opened with: an untouched
      // edit is clean, while clearing both fields still counts as a change.
      const formIsDirty = () => viewRef.current === 'form'
        && (formRef.current.title !== formBaselineRef.current.title
          || formRef.current.body !== formBaselineRef.current.body)

      const closePanel = React.useCallback(() => {
        setOpen(false)
        setView('list')
        setEditing(null)
        setConfirmId(null)
        setError(null)
      }, [])

      const requestClose = React.useCallback((returnToComposer) => {
        if (busyRef.current) return false
        if (formIsDirty()) {
          setError(tr('error.unsaved'))
          return false
        }
        closePanel()
        if (returnToComposer) restoreFocus()
        return true
      }, [tr, closePanel, restoreFocus])

      const openPanel = React.useCallback(() => {
        // Freeze the composer caret before the search box takes focus, so
        // closing the panel can return focus to where the user was typing.
        rememberFocus()
        setPosition(positionFor(rootRef.current))
        setOpen(true)
        setView('list')
        setEditing(null)
        setConfirmId(null)
        setQuery('')
        setError(null)
        setNotice(null)
        void load()
      }, [load, rememberFocus])

      React.useEffect(() => {
        if (!open) return undefined
        setPosition(positionFor(rootRef.current))
        const onResize = () => setPosition(positionFor(rootRef.current))
        const onPointerDown = (event) => {
          const target = event.target
          if (!(target instanceof Node)) return
          // A dialog owns the pointer while it is open; its mask handles the
          // dismissal so the panel behind it stays in place.
          if (viewRef.current === 'form' || confirmRef.current !== null) return
          const panel = panelRef.current
          const root = rootRef.current
          if (panel !== null && panel.contains(target)) return
          if (root !== null && root.contains(target)) return
          requestClose(false)
        }
        const onKeyDown = (event) => {
          if (event.key !== 'Escape') return
          // An IME cancel must not close the vault or discard a form.
          if (event.isComposing || event.keyCode === 229) return
          event.stopPropagation()
          if (confirmRef.current !== null) {
            // A delete request is not cancellable once sent; keep the dialog up
            // until it settles instead of implying the action was aborted.
            if (busyRef.current) return
            setConfirmId(null)
            setError(null)
            return
          }
          if (viewRef.current === 'form' && !formIsDirty()) {
            setView('list')
            setEditing(null)
            setError(null)
            return
          }
          requestClose(true)
        }
        window.addEventListener('resize', onResize)
        window.addEventListener('scroll', onResize, true)
        document.addEventListener('mousedown', onPointerDown, true)
        document.addEventListener('keydown', onKeyDown, true)
        return () => {
          window.removeEventListener('resize', onResize)
          window.removeEventListener('scroll', onResize, true)
          document.removeEventListener('mousedown', onPointerDown, true)
          document.removeEventListener('keydown', onKeyDown, true)
        }
      }, [open, requestClose])

      React.useEffect(() => {
        if (notice === null) return undefined
        const timer = window.setTimeout(() => setNotice(null), 4000)
        return () => window.clearTimeout(timer)
      }, [notice])

      React.useEffect(() => {
        if (!open) return
        if (view === 'form') {
          const input = titleRef.current
          if (input === null) return
          input.focus()
          if (editing !== null) input.select()
          return
        }
        if (confirmId !== null) return
        const search = searchRef.current
        if (search !== null) search.focus()
      }, [open, view, editing, confirmId])

      const showNotice = (text) => {
        setNotice({ text, seq: Date.now() })
      }

      const startCreate = () => {
        if (items.length >= MAX_PROMPTS) {
          setError(tr('error.limit'))
          return
        }
        setEditing(null)
        formBaselineRef.current = { title: '', body: '' }
        setFormTitle('')
        setFormBody('')
        setView('form')
        setError(null)
        setNotice(null)
        setConfirmId(null)
      }

      const startEdit = (item) => {
        setEditing(item)
        formBaselineRef.current = { title: item.title, body: item.body }
        setFormTitle(item.title)
        setFormBody(item.body)
        setView('form')
        setError(null)
        setNotice(null)
        setConfirmId(null)
      }

      const backToList = () => {
        if (busyRef.current) return
        setView('list')
        setEditing(null)
        setError(null)
        setConfirmId(null)
      }

      // Dismissing a dialog (close button, mask, Escape) never sacrifices typed
      // text: a dirty form stays open and explains why.
      const requestCloseForm = () => {
        if (busyRef.current) return
        if (formIsDirty()) {
          setError(tr('error.unsaved'))
          return
        }
        backToList()
      }

      const cancelConfirm = () => {
        if (busyRef.current) return
        setConfirmId(null)
        setError(null)
      }

      const save = async (event) => {
        event.preventDefault()
        const title = formTitle.trim()
        const body = formBody.trim()
        if (title === '' || body === '' || busy) return
        setBusy(true)
        setError(null)
        try {
          const payload = editing === null
            ? { action: 'create', title, body }
            : { action: 'update', id: editing.id, title, body }
          const data = await callRoute(payload)
          if (!mountedRef.current) return
          setItems(Array.isArray(data.prompts) ? data.prompts : [])
          setView('list')
          setEditing(null)
          setConfirmId(null)
          // A new record must not be hidden by the previous search term.
          setQuery('')
          showNotice(tr(editing === null ? 'notice.created' : 'notice.updated'))
        } catch (cause) {
          console.error('[prompt-vault] save failed', cause)
          if (mountedRef.current) setError(failureText(cause, 'error.save'))
        } finally {
          if (mountedRef.current) setBusy(false)
        }
      }

      const remove = async (item) => {
        if (busy) return
        setBusy(true)
        setError(null)
        try {
          const data = await callRoute({ action: 'delete', id: item.id })
          if (!mountedRef.current) return
          setItems(Array.isArray(data.prompts) ? data.prompts : [])
          setConfirmId(null)
          showNotice(tr('notice.deleted'))
        } catch (cause) {
          console.error('[prompt-vault] delete failed', cause)
          if (mountedRef.current) setError(failureText(cause, 'error.delete'))
        } finally {
          if (mountedRef.current) setBusy(false)
        }
      }

      const copy = async (item) => {
        setError(null)
        const copied = await copyText(item.body)
        if (!mountedRef.current) return
        if (copied) showNotice(tr('notice.copied'))
        else setError(tr('error.copy'))
      }

      const insert = (item) => {
        if (inputActions === undefined || typeof inputActions.setDraft !== 'function') {
          setError(tr('error.insert'))
          return
        }
        try {
          // InputActions exposes no caret API; the supported write path is the
          // published draft. Append the prompt as a new block so existing text
          // is preserved, then return focus to the composer.
          const draft = input !== undefined && typeof input.draft === 'string' ? input.draft : ''
          const separator = draft === '' || /\s$/.test(draft) ? '' : '\n\n'
          inputActions.setDraft(draft + separator + item.body)
          closePanel()
          restoreFocus()
        } catch (cause) {
          console.error('[prompt-vault] insert failed', cause)
          setError(tr('error.insert'))
        }
      }

      const needle = query.trim().toLowerCase()
      const filtered = needle === ''
        ? items
        : items.filter((item) => item.title.toLowerCase().includes(needle) || item.body.toLowerCase().includes(needle))

      const countLabel = needle === ''
        ? tr('panel.count').replace('{count}', String(items.length))
        : tr('panel.countFiltered').replace('{shown}', String(filtered.length)).replace('{total}', String(items.length))

      const atLimit = items.length >= MAX_PROMPTS

      // Arrow keys move between prompt rows from anywhere in the panel,
      // mirroring the native list popup; Tab still reaches the row actions.
      const handlePanelKeys = (event) => {
        if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp' && event.key !== 'Home' && event.key !== 'End') return
        const panel = panelRef.current
        const target = event.target
        if (panel === null || !(target instanceof HTMLElement)) return
        // Home/End still move the search caret; only the list owns them.
        const inSearch = target.closest('.pv-search') !== null
        if (inSearch && (event.key === 'Home' || event.key === 'End')) return
        const nodes = Array.from(panel.querySelectorAll('.pv-item-main'))
        if (nodes.length === 0) return
        const item = target.closest('.pv-item')
        let index = item === null ? -1 : nodes.indexOf(item.querySelector('.pv-item-main'))
        if (event.key === 'Home') index = 0
        else if (event.key === 'End') index = nodes.length - 1
        else if (event.key === 'ArrowDown') index = inSearch || index < 0 ? 0 : Math.min(nodes.length - 1, index + 1)
        else index = inSearch ? nodes.length - 1 : (index <= 0 ? -1 : index - 1)
        event.preventDefault()
        if (index < 0) searchRef.current?.focus()
        else nodes[index].focus()
      }

      const renderItem = (item) => {
        const preview = item.body.replace(/\s+/g, ' ').trim()
        return h('div', { className: 'pv-item', key: item.id },
          h('button', {
            type: 'button',
            className: 'pv-item-main',
            title: tr('action.insert'),
            'aria-label': `${tr('action.insert')}: ${item.title}`,
            onMouseDown: (event) => event.preventDefault(),
            onClick: () => insert(item),
          },
          h('span', { className: 'pv-item-title', title: item.title }, item.title),
          h('span', { className: 'pv-item-body' }, preview === '' ? '\u00a0' : preview),
          ),
          h('div', { className: 'pv-actions' },
            h('button', {
              type: 'button',
              className: 'pv-action',
              title: tr('action.copy'),
              'aria-label': `${tr('action.copy')}: ${item.title}`,
              disabled: busy,
              onMouseDown: (event) => event.preventDefault(),
              onClick: () => { void copy(item) },
            }, h(CopyGlyph)),
            h('button', {
              type: 'button',
              className: 'pv-action',
              title: tr('action.edit'),
              'aria-label': `${tr('action.edit')}: ${item.title}`,
              disabled: busy,
              onClick: () => startEdit(item),
            }, h(EditGlyph)),
            h('button', {
              type: 'button',
              className: 'pv-action pv-action-danger',
              title: tr('action.delete'),
              'aria-label': `${tr('action.delete')}: ${item.title}`,
              disabled: busy,
              onClick: () => setConfirmId(item.id),
            }, h(TrashGlyph)),
          ),
        )
      }

      const renderList = () => {
        if (loading && items.length === 0) {
          return h('div', { className: 'pv-empty' },
            h('div', { className: 'pv-empty-title' }, tr('loading')),
          )
        }
        if (error !== null && items.length === 0) {
          return h('div', { className: 'pv-empty' },
            h('div', { className: 'pv-empty-title', role: 'alert' }, error),
          )
        }
        if (filtered.length === 0) {
          if (items.length > 0) {
            return h('div', { className: 'pv-empty' },
              h('div', { className: 'pv-empty-title' }, tr('empty.search')),
            )
          }
          return h('div', { className: 'pv-empty' },
            h('div', { className: 'pv-empty-icon' }, h(VaultGlyph)),
            h('div', { className: 'pv-empty-title' }, tr('empty.title')),
            h('div', { className: 'pv-empty-body' }, tr('empty.body')),
          )
        }
        return filtered.map(renderItem)
      }

      const visibleConfirm = confirmId === null
        ? null
        : items.find((item) => item.id === confirmId) || null

      // Native dialogs keep Tab inside the dialog; DSH's Modal omits this, but
      // claiming aria-modal without it would misstate the behavior.
      const trapModalFocus = (event) => {
        if (event.key !== 'Tab') return
        const root = modalRef.current
        if (root === null) return
        const nodes = Array.from(root.querySelectorAll('button, input, textarea, select, a[href]'))
          .filter((node) => !node.disabled && node.tabIndex !== -1)
        if (nodes.length === 0) return
        const first = nodes[0]
        const last = nodes[nodes.length - 1]
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault()
          last.focus()
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault()
          first.focus()
        }
      }

      const renderDialog = (title, onClose, children, describedBy) => createPortal(
        h('div', { className: 'pv-modal-root' },
          h('div', { className: 'pv-modal-mask', onClick: onClose }),
          h('div', {
            ref: modalRef,
            className: 'pv-modal',
            role: 'dialog',
            'aria-modal': 'true',
            'aria-label': title,
            'aria-describedby': describedBy,
            onKeyDown: trapModalFocus,
          },
          h('div', { className: 'pv-modal-header' },
            h('h2', { className: 'pv-modal-title' }, title),
            h('button', {
              type: 'button',
              className: 'pv-modal-close',
              'aria-label': tr('action.close'),
              title: tr('action.close'),
              onClick: onClose,
            }, h(CloseGlyph)),
          ),
          children,
          ),
        ),
        document.body,
      )

      const formModal = view === 'form'
        ? renderDialog(
          tr(editing === null ? 'form.newTitle' : 'form.editTitle'),
          requestCloseForm,
          [
            h('form', {
              key: 'form',
              id: 'pv-prompt-form',
              className: 'pv-modal-body',
              onSubmit: save,
            },
            h('label', { className: 'pv-field' },
              h('span', { className: 'pv-field-label' }, tr('form.titleLabel')),
              h('input', {
                ref: titleRef,
                className: 'pv-input',
                type: 'text',
                value: formTitle,
                maxLength: MAX_TITLE,
                placeholder: tr('form.titlePlaceholder'),
                onChange: (event) => setFormTitle(event.target.value),
              }),
            ),
            h('label', { className: 'pv-field' },
              h('span', { className: 'pv-field-label' }, tr('form.bodyLabel')),
              h('textarea', {
                className: 'pv-textarea',
                value: formBody,
                maxLength: MAX_BODY,
                placeholder: tr('form.bodyPlaceholder'),
                onChange: (event) => setFormBody(event.target.value),
              }),
            ),
            error !== null ? h('p', { className: 'pv-form-error', role: 'alert' }, error) : null,
            ),
            h('div', { key: 'footer', className: 'pv-modal-footer' },
              h('button', {
                type: 'button',
                className: 'pv-btn pv-btn-outline',
                disabled: busy,
                onClick: backToList,
              }, tr('action.cancel')),
              h('button', {
                type: 'submit',
                form: 'pv-prompt-form',
                className: 'pv-btn pv-btn-primary',
                disabled: busy || formTitle.trim() === '' || formBody.trim() === '',
              }, busy ? tr('action.saving') : tr('action.save')),
            ),
          ],
        )
        : null

      const confirmModal = visibleConfirm === null
        ? null
        : renderDialog(
          tr('delete.confirm'),
          cancelConfirm,
          [
            h('div', { className: 'pv-modal-body', key: 'body' },
              h('p', { id: 'pv-confirm-desc', className: 'pv-modal-text' }, visibleConfirm.title),
              error !== null ? h('p', { className: 'pv-form-error', role: 'alert' }, error) : null,
            ),
            h('div', { className: 'pv-modal-footer', key: 'footer' },
              h('button', {
                type: 'button',
                className: 'pv-btn pv-btn-outline',
                disabled: busy,
                autoFocus: true,
                onClick: cancelConfirm,
              }, tr('action.cancel')),
              h('button', {
                type: 'button',
                className: 'pv-btn pv-btn-outline pv-btn-danger',
                disabled: busy,
                onClick: () => { void remove(visibleConfirm) },
              }, tr('action.delete')),
            ),
          ],
          'pv-confirm-desc',
        )

      const dialogOpen = view === 'form' || confirmId !== null

      const panel = open && position !== null
        ? createPortal(
          h('div', {
            ref: panelRef,
            className: 'pv-panel',
            role: 'dialog',
            'aria-label': tr('panel.title'),
            onKeyDown: handlePanelKeys,
            style: {
              left: `${position.left}px`,
              bottom: `${position.bottom}px`,
              width: `${position.width}px`,
              maxHeight: `${position.maxHeight}px`,
              visibility: dialogOpen ? 'hidden' : 'visible',
              pointerEvents: dialogOpen ? 'none' : 'auto',
            },
          },
          h('label', { className: 'pv-search' },
            h(SearchGlyph),
            h('input', {
              ref: searchRef,
              type: 'text',
              value: query,
              placeholder: tr('search.placeholder'),
              'aria-label': tr('search.placeholder'),
              onChange: (event) => setQuery(event.target.value),
            }),
          ),
          h('div', { className: 'pv-group' }, countLabel),
          error !== null && items.length > 0
            ? h('div', { className: 'pv-status pv-status-error', role: 'alert' }, error)
            : null,
          h('div', { className: 'pv-list' }, renderList()),
          atLimit ? h('div', { className: 'pv-status' }, tr('error.limit')) : null,
          h('div', { className: 'pv-footer' },
            h('button', {
              type: 'button',
              className: 'pv-menu-item',
              disabled: atLimit,
              title: atLimit ? tr('error.limit') : undefined,
              onClick: startCreate,
            },
            h('span', { className: 'pv-menu-icon' }, h(PlusGlyph)),
            h('span', null, tr(items.length === 0 ? 'empty.cta' : 'action.new')),
            ),
            error !== null && items.length === 0
              ? h('button', {
                type: 'button',
                className: 'pv-menu-item',
                onClick: () => { void load() },
              },
              h('span', { className: 'pv-menu-icon' }, h(VaultGlyph)),
              h('span', null, tr('action.retry')),
              )
              : null,
          ),
          ),
          document.body,
        )
        : null

      const toast = notice !== null
        ? createPortal(
          h('div', { className: 'pv-toast', role: 'alert', key: notice.seq },
            h('span', { className: 'pv-toast-icon' }, h(CheckGlyph)),
            h('span', null, notice.text),
          ),
          document.body,
        )
        : null

      return h('span', { className: 'pv-root', ref: rootRef },
        h('button', {
          ref: triggerRef,
          type: 'button',
          className: 'pv-trigger',
          'data-open': open ? 'true' : 'false',
          'aria-haspopup': 'dialog',
          'aria-expanded': open ? 'true' : 'false',
          'aria-label': tr('action.title'),
          title: tr('action.title'),
          onMouseDown: (event) => event.preventDefault(),
          onClick: () => {
            if (open) {
              requestClose(false)
              triggerRef.current?.focus({ preventScroll: true })
            } else {
              openPanel()
            }
          },
        },
        h(VaultGlyph),
        h('span', { className: 'pv-trigger-label' }, tr('action.label')),
        h('span', { className: 'pv-trigger-chevron' }, h(ChevronGlyph)),
        ),
        panel,
        formModal,
        confirmModal,
        toast,
      )
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => {
          const tag = document.createElement('style')
          tag.dataset.plugin = '@local/prompt-vault'
          tag.textContent = CSS
          document.head.appendChild(tag)
          return () => { tag.remove() }
        }, 'prompt-vault: styles')
        ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'prompt-vault: dictionaries')
        const t = ctx.locale.bind(NS)
        ctx.slots.inject('conversation.input.right', () => ctx.slots.register({
          name: 'conversation.input.right',
          id: '@local/prompt-vault',
          order: 9,
          locale: NS,
        }, (props) => h(PromptVault, { ...props, t })))
      },
    }
  },
})
