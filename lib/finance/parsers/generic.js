import { rpAmount } from '../amount.js'

// Last-resort parser: any email mentioning an "Rp" amount. Cannot tell income from
// spending or which account, so it is a guess by construction and must stay unverified —
// it may only ever show up under `skipped`, never write a transaction.
// TODO before any change here: a generic "Rp" match is not a transaction. Leave verified
// false; real bank parsers are the only safe path to a write.
export const generic = {
  id: 'generic',
  sender: /./, // matches any sender; registry order puts it last
  verified: false,
  parse(email) {
    const amount = rpAmount(email.text)
    return amount ? { type: 'spending', amount, category: 'Other', note: email.subject ?? '', date: email.date } : null
  },
}