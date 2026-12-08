// Test parser, used only to prove the pipeline end to end. Sender is a domain nobody owns.
// Body is a JSON object, so the coordinator can append one email and see a real write:
//   {"type":"spending","amount":25000,"category":"Food","note":"Kopi","date":"2026-12-09"}
export const fixture = {
  id: 'fixture',
  sender: /^fixture@glowup\.test$/i,
  verified: true,
  account: 'BCA',
  parse(email) {
    // Never live in production: the repo is public, so the trigger is world-readable.
    if (process.env.FINANCE_ALLOW_FIXTURE !== '1') return null
    const m = /\{[\s\S]*\}/.exec(String(email.text ?? ''))
    if (!m) return null
    let o
    try { o = JSON.parse(m[0]) } catch { return null }
    if (!o || (o.type !== 'spending' && o.type !== 'income')) return null
    return {
      type: o.type,
      amount: o.amount,
      category: o.category,
      note: o.note ?? 'fixture',
      date: o.date ?? email.date,
    }
  },
}