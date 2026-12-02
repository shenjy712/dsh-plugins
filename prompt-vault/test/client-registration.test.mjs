import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { test } from 'node:test'
import vm from 'node:vm'

import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const clientFile = path.join(here, '..', 'client.js')

/**
 * Evaluate the browser bundle far enough to exercise its registration path.
 * The component body is not rendered; this checks the module id, dictionary
 * registration, style lifetime, and slot registration it declares.
 */
test('client half registers its locales, styles, and composer slot', async () => {
  const source = await readFile(clientFile, 'utf8')
  // Regression: a portal needs its container; omitting it crashed the slot
  // entry the first time the panel rendered (the button and content vanished).
  assert.match(source, /createPortal\([\s\S]*?document\.body\s*,\s*\)/)
  const appended = []
  let removed = false
  const style = { dataset: {}, textContent: '', remove() { removed = true } }
  const document = {
    head: { appendChild(node) { appended.push(node) } },
    createElement() { return style },
  }
  const React = { createElement: () => null }
  const window = { __ModuleLoader__: { load(definition) { window.definition = definition } } }
  const require = (name) => {
    if (name === 'react') return React
    if (name === 'react-dom') return { createPortal: node => node }
    throw new Error(`unexpected client require: ${name}`)
  }

  vm.runInNewContext(source, { window, document, console })
  const definition = window.definition
  assert.equal(definition.id, '@local/prompt-vault')
  const plugin = definition.factory(require)
  assert.deepEqual([...plugin.inject], ['slots', 'locale'])

  const effects = []
  let dictionaries
  let slot
  let injectedSlot
  const ctx = {
    effect(callback) {
      effects.push(callback())
      return () => {}
    },
    locale: {
      register(namespace, dicts) {
        dictionaries = { namespace, dicts }
        return () => {}
      },
      bind(namespace) {
        assert.equal(namespace, 'prompt-vault')
        return key => key
      },
    },
    slots: {
      inject(name, callback) {
        injectedSlot = name
        callback()
      },
      register(options, component) {
        slot = { options, component }
        return () => {}
      },
    },
  }

  plugin.apply(ctx)

  assert.equal(dictionaries.namespace, 'prompt-vault')
  assert.deepEqual(Object.keys(dictionaries.dicts.zh).sort(), Object.keys(dictionaries.dicts.en).sort())
  assert.equal(dictionaries.dicts.zh['action.label'], '提示词')
  assert.equal(injectedSlot, 'conversation.input.right')
  assert.equal(slot.options.name, 'conversation.input.right')
  assert.equal(slot.options.id, '@local/prompt-vault')
  assert.equal(slot.options.locale, 'prompt-vault')
  assert.equal(typeof slot.component, 'function')
  assert.equal(appended.length, 1)
  assert.equal(appended[0].dataset.plugin, '@local/prompt-vault')
  const cssText = appended[0].textContent
  assert.equal(cssText.includes('.pv-panel'), true)
  // The panel, dialogs, and toast must reuse the host component recipes:
  // token-only colors, and never an import of a Harness Client package.
  assert.equal(cssText.includes('.pv-modal'), true)
  assert.equal(cssText.includes('.pv-toast'), true)
  assert.equal(cssText.includes('.pv-btn-primary'), true)
  assert.doesNotMatch(cssText, /#[0-9a-fA-F]{3,8}\b/)
  assert.doesNotMatch(cssText, /\brgba?\(/)
  assert.equal(source.includes('dsh-client-ui-primitives'), false)
  // InputActions exposes only setDraft; the composer-internal caret helpers are
  // not part of the public slot contract.
  assert.equal(source.includes('captureInsertion'), false)
  assert.equal(source.includes('insertText'), false)
  assert.equal(source.includes('setDraft'), true)
  assert.equal(typeof effects[0], 'function')
  effects[0]()
  assert.equal(removed, true)
})
