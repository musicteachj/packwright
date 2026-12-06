import { createHash } from 'node:crypto'
import { DEFAULT_UPC_A_STOCK } from '@packwright/label-core'
import { INPUT_BOUNDS, LabelDocumentInput } from '@packwright/label-core/schema'
import mongoose from 'mongoose'
import supertest from 'supertest'
import { describe, expect, it, vi } from 'vitest'
import { createApp } from '../app'
import { LabelDocument } from './labelDocument'
import {
  DEFAULT_LABEL_WRITE_LIMITS,
  EDIT_TOKEN_HEADER,
  LABEL_CAP,
  type LabelWriteLimits,
} from './labelDocumentRoutes'
import { withDatabase } from '../testing/withDatabase'

const app = () => createApp({ enableLogging: false })
const STOCK = DEFAULT_UPC_A_STOCK
const A_LABEL = {
  name: 'Granola 340g',
  labelType: 'gs1-retail',
  stock: STOCK,
  data: { gtin: '036000291452' },
} as const

/**
 * A valid `us-food` label whose validated form is exactly `bytes` long as JSON.
 *
 * Measured on what `LabelDocumentInput` hands back, because that is what the
 * route measures: it may strip or default fields, and a body measured raw could
 * pass here and fail there. One ingredient name stops at
 * `INPUT_BOUNDS.ingredientName` characters, so the length is spread across
 * several, each an ASCII `x` run (one byte a character), and the last one takes
 * whatever is left over.
 */
function labelOfBytes(bytes: number) {
  const ingredients: { name: string }[] = [{ name: '' }]
  const label = {
    name: 'A long ingredient list',
    labelType: 'us-food',
    stock: STOCK,
    data: {
      statementOfIdentity: 'Granola',
      netQuantity: { inchPound: 'NET WT 12 OZ' },
      container: { shape: 'rectangular', widthMm: 120, heightMm: 240 },
      ingredients,
    },
  }
  const measure = () => Buffer.byteLength(JSON.stringify(LabelDocumentInput.parse(label)), 'utf8')
  const most = INPUT_BOUNDS.ingredientName
  while (bytes - measure() > most) {
    ingredients[ingredients.length - 1] = { name: 'x'.repeat(most) }
    ingredients.push({ name: '' })
  }
  const left = bytes - measure()
  expect(left, 'the last ingredient can take what is left').toBeGreaterThanOrEqual(0)
  ingredients[ingredients.length - 1] = { name: 'x'.repeat(left) }
  expect(measure()).toBe(bytes)
  return label
}

/** A label saved through the route, with the token its creator was handed. */
async function saved(body: object = A_LABEL): Promise<{ id: string; token: string }> {
  const response = await supertest(app()).post('/api/labels').send(body)
  expect(response.status).toBe(201)
  return { id: String(response.body.id), token: String(response.body.editToken) }
}

describe('/api/labels', () => {
  withDatabase()

  it('creates a label and returns it with an id', async () => {
    const response = await supertest(app()).post('/api/labels').send(A_LABEL)
    expect(response.status).toBe(201)
    expect(typeof response.body.id).toBe('string')
    expect(response.body.data).toEqual({ gtin: '036000291452' })
  })

  it('refuses a body whose data belongs to another label type', async () => {
    const response = await supertest(app())
      .post('/api/labels')
      .send({ ...A_LABEL, labelType: 'us-food' })
    expect(response.status).toBe(400)
    expect(response.body.detail).toBeInstanceOf(Array)
  })

  describe('the cap', () => {
    // Stored straight through the model, which is the one way past the route's
    // count, so these can stand a collection at any size, including above the
    // cap, the way a development database from before it can.
    const store = (count: number) =>
      LabelDocument.insertMany(
        Array.from({ length: count }, (_, index) => ({ ...A_LABEL, name: `Stored ${index}` })),
      )

    it('is one thousand', () => {
      expect(LABEL_CAP).toBe(1000)
    })

    it('takes the thousandth label', async () => {
      await store(999)
      expect((await supertest(app()).post('/api/labels').send(A_LABEL)).status).toBe(201)
      expect(await LabelDocument.countDocuments({})).toBe(1000)
    })

    it('refuses the thousand and first, saying what to do about it', async () => {
      await store(1000)
      // Refused before the insert, not only undone after it. The recount below
      // would also catch this, but by then an extra label has existed, counted
      // and openable by anyone who asked in that moment.
      const create = vi.spyOn(LabelDocument, 'create')
      let response
      let inserts
      try {
        response = await supertest(app()).post('/api/labels').send(A_LABEL)
        // Read before the restore: Vitest's `mockRestore` clears the calls it
        // recorded, so asserting afterwards passed whatever the route did.
        inserts = create.mock.calls.length
      } finally {
        create.mockRestore()
      }
      expect(inserts, 'nothing was inserted').toBe(0)
      expect(response.status).toBe(409)
      expect(response.body.error).toBe(
        'There are already 1,000 saved labels, which is as many as this app keeps. Labels are removed 7 days after their last change, so try again later, or delete one of yours from Saved labels.',
      )
      expect(await LabelDocument.countDocuments({})).toBe(1000)
    })

    it('takes its own label back out when the count it read had gone stale', async () => {
      // The race, made deterministic: another save landed between this one's
      // count and its insert, so the count says one fewer than is stored.
      await store(1000)
      const spy = vi.spyOn(LabelDocument, 'countDocuments').mockResolvedValueOnce(999 as never)
      try {
        const response = await supertest(app()).post('/api/labels').send(A_LABEL)
        expect(response.status).toBe(409)
      } finally {
        spy.mockRestore()
      }
      expect(await LabelDocument.countDocuments({}), 'not one over').toBe(1000)
    })

    it('still replaces a label at the cap', async () => {
      // Replacing adds nothing, and refusing it would leave every label at the
      // cap uneditable: the user's way out would be to delete their own work.
      await store(999)
      const { id, token } = await saved()
      const response = await supertest(app())
        .put(`/api/labels/${id}`)
        .set(EDIT_TOKEN_HEADER, token)
        .send({ ...A_LABEL, name: 'Renamed' })
      expect(response.status).toBe(200)
      expect(response.body.name).toBe('Renamed')
    })

    it('reports the cap and the whole collection’s count, naming no label', async () => {
      await store(3)
      const response = await supertest(app()).get('/api/labels')
      expect(response.status).toBe(200)
      expect(response.body).toEqual({ cap: 1000, count: 3, labels: [] })
    })

    it('counts honestly above the cap, where a database predates it', async () => {
      await store(1005)
      expect((await supertest(app()).get('/api/labels')).body.count).toBe(1005)
    })
  })

  describe('the list', () => {
    // `docs/security-review-2026-10-18.md`, finding 4: the list used to be every
    // label there was, so anyone could read off every link and, with it, every
    // label. A browser now lists the ids it saved, and the server answers for
    // those alone.
    it('names no label it was not asked about', async () => {
      await saved({ ...A_LABEL, name: 'Somebody else’s' })
      const response = await supertest(app()).get('/api/labels')
      expect(response.body.labels).toEqual([])
    })

    it('lists the labels it is asked about, newest first, without their data', async () => {
      const older = await saved({ ...A_LABEL, name: 'Older' })
      // Mongo stores milliseconds. Two creates inside one of them tie on
      // `updatedAt` and the sort is then arbitrary.
      await new Promise((resolve) => setTimeout(resolve, 5))
      const newer = await saved({ ...A_LABEL, name: 'Newer' })
      await saved({ ...A_LABEL, name: 'Not asked about' })

      const response = await supertest(app()).get(`/api/labels?ids=${older.id},${newer.id}`)

      expect(response.status).toBe(200)
      expect(response.body.labels.map((entry: { name: string }) => entry.name)).toEqual([
        'Newer',
        'Older',
      ])
      // A list needs names and dates, not the labels themselves.
      expect(response.body.labels[0]).not.toHaveProperty('data')
      expect(response.body.count, 'the collection, not the answer').toBe(3)
    })

    it('leaves out an id that names nothing, so a browser can forget it', async () => {
      const kept = await saved()
      const response = await supertest(app()).get(
        `/api/labels?ids=${kept.id},64b7f0000000000000000000`,
      )
      expect(response.body.labels.map((entry: { id: string }) => entry.id)).toEqual([kept.id])
    })

    it.each([
      ['an id that is not an ObjectId', '?ids=nonsense'],
      ['an empty entry', '?ids=64b7f0000000000000000000,'],
      // Express parses a repeated parameter into an array.
      ['a repeated parameter', '?ids=64b7f0000000000000000000&ids=64b7f0000000000000000001'],
    ])('refuses %s', async (_case, query) => {
      const response = await supertest(app()).get(`/api/labels${query}`)
      expect(response.status).toBe(400)
      expect(response.body.error).toBe('Invalid label list')
    })

    it('a list asks about at most 200 ids', async () => {
      // Not the cap: a URL naming 1,000 ids is about 25 KB, past Node's 16 KB
      // header limit, so a browser holding more asks in turns.
      const ids = (count: number) =>
        Array.from({ length: count }, (_, index) => index.toString(16).padStart(24, '0')).join(',')
      expect((await supertest(app()).get(`/api/labels?ids=${ids(200)}`)).status).toBe(200)
      const response = await supertest(app()).get(`/api/labels?ids=${ids(201)}`)
      expect(response.status).toBe(400)
      expect(response.body.error).toBe('Invalid label list')
      expect(response.body.detail.join(' ')).toContain('up to 200')
    })
  })

  describe('the size of a label', () => {
    const TOO_LARGE =
      'This label is too large to save: a saved label can be at most 64 KB. Shorten its longest fields, or export it as a PDF instead.'

    it('refuses a label past 64 KB, on create and on replace', async () => {
      const over = labelOfBytes(65_537)
      const created = await supertest(app()).post('/api/labels').send(over)
      expect(created.status).toBe(413)
      expect(created.body.error).toBe(TOO_LARGE)
      expect(await LabelDocument.countDocuments({}), 'nothing stored').toBe(0)

      const { id, token } = await saved()
      const replaced = await supertest(app())
        .put(`/api/labels/${id}`)
        .set(EDIT_TOKEN_HEADER, token)
        .send(over)
      expect(replaced.status).toBe(413)
      expect(replaced.body.error).toBe(TOO_LARGE)
      const kept = await LabelDocument.findById(id).lean()
      expect(kept?.name, 'the stored label is as it was').toBe('Granola 340g')
      expect(kept?.labelType).toBe('gs1-retail')
    })

    it('takes a label of exactly 64 KB, on create and on replace', async () => {
      const most = labelOfBytes(65_536)
      expect((await supertest(app()).post('/api/labels').send(most)).status).toBe(201)
      const { id, token } = await saved()
      const replaced = await supertest(app())
        .put(`/api/labels/${id}`)
        .set(EDIT_TOKEN_HEADER, token)
        .send(most)
      expect(replaced.status).toBe(200)
      expect(replaced.body.labelType).toBe('us-food')
    })
  })

  describe('the edit token', () => {
    // `docs/security-review-2026-10-18.md`, finding 4: any caller could overwrite
    // or delete any label. Creating one now returns a secret, and changing or
    // deleting it needs that secret back. Reading stays open, by link.
    it('is handed back once, on create, and stored only as a hash', async () => {
      const response = await supertest(app()).post('/api/labels').send(A_LABEL)
      expect(typeof response.body.editToken).toBe('string')
      expect(response.body.editToken.length).toBeGreaterThanOrEqual(43)
      expect(response.body).not.toHaveProperty('editTokenHash')

      const stored = await LabelDocument.collection.findOne({
        _id: new mongoose.Types.ObjectId(String(response.body.id)),
      })
      expect(stored?.editTokenHash).toBe(
        createHash('sha256').update(String(response.body.editToken)).digest('hex'),
      )
      expect(JSON.stringify(stored)).not.toContain(String(response.body.editToken))
    })

    it('is never served by a read, a replace or the list', async () => {
      const { id, token } = await saved()
      const read = await supertest(app()).get(`/api/labels/${id}`)
      const replaced = await supertest(app())
        .put(`/api/labels/${id}`)
        .set(EDIT_TOKEN_HEADER, token)
        .send(A_LABEL)
      const listed = await supertest(app()).get(`/api/labels?ids=${id}`)
      for (const body of [read.body, replaced.body, listed.body]) {
        expect(JSON.stringify(body)).not.toMatch(/editToken/)
      }
    })

    it('belongs to a label whose id cannot be worked out from another’s', async () => {
      // A default ObjectId keeps five bytes fixed for the life of the process,
      // and counts up in the last three, so one saved label told its creator
      // most of every other id: the list of every label, back by guessing. Two
      // ids from one process sharing those five bytes is what a default looks
      // like; random ones share them once in 2^40. Found by the high review.
      const first = await saved()
      const second = await saved()
      expect(first.id.slice(8, 18)).not.toBe(second.id.slice(8, 18))
      expect(first.id).toMatch(/^[0-9a-f]{24}$/)
    })

    it('is different for every label', async () => {
      const first = await saved()
      const second = await saved()
      expect(first.token).not.toBe(second.token)
    })

    const NOT_YOURS = 'This label can be changed only from the browser that saved it.'

    it.each([
      ['no token', undefined],
      ['a wrong token', 'not-the-token'],
      ['an empty token', ''],
    ])('refuses a replace with %s, and leaves the label as it was', async (_case, token) => {
      const { id } = await saved()
      const attempt = supertest(app()).put(`/api/labels/${id}`)
      if (token !== undefined) attempt.set(EDIT_TOKEN_HEADER, token)
      const response = await attempt.send({ ...A_LABEL, name: 'Overwritten' })

      expect(response.status).toBe(403)
      expect(response.body.error).toBe(NOT_YOURS)
      expect((await LabelDocument.findById(id).lean())?.name).toBe('Granola 340g')
    })

    it.each([
      ['no token', undefined],
      ['a wrong token', 'not-the-token'],
      ['an empty token', ''],
    ])('refuses a delete with %s, and keeps the label', async (_case, token) => {
      const { id } = await saved()
      const attempt = supertest(app()).delete(`/api/labels/${id}`)
      if (token !== undefined) attempt.set(EDIT_TOKEN_HEADER, token)
      const response = await attempt

      expect(response.status).toBe(403)
      expect(response.body.error).toBe(NOT_YOURS)
      expect(await LabelDocument.findById(id)).not.toBeNull()
    })

    it('does not let one label’s token change another', async () => {
      const mine = await saved()
      const theirs = await saved()
      const put = await supertest(app())
        .put(`/api/labels/${theirs.id}`)
        .set(EDIT_TOKEN_HEADER, mine.token)
        .send({ ...A_LABEL, name: 'Overwritten' })
      const deleted = await supertest(app())
        .delete(`/api/labels/${theirs.id}`)
        .set(EDIT_TOKEN_HEADER, mine.token)
      expect([put.status, deleted.status]).toEqual([403, 403])
      expect((await LabelDocument.findById(theirs.id).lean())?.name).toBe('Granola 340g')
    })

    it('opens nothing on a label stored before there were tokens', async () => {
      // No hash, so no token can match it: such a label is readable by its link
      // and nothing else, until it expires.
      const old = await LabelDocument.create(A_LABEL)
      for (const token of ['', 'anything']) {
        const put = await supertest(app())
          .put(`/api/labels/${old._id}`)
          .set(EDIT_TOKEN_HEADER, token)
          .send(A_LABEL)
        const deleted = await supertest(app())
          .delete(`/api/labels/${old._id}`)
          .set(EDIT_TOKEN_HEADER, token)
        expect([put.status, deleted.status]).toEqual([403, 403])
      }
      expect((await supertest(app()).get(`/api/labels/${old._id}`)).status).toBe(200)
    })

    it('still opens the label after a replace', async () => {
      // A replace writes exactly the fields it names, so a replacement that left
      // the hash out would make every label uneditable after its first edit.
      const { id, token } = await saved()
      const put = (name: string) =>
        supertest(app())
          .put(`/api/labels/${id}`)
          .set(EDIT_TOKEN_HEADER, token)
          .send({ ...A_LABEL, name })
      expect((await put('First edit')).status).toBe(200)
      expect((await put('Second edit')).status).toBe(200)
      expect(
        (await supertest(app()).delete(`/api/labels/${id}`).set(EDIT_TOKEN_HEADER, token)).status,
      ).toBe(204)
    })

    it('answers 404 rather than 403 for a label that does not exist', async () => {
      const { token } = await saved()
      const response = await supertest(app())
        .delete('/api/labels/64b7f0000000000000000000')
        .set(EDIT_TOKEN_HEADER, token)
      expect(response.status).toBe(404)
    })
  })

  describe('the write limits', () => {
    // `docs/security-review-2026-10-18.md`, finding 4: nothing limited writes, so
    // one caller could fill the cap in a few seconds.
    const limited = (limits: Partial<LabelWriteLimits> = {}) =>
      createApp({
        enableLogging: false,
        trustProxyHops: 1,
        labelWriteLimits: { ...DEFAULT_LABEL_WRITE_LIMITS, ...limits },
      })
    const from = (test: supertest.Test, address: string) => test.set('X-Forwarded-For', address)

    it('are ten creates, three hundred replaces and two hundred deletes an hour', () => {
      expect(DEFAULT_LABEL_WRITE_LIMITS).toEqual({
        createsPerHour: 10,
        replacesPerHour: 300,
        deletesPerHour: 200,
      })
    })

    it('refuse an eleventh create from one address, and not from the next', async () => {
      const server = limited()
      const statuses: number[] = []
      for (let index = 0; index < 11; index++) {
        statuses.push(
          (await from(supertest(server).post('/api/labels'), '203.0.113.1').send(A_LABEL)).status,
        )
      }
      expect(statuses).toEqual([...Array<number>(10).fill(201), 429])
      expect(await LabelDocument.countDocuments({}), 'the eleventh was not stored').toBe(10)

      const elsewhere = await from(supertest(server).post('/api/labels'), '198.51.100.7').send(
        A_LABEL,
      )
      expect(elsewhere.status).toBe(201)
    })

    it('refuse a replace past the hourly figure', async () => {
      const server = limited({ replacesPerHour: 2 })
      const { id, token } = await saved()
      const statuses: number[] = []
      for (let index = 0; index < 3; index++) {
        statuses.push(
          (
            await from(supertest(server).put(`/api/labels/${id}`), '203.0.113.1')
              .set(EDIT_TOKEN_HEADER, token)
              .send({ ...A_LABEL, name: `Edit ${index}` })
          ).status,
        )
      }
      expect(statuses).toEqual([200, 200, 429])
      expect((await LabelDocument.findById(id).lean())?.name).toBe('Edit 1')
    })

    it('refuse a delete past the hourly figure', async () => {
      const server = limited({ deletesPerHour: 1 })
      const first = await saved()
      const second = await saved()
      const remove = ({ id, token }: { id: string; token: string }) =>
        from(supertest(server).delete(`/api/labels/${id}`), '203.0.113.1').set(
          EDIT_TOKEN_HEADER,
          token,
        )
      expect([(await remove(first)).status, (await remove(second)).status]).toEqual([204, 429])
      expect(await LabelDocument.findById(second.id)).not.toBeNull()
    })

    it('count each kind of write separately, and leave reads alone', async () => {
      const server = limited({ createsPerHour: 1 })
      const created = await from(supertest(server).post('/api/labels'), '203.0.113.1').send(A_LABEL)
      expect(created.status).toBe(201)
      const id = String(created.body.id)
      const put = await from(supertest(server).put(`/api/labels/${id}`), '203.0.113.1')
        .set(EDIT_TOKEN_HEADER, String(created.body.editToken))
        .send(A_LABEL)
      expect(put.status, 'a replace is not a create').toBe(200)
      for (let index = 0; index < 3; index++) {
        expect((await from(supertest(server).get(`/api/labels/${id}`), '203.0.113.1')).status).toBe(
          200,
        )
      }
    })
  })

  it('expires a label seven days after its last change', async () => {
    // A TTL index on `updatedAt`, which every replace moves. Asserted on the
    // index rather than by waiting: Mongo's TTL monitor runs once a minute, and
    // `withDatabase` drops the database, indexes and all, between tests, so the
    // index is built here first.
    await LabelDocument.createIndexes()
    const indexes = await LabelDocument.collection.indexes()
    const ttl = indexes.filter((index) => index.expireAfterSeconds !== undefined)
    expect(ttl.find((index) => index.key.updatedAt === 1)?.expireAfterSeconds).toBe(604800)
  })

  it('expires a label thirty days after it was first saved, however often it is saved', async () => {
    // The seven days above restart on every save, so without this a label saved once a week
    // was public text on this domain for good. Asserted on the index, as above.
    await LabelDocument.createIndexes()
    const indexes = await LabelDocument.collection.indexes()
    const ttl = indexes.filter((index) => index.expireAfterSeconds !== undefined)
    expect(ttl.map((index) => index.key)).toEqual(
      expect.arrayContaining([{ updatedAt: 1 }, { createdAt: 1 }]),
    )
    expect(ttl.find((index) => index.key.createdAt === 1)?.expireAfterSeconds).toBe(2_592_000)
  })

  it('keeps the first save\u2019s date through a replace, so the thirty days cannot restart', async () => {
    const created = await supertest(app()).post('/api/labels').send(A_LABEL)
    const { id, editToken } = created.body as { id: string; editToken: string }
    const first = (await LabelDocument.findById(id).lean())!.createdAt
    const put = await supertest(app())
      .put(`/api/labels/${id}`)
      .set('X-Edit-Token', editToken)
      .send({ ...A_LABEL, name: 'Renamed' })
    expect(put.status).toBe(200)
    expect((await LabelDocument.findById(id).lean())!.createdAt).toEqual(first)
  })

  it('still opens a label saved with an invisible formatting character, without it', async () => {
    // The schema removes these on the way in; a label stored before it did still holds one, and
    // a read re-parses what is stored. Refusing them would have made such a label answer 500.
    const created = await LabelDocument.create({ ...A_LABEL, name: 'whole\u00ADwheat granola' })
    const response = await supertest(app()).get(`/api/labels/${created._id}`)
    expect(response.status).toBe(200)
    expect(response.body.name).toBe('wholewheat granola')
  })

  it('reads one label in full', async () => {
    const created = await LabelDocument.create(A_LABEL)
    const response = await supertest(app()).get(`/api/labels/${created._id}`)
    expect(response.status).toBe(200)
    expect(response.body.data).toEqual({ gtin: '036000291452' })
  })

  it('answers 404 for an id that is not an ObjectId', async () => {
    // A request for a label that does not exist, which is what 404 means.
    // Letting Mongoose's cast error become a 500 reports a server fault for a
    // client's typo.
    expect((await supertest(app()).get('/api/labels/nonsense')).status).toBe(404)
  })

  it('answers 404 for a well-formed id that names nothing', async () => {
    expect((await supertest(app()).get('/api/labels/64b7f0000000000000000000')).status).toBe(404)
  })

  it('does not serve a field the schema no longer describes', async () => {
    // Reading validates, and what was validated is what must be sent. Zod strips
    // keys it does not know, so parsing and then serving the original checks
    // nothing a client can see — and a stale value reaching a client is a value
    // that can be sent back.
    const created = await LabelDocument.create(A_LABEL)
    await LabelDocument.collection.updateOne(
      { _id: created._id },
      { $set: { 'data.legacyField': 'stale' } },
    )

    const response = await supertest(app()).get(`/api/labels/${created._id}`)

    expect(response.status).toBe(200)
    expect(response.body.data).not.toHaveProperty('legacyField')
    expect(response.body.data).toEqual({ gtin: '036000291452' })
  })

  it('replaces a label rather than merging into it', async () => {
    const { id, token } = await saved()
    const response = await supertest(app())
      .put(`/api/labels/${id}`)
      .set(EDIT_TOKEN_HEADER, token)
      .send({ ...A_LABEL, name: 'Renamed' })
    expect(response.status).toBe(200)
    expect(response.body.name).toBe('Renamed')
  })

  it('keeps the date a label was created, and moves the date it changed', async () => {
    // `findOneAndReplace` re-dated the label on every edit, because a
    // replacement body carries no `createdAt` and mongoose fills it with the
    // current time. Nothing noticed: the test above asserts only the name.
    const { id, token } = await saved()
    const before = (await LabelDocument.findById(id).lean())!.createdAt.toISOString()
    // Mongo stores milliseconds, so an edit in the same millisecond is
    // indistinguishable from no edit at all.
    await new Promise((resolve) => setTimeout(resolve, 5))

    const response = await supertest(app())
      .put(`/api/labels/${id}`)
      .set(EDIT_TOKEN_HEADER, token)
      .send({ ...A_LABEL, name: 'Renamed' })

    expect(response.body.createdAt, 'the label was not created again').toBe(before)
    expect(new Date(response.body.updatedAt).getTime()).toBeGreaterThan(new Date(before).getTime())
  })

  it('clears a field an older shape left behind', async () => {
    // A replace and not a `$set`: updating the fields the schema knows about
    // leaves anything it does not, and a stale value becomes live again the day
    // a field name is reused. Nothing becomes label data silently.
    const { id, token } = await saved()
    const _id = new mongoose.Types.ObjectId(id)
    await LabelDocument.collection.updateOne({ _id }, { $set: { legacyField: 'stale' } })

    await supertest(app())
      .put(`/api/labels/${id}`)
      .set(EDIT_TOKEN_HEADER, token)
      .send({ ...A_LABEL, name: 'Renamed' })

    expect(await LabelDocument.collection.findOne({ _id })).not.toHaveProperty('legacyField')
  })

  it('deletes a label', async () => {
    const { id, token } = await saved()
    expect(
      (await supertest(app()).delete(`/api/labels/${id}`).set(EDIT_TOKEN_HEADER, token)).status,
    ).toBe(204)
    expect(await LabelDocument.findById(id)).toBeNull()
  })

  it('reports a stored document that no longer validates rather than serving it', async () => {
    // The guard that cannot be reached by using the API normally, which is why
    // it is asserted here. A label saved under an older shape must not be handed
    // to the engine to mis-draw, or to a rule to mis-judge.
    const created = await LabelDocument.create({ ...A_LABEL, data: { gtin: 'not-a-gtin' } })
    const response = await supertest(app()).get(`/api/labels/${created._id}`)
    expect(response.status).toBe(500)
    expect(JSON.stringify(response.body)).toContain(String(created._id))
  })

  it('leaves the export routes reachable on the same mount path', async () => {
    // `/api/labels/:id` is one segment; `/api/labels/upc-a/export` is two and
    // POST-only. Asserted because "the CRUD router shadowed the exports" is the
    // kind of thing found in production rather than by reading.
    const response = await supertest(app())
      .post('/api/labels/upc-a/export')
      .send({ gtin: '036000291452' })
    expect(response.status).toBe(200)
  })
})
