import "server-only";
import { headers } from "next/headers";
import { getOrder, setCustomerEmailSent } from "@/db/queries/order";
import { inBackground } from "./background";
import { sendEmail } from "./email";
import { orderEmail } from "./order-email";
import { getPaymentDetails } from "./requisites";

/** Order confirmation. Call from a request: the page link uses the host being served. */
export async function notifyCustomer(token: string) {
  const h = await headers();
  const origin = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`;

  inBackground("Customer email", async () => {
    const found = await getOrder(token);
    if (!found) return;
    const { order, items } = found;
    const mail = orderEmail(
      { ...order, items },
      order.payment === "iban" ? getPaymentDetails(order.total, order.id) : null,
      `${origin}/checkout/done/${token}`,
    );
    const sent = await sendEmail({
      to: order.email,
      ...mail,
      idempotencyKey: `order-email-${order.id}`,
    });
    if (sent) await setCustomerEmailSent(order.id);
  });
}
