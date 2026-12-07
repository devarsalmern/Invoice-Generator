export const PAYSLIP_INVOICE_PREFIX = "PSI-";
export const COMPENSATION_ITEM_PREFIX = "COMPENSATION:";

export const cleanInvoiceServiceDescription = (value: unknown) => {
  const cleaned = String(value || "")
    .replace(/\b(?:exterior|interior)\s+painting\b/gi, "")
    .replace(/\bpainting\b/gi, "")
    .replace(/\s+/g, " ")
    .trim();
  return cleaned || "Services";
};

export const isPayslipInvoiceNumber = (invoiceNumber: string) =>
  invoiceNumber.startsWith(PAYSLIP_INVOICE_PREFIX);

export const getSourcePayslipId = (invoiceNumber: string) => {
  if (!isPayslipInvoiceNumber(invoiceNumber)) return null;
  const id = Number(invoiceNumber.slice(PAYSLIP_INVOICE_PREFIX.length));
  return Number.isInteger(id) && id > 0 ? id : null;
};
