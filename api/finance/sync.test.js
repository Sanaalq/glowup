// The guard rails matter more than the happy path: this route is reachable by anyone on the
// internet, so it must refuse before it touches mail or the database.
import { describe, it, expect } from 'vitest'
import handler from './sync.js'

const fakeRes = () => {
  const res = { statusCode: 200, body: null }
  res.status = (c) => { res.statusCode = c; return res }
  res.json = (b) => { res.body = b; return res }
  return res
}

describe('POST /api/finance/sync', () => {
  it('refuses anything but POST', async () => {
    const res = fakeRes()
    await handler({ method: 'GET', headers: {} }, res)
    expect(res.statusCode).toBe(405)
  })

  it('refuses a request with no access token', async () => {
    const res = fakeRes()
    await handler({ method: 'POST', headers: {} }, res)
    expect(res.statusCode).toBe(401)
    expect(res.body.ok).toBe(false)
  })
})