import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('../lib/finance/pipeline.js', () => ({
  run: vi.fn(async ({ dry }) => ({ ok: true, dry, added: [], skipped: [] })),
}))

const { default: handler } = await import('../api/cron/gmail.js')
const { run } = await import('../lib/finance/pipeline.js')

const call = (auth, url = '/api/cron/gmail') => {
  const headers = {}
  if (auth) headers.authorization = auth
  const req = { headers, url }
  const res = { code: 200, body: null, status(c) { this.code = c; return this }, json(b) { this.body = b; return this } }
  return handler(req, res).then(() => res)
}

beforeEach(() => { process.env.CRON_SECRET = 's3cret'; run.mockClear() })

describe('cron handler', () => {
  it('401s without the bearer secret and runs nothing', async () => {
    expect((await call()).code).toBe(401)
    expect((await call('Bearer wrong')).code).toBe(401)
    expect(run).not.toHaveBeenCalled()
  })

  it('401s when CRON_SECRET is unset', async () => {
    delete process.env.CRON_SECRET
    expect((await call('Bearer undefined')).code).toBe(401)
    expect(run).not.toHaveBeenCalled()
  })

  it('runs in write mode with the right bearer', async () => {
    const res = await call('Bearer s3cret')
    expect(res.code).toBe(200)
    expect(run).toHaveBeenCalledWith({ env: process.env, dry: false })
  })

  it('runs dry with ?dry=1', async () => {
    await call('Bearer s3cret', '/api/cron/gmail?dry=1')
    expect(run).toHaveBeenCalledWith({ env: process.env, dry: true })
  })
})