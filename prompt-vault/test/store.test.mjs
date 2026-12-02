import assert from 'node:assert/strict'
import { promises as fs } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { after, before, test } from 'node:test'

import { PromptStore, PromptVaultError } from '../store.js'

let root
let file

before(async () => {
  root = await fs.mkdtemp(path.join(os.tmpdir(), 'prompt-vault-test-'))
  file = path.join(root, 'data', 'prompt-vault.json')
})

after(async () => {
  await fs.rm(root, { recursive: true, force: true })
})

test('creates a prompt and lists it from a fresh store after reopening the file', async () => {
  const store = new PromptStore(file)
  const created = await store.create({ title: '  Code review  ', body: '  Review this diff.  ' })
  assert.equal(created.record.title, 'Code review')
  assert.equal(created.record.body, 'Review this diff.')
  assert.equal(created.prompts.length, 1)
  assert.equal(created.prompts[0].id, created.record.id)

  const reopened = new PromptStore(file)
  const listed = await reopened.list()
  assert.equal(listed.length, 1)
  assert.equal(listed[0].title, 'Code review')
  assert.equal(listed[0].body, 'Review this diff.')
  assert.equal(listed[0].createdAt, created.record.createdAt)
})

test('updates a prompt in place and keeps its identity', async () => {
  const store = new PromptStore(file)
  const [first] = await store.list()
  const updated = await store.update(first.id, { title: 'Review carefully' })
  assert.equal(updated.record.id, first.id)
  assert.equal(updated.record.title, 'Review carefully')
  assert.equal(updated.record.body, first.body)
  assert.ok(updated.record.updatedAt >= first.updatedAt)

  const listed = await new PromptStore(file).list()
  assert.equal(listed[0].title, 'Review carefully')
})

test('deletes a prompt and persists the removal', async () => {
  const store = new PromptStore(file)
  const [first] = await store.list()
  await store.remove(first.id)
  assert.equal((await store.list()).length, 0)
  assert.equal((await new PromptStore(file).list()).length, 0)
})

test('rejects empty, oversized, and unknown records', async () => {
  const store = new PromptStore(file)
  await assert.rejects(store.create({ title: '   ', body: 'x' }), (error) => error instanceof PromptVaultError && error.code === 'empty-title')
  await assert.rejects(store.create({ title: 'x', body: '' }), (error) => error.code === 'empty-body')
  await assert.rejects(store.create({ title: 'x'.repeat(121), body: 'x' }), (error) => error.code === 'long-title')
  await assert.rejects(store.create({ title: 'x', body: 'x'.repeat(20_001) }), (error) => error.code === 'long-body')
  await assert.rejects(store.update('missing', { title: 'x' }), (error) => error.code === 'not-found' && error.status === 404)
  await assert.rejects(store.remove('missing'), (error) => error.code === 'not-found')
})

test('quarantines an unreadable document and starts empty', async () => {
  await fs.writeFile(file, '{ not json', 'utf8')
  const store = new PromptStore(file)
  assert.deepEqual(await store.list(), [])
  const names = await fs.readdir(path.dirname(file))
  assert.ok(names.some(name => name.includes('.corrupt-')))
})
