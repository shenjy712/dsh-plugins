import assert from 'node:assert/strict'
import { promises as fs } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { after, before, test } from 'node:test'

/** One fake Host context that records the route and the effect disposers. */
function fakeContext() {
  const routes = []
  const disposers = []
  const ctx = {
    connection: {
      fetch: {
        register(route) {
          routes.push(route)
          return async () => {}
        },
      },
    },
    effect(callback) {
      disposers.push(callback())
      return () => {}
    },
  }
  return { ctx, routes, disposers }
}

let root
let previousProfile

before(async () => {
  root = await fs.mkdtemp(path.join(os.tmpdir(), 'prompt-vault-route-'))
  previousProfile = process.env.DSH_PROFILE_DIR
  process.env.DSH_PROFILE_DIR = root
})

after(async () => {
  if (previousProfile === undefined) delete process.env.DSH_PROFILE_DIR
  else process.env.DSH_PROFILE_DIR = previousProfile
  await fs.rm(root, { recursive: true, force: true })
})

/** Send one request through the registered route. */
async function call(route, method, body) {
  const response = await route.fetch(new Request('http://127.0.0.1/api/prompt-vault', {
    method,
    ...(body === undefined ? {} : {
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
  }))
  return { status: response.status, data: await response.json() }
}

test('serves CRUD over /api/prompt-vault and survives a fresh Host context', async () => {
  const { apply } = await import('../index.js?route-test')
  const first = fakeContext()
  apply(first.ctx)
  assert.equal(first.routes.length, 1)
  assert.equal(first.routes[0].path, '/api/prompt-vault')
  assert.deepEqual([...first.routes[0].methods].sort(), ['GET', 'POST'])

  const route = first.routes[0]
  const empty = await call(route, 'GET')
  assert.equal(empty.status, 200)
  assert.deepEqual(empty.data, { ok: true, prompts: [] })

  const created = await call(route, 'POST', { action: 'create', title: 'Explainer', body: 'Explain the change.' })
  assert.equal(created.status, 200)
  assert.equal(created.data.prompts.length, 1)
  const id = created.data.prompt.id

  const listed = await call(route, 'GET')
  assert.equal(listed.data.prompts[0].title, 'Explainer')

  const updated = await call(route, 'POST', { action: 'update', id, title: 'Explainer v2', body: 'Explain it briefly.' })
  assert.equal(updated.status, 200)
  assert.equal(updated.data.prompt.title, 'Explainer v2')

  // Simulate a Host restart: close this store and mount a fresh context over the same file.
  await first.disposers[1]()
  const second = fakeContext()
  apply(second.ctx)
  const reopened = await call(second.routes[0], 'GET')
  assert.equal(reopened.data.prompts.length, 1)
  assert.equal(reopened.data.prompts[0].title, 'Explainer v2')

  const removed = await call(second.routes[0], 'POST', { action: 'delete', id })
  assert.equal(removed.status, 200)
  assert.deepEqual(removed.data.prompts, [])
  await second.disposers[1]()
})

test('answers invalid actions and bodies with a JSON failure', async () => {
  const { apply } = await import('../index.js?route-test-errors')
  const fake = fakeContext()
  apply(fake.ctx)
  const route = fake.routes[0]

  const unknown = await call(route, 'POST', { action: 'rename' })
  assert.equal(unknown.status, 400)
  assert.equal(unknown.data.ok, false)
  assert.equal(unknown.data.error.code, 'unknown-action')

  const invalid = await call(route, 'POST', { action: 'create', title: '', body: 'x' })
  assert.equal(invalid.status, 400)
  assert.equal(invalid.data.error.code, 'empty-title')

  const response = await route.fetch(new Request('http://127.0.0.1/api/prompt-vault', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: '{',
  }))
  assert.equal(response.status, 400)
  assert.equal((await response.json()).error.code, 'invalid-json')

  const missing = await call(route, 'POST', { action: 'delete', id: 'nope' })
  assert.equal(missing.status, 404)
  assert.equal(missing.data.error.code, 'not-found')
  await fake.disposers[1]()
})
