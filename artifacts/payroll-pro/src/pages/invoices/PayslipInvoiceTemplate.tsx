import { format, parseISO } from "date-fns";
import { COMPENSATION_ITEM_PREFIX } from "./payslipInvoiceUtils";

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
  const allItems = invoice.items || [];
  const invoiceItems = allItems.filter((item: any) =>
    !String(item.description || "").startsWith(COMPENSATION_ITEM_PREFIX),
  );
  const compensationItems = allItems.filter((item: any) =>
    String(item.description || "").startsWith(COMPENSATION_ITEM_PREFIX),
  );
  const displayItems = invoiceItems.length ? invoiceItems : [{
    description: payslip?.earningsName || "Ordinary hours",
    quantity: payslip?.hours,
    unitPrice: payslip?.payRate,
    amount: Number(payslip?.payRate || 0) * Number(payslip?.hours || 0),
  }];
  const earningTotal = displayItems.reduce(
    (sum: number, item: any) => sum + (Number(item.amount) || 0),
    0,
  );
  const expenseTotal = compensationItems.reduce(
    (sum: number, item: any) => sum + (Number(item.amount) || 0),
    0,
  );
  const abn = String(company?.registrationNumber || "")
    .replace(/^ABN\s*[:#-]?\s*/i, "") || "—";
  const netPay = Number(invoice.totalAmount) || Number(payslip?.netSalary) || 0;
  const jobTitles = ["Exterior painting", "Interior painting", "Painting"];
  const seedText = String(payslip?.id || invoice.id || invoice.invoiceNumber);
  let seed = 2166136261;
  for (let index = 0; index < seedText.length; index += 1) {
    seed = Math.imul(seed ^ seedText.charCodeAt(index), 16777619) >>> 0;
  }
  const jobTitle = jobTitles[seed % jobTitles.length];
  const location = String(payslip?.referenceNumber || "")
    .replace(/^Reference\s*:\s*/i, "")
    .replace(/^Location\s*:\s*/i, "")
    .trim();
  const invoiceDescription = [
    jobTitle,
    location ? `Location: ${location}` : "",
    displayItems[0]?.description,
  ].filter(Boolean).join("\n");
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
        <p className="text-gray-600">ABN: {abn}</p>
        <p className="whitespace-pre-line text-gray-600">Address: {company?.address || "—"}</p>
        <p className="text-gray-600">Email: {company?.email || "—"}</p>
        <p className="text-gray-600">Phone: {company?.phone || "—"}</p>
      </header>

      <section className="grid grid-cols-2 gap-6 border-b border-gray-300 py-6">
        <div className="space-y-2">
          <p><b>Employee name:</b> {employeeName}</p>
          <p><b>Employee email:</b> {invoice.customerEmail || employee?.email || "—"}</p>
          {(invoice.customerAddress || payslip?.employeeAddress || employee?.address) && (
            <p className="whitespace-pre-line"><b>Employee address:</b> {invoice.customerAddress || payslip?.employeeAddress || employee?.address}</p>
          )}
          <p><b>Employee contact number:</b> {employee?.phone || "—"}</p>
          {employee?.abn && <p><b>Employee ABN:</b> {employee.abn}</p>}
          <p><b>Hourly rate:</b> {money(displayItems[0]?.unitPrice || payslip?.payRate)}</p>
        </div>
        <div className="space-y-2 text-right">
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
            {displayItems.map((item: any, index: number) => (
              <tr key={item.id || index} className="border-b border-gray-200">
                <td className="whitespace-pre-line p-2">{index === 0 ? invoiceDescription : item.description || "Ordinary hours"}</td>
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
            <tr><th className="p-2">Description</th><th className="p-2 text-right">Total</th></tr>
          </thead>
          <tbody>
            {compensationItems.map((item: any) => (
              <tr key={item.id || item.description} className="border-b border-gray-200">
                <td className="p-2">{String(item.description).slice(COMPENSATION_ITEM_PREFIX.length).trim()}</td>
                <td className="p-2 text-right">{money(item.amount)}</td>
              </tr>
            ))}
            {compensationItems.length > 0 && (
              <tr className="bg-gray-100 font-bold">
                <td className="p-2">Total compensation</td>
                <td className="p-2 text-right">{money(expenseTotal)}</td>
              </tr>
            )}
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
    </article>
  );
}
