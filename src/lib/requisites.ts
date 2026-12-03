import "server-only";
import type { PaymentDetails } from "./nbu-qr";
import { orderNumber } from "./order";

/** Bank details come from secrets; `null` = not configured, the owner sends them by hand. */
export function getPaymentDetails(totalKopecks: number, orderId: number): PaymentDetails | null {
  const { SHOP_IBAN, SHOP_RECIPIENT, SHOP_TAX_ID } = process.env;
  if (!SHOP_IBAN || !SHOP_RECIPIENT || !SHOP_TAX_ID) return null;
  return {
    recipient: SHOP_RECIPIENT,
    iban: SHOP_IBAN,
    taxId: SHOP_TAX_ID,
    amount: (totalKopecks / 100).toFixed(2),
    purpose: `Замовлення №${orderNumber(orderId)}`,
  };
}
