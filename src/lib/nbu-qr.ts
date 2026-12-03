/**
 * NBU payment QR (format 002): any Ukrainian banking app scans it and fills in the
 * recipient, IBAN, amount and purpose. The QR holds a bank.gov.ua link with the payload
 * in base64url.
 */
export type PaymentDetails = {
  recipient: string;
  iban: string;
  taxId: string;
  /** "115.00" */
  amount: string;
  purpose: string;
};

export function nbuQrLink(d: PaymentDetails): string {
  const payload = [
    "BCD", // service tag
    "002", // format version
    "1", // UTF-8
    "UCT", // credit transfer
    "", // BIC (not used for UAH)
    d.recipient,
    d.iban,
    `UAH${d.amount}`,
    d.taxId,
    "", // purpose code
    "", // reference
    d.purpose,
    "", // text for the payer
  ].join("\n");
  return `https://bank.gov.ua/qr/${Buffer.from(payload, "utf8").toString("base64url")}`;
}
