import { format, parseISO } from "date-fns";

const money = (value: unknown) =>
  new Intl.NumberFormat("en-AU", {
    style: "currency",
    currency: "AUD",
  }).format(Number(value) || 0);

function displayDate(value: unknown) {
  if (!value) return "—";
  const raw = String(value).slice(0, 10);
  try {
    return format(parseISO(raw), "dd/MM/yyyy");
  } catch {
    return raw;
  }
}

export default function PayslipInvoiceTemplate({
  invoice,
  company,
  payslip,
}: {
  invoice: any;
  company: any;
  payslip: any;
}) {
  const employee = payslip?.employee;
  const employeeName = invoice.customerName || payslip?.employeeName ||
    (employee ? `${employee.firstName} ${employee.lastName}` : "Employee");
  const invoiceItem = invoice.items?.[0];
  const quantity = Number(invoiceItem?.quantity) || Number(payslip?.hours) || 0;
  const unitPrice = Number(invoiceItem?.unitPrice) || Number(payslip?.payRate) || 0;
  const amount = Number(invoiceItem?.amount ?? invoice.totalAmount) || 0;
  const sourceReference = payslip?.referenceNumber || payslip?.earningsName || "Services";
  const companyAddress = company?.address || payslip?.companyAddress;
  const companyAbn = String(
    company?.registrationNumber || company?.taxNumber || payslip?.companyAbn || "",
  ).replace(/^ABN\s*[:#-]?\s*/i, "");
  const bsb = employee?.bsb;
  const account = payslip?.bankAccount || employee?.bankAccount;

  return (
    <article
      className="payslip-invoice-template mx-auto w-full max-w-[210mm] border-2 border-black bg-white p-5 font-serif text-[13px] text-black sm:p-8"
      style={{ minHeight: "270mm" }}
    >
      <header className="relative min-h-[220px] border-b-2 border-black pb-6">
        <h1 className="pt-1 text-center text-4xl font-bold tracking-wide">INVOICE</h1>
        <div className="mt-12 grid grid-cols-2 gap-6">
          <div className="space-y-1">
            <p><b>TO:</b> {company?.name || "Company"}</p>
            <p><b>Company address:</b> {companyAddress || "—"}</p>
            <p><b>Company ABN:</b> {companyAbn || "—"}</p>
            <div className="mt-6 space-y-1">
              <p><b>From :</b> {employeeName}</p>
              {(invoice.customerAddress || payslip?.employeeAddress || employee?.address) && (
                <p><b>Address</b> {invoice.customerAddress || payslip?.employeeAddress || employee?.address}</p>
              )}
              {employee?.abn && <p><b>ABN:</b> {employee.abn}</p>}
              {employee?.phone && <p><b>Contact No-</b> {employee.phone}</p>}
            </div>
          </div>
          <div className="space-y-2 text-right">
            <p><b>DATE:</b> {displayDate(invoice.issueDate)}</p>
            <p><b>INVOICE #</b> {invoice.invoiceNumber}</p>
            <p className="mt-8"><b>For:</b> {sourceReference}</p>
          </div>
        </div>
      </header>

      <table className="w-full border-collapse">
        <thead>
          <tr className="h-9 text-center">
            <th className="w-[56%] border-r border-black px-2">DESCRIPTION</th>
            <th className="w-[12%] border-r border-black px-2">HOURS</th>
            <th className="w-[14%] border-r border-black px-2">RATE</th>
            <th className="w-[18%] px-2">AMOUNT</th>
          </tr>
        </thead>
        <tbody>
          <tr className="h-[320px] border-y border-black align-top">
            <td className="relative border-r border-black p-2">
              <p className="whitespace-pre-line">{invoiceItem?.description || payslip?.earningsName || "Services"}</p>
              {invoice.status === "paid" && (
                <div className="pointer-events-none absolute left-4 top-[55%] -rotate-[12deg] border-[5px] border-black/75 px-5 py-1 text-5xl font-black tracking-widest text-black/75">
                  PAID
                </div>
              )}
            </td>
            <td className="border-r border-black p-2 text-center">{quantity ? quantity.toFixed(2) : "—"}</td>
            <td className="border-r border-black p-2 text-center">{money(unitPrice)}</td>
            <td className="p-2 text-right">{money(amount)}</td>
          </tr>
          <tr className="h-8 border-b border-black">
            <td colSpan={3} className="border-r border-black px-2">
              <b>Bank Details:</b>
              {bsb && <> &nbsp; BSB - {bsb}</>}
              {account && <> &nbsp; Account - {account}</>}
            </td>
            <td />
          </tr>
          <tr className="h-8 border-b border-black">
            <td colSpan={3} className="border-r border-black px-2">
              <b>Name:</b> {employeeName}
            </td>
            <td />
          </tr>
          <tr className="h-9 font-bold">
            <td colSpan={3} className="border-r border-black px-2">Total</td>
            <td className="px-2 text-right">{money(invoice.totalAmount)}</td>
          </tr>
        </tbody>
      </table>
    </article>
  );
}
