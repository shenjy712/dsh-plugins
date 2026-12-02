/**
 * Prompt Vault — Host half.
 *
 * Owns the durable prompt file and one authenticated same-origin JSON route on
 * the Web GUI's `/api` carrier. The Client half never touches the filesystem:
 * it lists, creates, edits, and deletes through this route.
 */

import { defaultDataFile, PromptStore, PromptVaultError } from './store.js'

/** Loader row dependency: the route lives on the Web GUI's authenticated carrier. */
export const inject = ['connection']

/** Exact route the Client calls (relative `api/prompt-vault` from the page). */
const ROUTE = '/api/prompt-vault'
/** Request-body cap; a prompt is at most 20k characters, so this is generous. */
const MAX_REQUEST_BYTES = 256 * 1024

/**
 * Register the vault route and own the store for the plugin's lifetime.
 * @param {import('cordis').Context} ctx - plugin context.
 */
export function apply(ctx) {
  const store = new PromptStore(defaultDataFile())
  ctx.effect(
    () => ctx.connection.fetch.register({
      path: ROUTE,
      methods: ['GET', 'POST'],
      requestBody: 'buffered',
      fetch: request => handleRequest(store, request),
    }),
    'prompt-vault: route',
  )
  ctx.effect(() => () => store.close(), 'prompt-vault: queued writes')
}

/**
 * Answer one vault request.
 * @param {PromptStore} store - owning store.
 * @param {Request} request - authenticated browser request.
 * @returns {Promise<Response>} JSON result.
 */
async function handleRequest(store, request) {
  try {
    if (request.method === 'GET') {
      return json(200, { ok: true, prompts: await store.list() })
    }
    if (request.method !== 'POST') {
      return json(405, { ok: false, error: { code: 'method-not-allowed', message: 'use GET or POST' } })
    }
    const input = await readJson(request)
    const action = input.action
    if (action === 'create') {
      const result = await store.create({ title: input.title, body: input.body })
      return json(200, { ok: true, prompt: result.record, prompts: result.prompts })
    }
    if (action === 'update') {
      const result = await store.update(input.id, { title: input.title, body: input.body })
      return json(200, { ok: true, prompt: result.record, prompts: result.prompts })
    }
    if (action === 'delete') {
      const result = await store.remove(input.id)
      return json(200, { ok: true, prompts: result.prompts })
    }
    throw new PromptVaultError('unknown-action', 'action must be create, update, or delete')
  } catch (error) {
    if (error instanceof PromptVaultError) {
      return json(error.status, { ok: false, error: { code: error.code, message: error.message } })
    }
    console.error('[prompt-vault] request failed', error)
    return json(500, { ok: false, error: { code: 'internal-error', message: 'prompt vault request failed' } })
  }
}

/**
 * Read a bounded JSON body.
 * @param {Request} request - incoming request.
 * @returns {Promise<Record<string, unknown>>} parsed object.
 */
async function readJson(request) {
  const declared = Number(request.headers.get('content-length') ?? '')
  if (Number.isFinite(declared) && declared > MAX_REQUEST_BYTES) {
    throw new PromptVaultError('body-too-large', 'request body is too large', 413)
  }
  let text
  try {
    text = await request.text()
  } catch {
    throw new PromptVaultError('invalid-body', 'request body could not be read')
  }
  if (text.length > MAX_REQUEST_BYTES) {
    throw new PromptVaultError('body-too-large', 'request body is too large', 413)
  }
  let parsed
  try {
    parsed = JSON.parse(text)
  } catch {
    throw new PromptVaultError('invalid-json', 'request body must be JSON')
  }
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new PromptVaultError('invalid-body', 'request body must be a JSON object')
  }
  return /** @type {Record<string, unknown>} */ (parsed)
}

/**
 * Serialize one JSON response with no caching.
 * @param {number} status - HTTP status.
 * @param {unknown} body - lossless JSON value.
 * @returns {Response} the response.
 */
function json(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
  })
}
