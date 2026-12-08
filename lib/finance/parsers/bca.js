// BCA transaction notification. Skeleton only: verified:false means the cron will never
// write from it, only report it under `skipped`.
// TODO before verified:true — confirm from a real BCA notification email:
//   1. the exact From address BCA uses (currently a guess: no-reply@bca.co.id),
//   2. the wording that marks a debit vs a credit ("Transaksi Debit" / "Transaksi Kredit"),
//   3. whether the amount is written as "Rp25.000" or "IDR 25,000.00",
//   4. whether the transaction date in the body matches the email Date header.
export const bca = {
  id: 'bca',
  sender: /^no-?reply@(?:.*\.)?bca\.co\.id$/i,
  verified: false,
  account: 'BCA',
  parse() {
    return null
  },
}