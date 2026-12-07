export const PAYSLIP_INVOICE_PREFIX = "PSI-";
export const COMPENSATION_ITEM_PREFIX = "COMPENSATION:";

export const getInvoiceServiceDescription = (value: unknown) =>
  String(value || "").trim() || "Services";

export const isPayslipInvoiceNumber = (invoiceNumber: string) =>
  invoiceNumber.startsWith(PAYSLIP_INVOICE_PREFIX);

export const getSourcePayslipId = (invoiceNumber: string) => {
  if (!isPayslipInvoiceNumber(invoiceNumber)) return null;
  const id = Number(invoiceNumber.slice(PAYSLIP_INVOICE_PREFIX.length));
  return Number.isInteger(id) && id > 0 ? id : null;
};
