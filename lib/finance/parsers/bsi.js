// BSI (Bank Syariah Indonesia) transaction notification. Skeleton only.
// TODO before verified:true — confirm from a real BSI notification email:
//   1. the exact From address BSI uses (currently a guess),
//   2. the Indonesian wording for a debit ("Transaksi Debet"/"Pembayaran") vs a credit,
//   3. the amount format, and whether the reference/amount is split across lines,
//   4. whether the body's transaction date matches the email Date header.
export const bsi = {
  id: 'bsi',
  sender: /^no-?reply@(?:.*\.)?bsi\.co\.id$/i,
  verified: false,
  account: 'BSI',
  parse() {
    return null
  },
}