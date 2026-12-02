/**
 * Prompt Vault — durable prompt records.
 *
 * One small JSON document, validated on load and written atomically. Mutations
 * run one at a time so two quick saves cannot interleave or lose a record.
 */

import { randomUUID } from 'node:crypto'
import { promises as fs } from 'node:fs'
import os from 'node:os'
import path from 'node:path'

/** Longest accepted title, in characters (after trimming). */
export const MAX_TITLE_CHARS = 120
/** Longest accepted prompt body, in characters (after trimming). */
export const MAX_BODY_CHARS = 20_000
/** Hard cap on stored prompts; keeps the whole-document reads bounded. */
export const MAX_PROMPTS = 500

/** A validation or lookup failure the HTTP layer can answer directly. */
export class PromptVaultError extends Error {
  /**
   * @param {string} code - stable machine-readable failure code.
   * @param {string} message - diagnostic for the caller.
   * @param {number} [status] - HTTP status to answer with.
   */
  constructor(code, message, status = 400) {
    super(message)
    this.name = 'PromptVaultError'
    this.code = code
    this.status = status
  }
}

/**
 * Resolve the default data file: the profile's own data directory, or the
 * home-level one when the Host runs without a profile.
 * @returns {string} absolute path of the JSON document.
 */
export function defaultDataFile() {
  const profile = typeof process.env.DSH_PROFILE_DIR === 'string' ? process.env.DSH_PROFILE_DIR.trim() : ''
  const home = typeof process.env.DSH_HOME === 'string' && process.env.DSH_HOME.trim() !== ''
    ? process.env.DSH_HOME
    : path.join(os.homedir(), '.dsh')
  return path.join(profile === '' ? home : profile, 'data', 'prompt-vault.json')
}

/**
 * @typedef {object} PromptRecord
 * @property {string} id
 * @property {string} title
 * @property {string} body
 * @property {string} createdAt
 * @property {string} updatedAt
 */

/**
 * Validate one text field.
 * @param {unknown} value - raw value.
 * @param {'title' | 'body'} field - field name used in diagnostics.
 * @param {number} max - longest accepted character count.
 * @returns {string} trimmed text.
 */
function readText(value, field, max) {
  if (typeof value !== 'string') {
    throw new PromptVaultError(`invalid-${field}`, `${field} must be a string`)
  }
  const text = value.trim()
  if (text === '') throw new PromptVaultError(`empty-${field}`, `${field} must not be empty`)
  if (text.length > max) {
    throw new PromptVaultError(`long-${field}`, `${field} must be at most ${max} characters`)
  }
  return text
}

/**
 * Copy one stored record into the wire shape.
 * @param {PromptRecord} record - stored record.
 * @returns {PromptRecord} detached copy.
 */
function toWire(record) {
  return {
    id: record.id,
    title: record.title,
    body: record.body,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  }
}

/**
 * Accept only well-formed stored records; a damaged row is dropped rather than
 * making the whole vault unreadable.
 * @param {unknown} value - parsed row.
 * @returns {PromptRecord | undefined} normalized row.
 */
function normalizeStored(value) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return undefined
  const row = /** @type {Record<string, unknown>} */ (value)
  if (typeof row.id !== 'string' || row.id.trim() === '') return undefined
  if (typeof row.title !== 'string' || typeof row.body !== 'string') return undefined
  const title = row.title.trim()
  const body = row.body.trim()
  if (title === '' || body === '') return undefined
  const createdAt = typeof row.createdAt === 'string' && row.createdAt !== ''
    ? row.createdAt
    : new Date().toISOString()
  const updatedAt = typeof row.updatedAt === 'string' && row.updatedAt !== ''
    ? row.updatedAt
    : createdAt
  return {
    id: row.id,
    title: title.slice(0, MAX_TITLE_CHARS),
    body: body.slice(0, MAX_BODY_CHARS),
    createdAt,
    updatedAt,
  }
}

/** One JSON-file-backed prompt collection. */
export class PromptStore {
  /** @param {string} file - absolute path of the JSON document. */
  constructor(file) {
    this.file = file
    /** @type {PromptRecord[] | undefined} */
    this.items = undefined
    /** @type {Promise<void> | undefined} */
    this.loading = undefined
    /** @type {Promise<unknown>} */
    this.tail = Promise.resolve()
    this.warned = false
  }

  /**
   * Read every stored prompt.
   * @returns {Promise<PromptRecord[]>} detached records in display order.
   */
  async list() {
    await this.#ensureLoaded()
    return this.items.map(toWire)
  }

  /**
   * Add one prompt at the top.
   * @param {{ title: unknown, body: unknown }} input - user input.
   * @returns {Promise<{ record: PromptRecord, prompts: PromptRecord[] }>} the new record and the full list.
   */
  async create(input) {
    const title = readText(input.title, 'title', MAX_TITLE_CHARS)
    const body = readText(input.body, 'body', MAX_BODY_CHARS)
    return this.#mutate((items) => {
      if (items.length >= MAX_PROMPTS) {
        throw new PromptVaultError('limit-reached', `at most ${MAX_PROMPTS} prompts can be stored`, 409)
      }
      const now = new Date().toISOString()
      const record = { id: randomUUID(), title, body, createdAt: now, updatedAt: now }
      return { next: [record, ...items], record }
    })
  }

  /**
   * Change the title and/or body of one prompt.
   * @param {string} id - record identity.
   * @param {{ title?: unknown, body?: unknown }} input - fields to replace.
   * @returns {Promise<{ record: PromptRecord, prompts: PromptRecord[] }>} the updated record and the full list.
   */
  async update(id, input) {
    if (typeof id !== 'string' || id.trim() === '') {
      throw new PromptVaultError('invalid-id', 'id must be a non-empty string')
    }
    const title = input.title === undefined ? undefined : readText(input.title, 'title', MAX_TITLE_CHARS)
    const body = input.body === undefined ? undefined : readText(input.body, 'body', MAX_BODY_CHARS)
    if (title === undefined && body === undefined) {
      throw new PromptVaultError('empty-update', 'provide a title or a body to update')
    }
    return this.#mutate((items) => {
      const index = items.findIndex(item => item.id === id)
      if (index < 0) throw new PromptVaultError('not-found', 'prompt not found', 404)
      const current = items[index]
      const record = {
        ...current,
        ...(title === undefined ? {} : { title }),
        ...(body === undefined ? {} : { body }),
        updatedAt: new Date().toISOString(),
      }
      const next = items.slice()
      next[index] = record
      return { next, record }
    })
  }

  /**
   * Remove one prompt.
   * @param {string} id - record identity.
   * @returns {Promise<{ prompts: PromptRecord[] }>} the remaining list.
   */
  async remove(id) {
    if (typeof id !== 'string' || id.trim() === '') {
      throw new PromptVaultError('invalid-id', 'id must be a non-empty string')
    }
    return this.#mutate((items) => {
      const index = items.findIndex(item => item.id === id)
      if (index < 0) throw new PromptVaultError('not-found', 'prompt not found', 404)
      return { next: items.filter(item => item.id !== id) }
    })
  }

  /** Wait for queued writes to reach disk. */
  async close() {
    await this.tail
  }

  /**
   * Run one mutation after every earlier one, commit durably, then swap memory.
   * A failed write leaves the previous list in place.
   * @template T
   * @param {(items: PromptRecord[]) => { next: PromptRecord[], record?: PromptRecord }} change - pure list transform.
   * @returns {Promise<{ record?: PromptRecord, prompts: PromptRecord[] }>} committed values.
   */
  #mutate(change) {
    const run = this.tail.then(async () => {
      await this.#ensureLoaded()
      const { next, record } = change(this.items.slice())
      await this.#write(next)
      this.items = next
      return {
        ...(record === undefined ? {} : { record: toWire(record) }),
        prompts: next.map(toWire),
      }
    })
    this.tail = run.catch(() => undefined)
    return run
  }

  /** Load the document once and cache it. */
  async #ensureLoaded() {
    if (this.items !== undefined) return
    if (this.loading === undefined) this.loading = this.#read()
    try {
      await this.loading
    } finally {
      this.loading = undefined
    }
  }

  /** Read, validate, and cache the document, quarantining unreadable JSON. */
  async #read() {
    let raw
    try {
      raw = await fs.readFile(this.file, 'utf8')
    } catch (error) {
      if (error !== null && typeof error === 'object' && error.code === 'ENOENT') {
        this.items = []
        return
      }
      throw error
    }
    let parsed
    try {
      parsed = JSON.parse(raw)
    } catch (error) {
      // A truncated or hand-edited file must not take the feature down: keep it
      // for inspection and start an empty vault.
      const aside = `${this.file}.corrupt-${Date.now()}`
      try {
        await fs.rename(this.file, aside)
      } catch {
        // Keeping the unreadable original in place is still safer than deleting it.
      }
      if (!this.warned) {
        this.warned = true
        console.warn(`[prompt-vault] unreadable data file moved aside: ${aside}`, error)
      }
      this.items = []
      return
    }
    const rows = parsed !== null && typeof parsed === 'object' && Array.isArray(parsed.prompts) ? parsed.prompts : []
    this.items = rows.map(normalizeStored).filter(record => record !== undefined).slice(0, MAX_PROMPTS)
  }

  /**
   * Write the whole document atomically.
   * @param {PromptRecord[]} items - list to persist.
   */
  async #write(items) {
    const directory = path.dirname(this.file)
    await fs.mkdir(directory, { recursive: true, mode: 0o700 })
    const temporary = `${this.file}.${process.pid}.${Date.now()}.tmp`
    const document = `${JSON.stringify({ version: 1, prompts: items }, null, 2)}\n`
    try {
      await fs.writeFile(temporary, document, { encoding: 'utf8', mode: 0o600 })
      await fs.rename(temporary, this.file)
    } catch (error) {
      await fs.rm(temporary, { force: true }).catch(() => undefined)
      throw error
    }
  }
}
