// ShopeePay transaction notification. Skeleton only.
// TODO before verified:true — confirm from a real ShopeePay email:
//   1. the exact From address (currently a guess; may be shopee.co.id, not shopeepay.co.id),
//   2. the wording for "payment" vs "top up / refund" (income) so direction is unambiguous,
//   3. the amount format (Shopee sometimes writes "Rp25.000" and sometimes "25.000"),
//   4. whether the body's transaction date matches the email Date header.
export const shopeepay = {
  id: 'shopeepay',
  sender: /^(?:no-?reply|noreply)@(?:.*\.)?shopee(?:pay)?\.co\.id$/i,
  verified: false,
  account: 'ShopeePay',
  parse() {
    return null
  },
}