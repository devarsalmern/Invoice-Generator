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
    return format(parseISO(raw), "d MMM yyyy");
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
  const invoiceItems = invoice.items?.length
    ? invoice.items
    : [{
      description: payslip?.earningsName || "Ordinary hours",
      quantity: payslip?.hours,
      unitPrice: payslip?.payRate,
      amount: Number(payslip?.payRate || 0) * Number(payslip?.hours || 0),
    }];
  const earningTotal = invoiceItems.reduce(
    (sum: number, item: any) => sum + (Number(item.amount) || 0),
    0,
  );
  const organizationNumber = String(company?.registrationNumber || "")
    .replace(/^ABN\s*[:#-]?\s*/i, "") || "—";
  const netPay = Number(payslip?.netSalary) || Number(invoice.totalAmount) || 0;
  const compensationItems = [
    { label: "Ordinary pay", amount: Number(payslip?.basicSalary) || 0 },
    { label: "Overtime", amount: Number(payslip?.overtime) || 0 },
    { label: "Bonus", amount: Number(payslip?.bonus) || 0 },
    { label: "Housing allowance", amount: Number(payslip?.housingAllowance) || 0 },
    { label: "Transport allowance", amount: Number(payslip?.transportAllowance) || 0 },
    { label: "Superannuation", amount: Number(payslip?.superAmount) || 0 },
  ].filter((item) => item.amount !== 0);
  const bsb = employee?.bsb;
  const account = payslip?.bankAccount || employee?.bankAccount;

  return (
    <article
      className="payslip-invoice-template mx-auto w-full max-w-[210mm] border border-gray-300 bg-white p-6 font-sans text-sm text-gray-900 sm:p-10"
      style={{ minHeight: "270mm" }}
    >
      <header className="border-b border-gray-300 pb-6 text-center">
        <h1 className="text-3xl font-bold tracking-wide">INVOICE</h1>
        <p className="mt-3 text-lg font-semibold">{company?.name || "Company"}</p>
        <p className="text-gray-600">Organization number: {organizationNumber}</p>
        <p className="whitespace-pre-line text-gray-600">Address: {company?.address || "—"}</p>
      </header>

      <section className="grid grid-cols-2 gap-6 border-b border-gray-300 py-6">
        <div className="space-y-2">
          <p><b>Employee name:</b> {employeeName}</p>
          {(invoice.customerAddress || payslip?.employeeAddress || employee?.address) && (
            <p className="whitespace-pre-line"><b>Employee address:</b> {invoice.customerAddress || payslip?.employeeAddress || employee?.address}</p>
          )}
          {employee?.abn && <p><b>Employee ABN:</b> {employee.abn}</p>}
          <p><b>Hourly rate:</b> {money(invoiceItems[0]?.unitPrice || payslip?.payRate)}</p>
        </div>
        <div className="space-y-2 text-right">
          <p><b>Invoice number:</b> {invoice.invoiceNumber}</p>
          <p><b>Invoice date:</b> {displayDate(invoice.issueDate)}</p>
          <p><b>Pay period:</b> {displayDate(payslip?.periodStart)} to {displayDate(payslip?.periodEnd)}</p>
          <p><b>Pay date:</b> {displayDate(payslip?.datePaid)}</p>
        </div>
      </section>

      <section className="mt-6">
        <h2 className="mb-2 font-bold">Entitlements</h2>
        <table className="w-full border-collapse text-left">
          <thead className="bg-gray-100">
            <tr>
              <th className="p-2">Description</th>
              <th className="p-2 text-right">Hours / units</th>
              <th className="p-2 text-right">Rate</th>
              <th className="p-2 text-right">Total</th>
            </tr>
          </thead>
          <tbody>
            {invoiceItems.map((item: any, index: number) => (
              <tr key={item.id || index} className="border-b border-gray-200">
                <td className="whitespace-pre-line p-2">{item.description || "Ordinary hours"}</td>
                <td className="p-2 text-right">{Number(item.quantity || 0).toFixed(2)}</td>
                <td className="p-2 text-right">{money(item.unitPrice)}</td>
                <td className="p-2 text-right">{money(item.amount)}</td>
              </tr>
            ))}
            <tr className="bg-gray-100 font-bold">
              <td className="p-2" colSpan={3}>Total</td>
              <td className="p-2 text-right">{money(earningTotal || invoice.subtotal)}</td>
            </tr>
          </tbody>
        </table>
      </section>

      <section className="mt-6">
        <h2 className="mb-2 font-bold">Compensation</h2>
        <table className="w-full border-collapse text-left">
          <thead className="bg-gray-100">
            <tr>
              <th className="p-2">Description</th>
              <th className="p-2 text-right">Total</th>
            </tr>
          </thead>
          <tbody>
            {compensationItems.length ? compensationItems.map((item) => (
              <tr key={item.label} className="border-b border-gray-200">
                <td className="p-2">{item.label}</td>
                <td className="p-2 text-right">{money(item.amount)}</td>
              </tr>
            )) : (
              <tr className="border-b border-gray-200">
                <td className="p-2">Gross pay</td>
                <td className="p-2 text-right">{money(earningTotal || invoice.subtotal)}</td>
              </tr>
            )}
            <tr className="bg-gray-100 font-bold">
              <td className="p-2">Total compensation</td>
              <td className="p-2 text-right">{money(compensationItems.reduce((sum, item) => sum + item.amount, 0) || earningTotal || invoice.subtotal)}</td>
            </tr>
          </tbody>
        </table>
      </section>

      <section className="mt-6 border border-gray-300 p-4">
        <h2 className="font-bold">Net pay</h2>
        <p className="mt-2">Bank details: {bsb ? `BSB ${bsb} · ` : ""}{account ? `Account ${account}` : "—"}</p>
        <p className="mt-3 flex justify-between border-t border-gray-200 pt-2 font-bold">
          <span>Total net pay:</span><span>{money(netPay)}</span>
        </p>
      </section>

      {invoice.status === "paid" && (
        <div className="pointer-events-none mt-6 text-right">
          <span className="inline-block -rotate-6 border-4 border-gray-700 px-5 py-1 text-3xl font-black tracking-widest text-gray-700">PAID</span>
        </div>
      )}
    </article>
  );
}
