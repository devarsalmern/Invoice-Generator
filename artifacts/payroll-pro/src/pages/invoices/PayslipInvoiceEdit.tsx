import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useRoute, useLocation } from "wouter";
import {
  getGetInvoiceQueryKey,
  getListInvoicesQueryKey,
  getListCompaniesQueryKey,
  useListCompanies,
  useGetInvoice,
  useUpdateInvoice,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Loader2, Plus, Save, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { cleanInvoiceServiceDescription, COMPENSATION_ITEM_PREFIX, isPayslipInvoiceNumber } from "./payslipInvoiceUtils";

const valueAsDate = (value?: string | null) => value?.slice(0, 10) || "";
type Expense = { description: string; amount: string };

export default function PayslipInvoiceEdit() {
  const [, params] = useRoute("/payslip-invoices/:id/edit");
  const [, setLocation] = useLocation();
  const id = Number(params?.id);
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { data: invoice, isLoading, isError } = useGetInvoice(id, {
    query: { enabled: Number.isInteger(id) && id > 0, queryKey: getGetInvoiceQueryKey(id) },
  });
  const { data: companies } = useListCompanies({
    query: { queryKey: getListCompaniesQueryKey() },
  });
  const updateInvoice = useUpdateInvoice();
  const [customerName, setCustomerName] = useState("");
  const [companyId, setCompanyId] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerAddress, setCustomerAddress] = useState("");
  const [issueDate, setIssueDate] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [description, setDescription] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [unitPrice, setUnitPrice] = useState("0");
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [status, setStatus] = useState("paid");

  useEffect(() => {
    if (!invoice) return;
    const items = invoice.items || [];
    const item = items.find((line) => !line.description.startsWith(COMPENSATION_ITEM_PREFIX));
    setExpenses(items
      .filter((line) => line.description.startsWith(COMPENSATION_ITEM_PREFIX))
      .map((line) => ({
        description: line.description.slice(COMPENSATION_ITEM_PREFIX.length).trim(),
        amount: String(line.amount ?? line.unitPrice ?? 0),
      })));
    setCustomerName(invoice.customerName || "");
    setCompanyId(String(invoice.companyId));
    setCustomerEmail(invoice.customerEmail || "");
    setCustomerAddress(invoice.customerAddress || "");
    setIssueDate(valueAsDate(invoice.issueDate));
    setDueDate(valueAsDate(invoice.dueDate));
    setDescription(cleanInvoiceServiceDescription(item?.description));
    setQuantity(String(item?.quantity ?? 1));
    setUnitPrice(String(item?.unitPrice ?? 0));
    setStatus(invoice.status || "draft");
  }, [invoice]);

  const earningsTotal = (Number(quantity) || 0) * (Number(unitPrice) || 0);
  const expenseTotal = expenses.reduce((sum, expense) => sum + (Number(expense.amount) || 0), 0);
  const total = earningsTotal + expenseTotal;

  const save = (event: FormEvent) => {
    event.preventDefault();
    if (!invoice || !isPayslipInvoiceNumber(invoice.invoiceNumber)) return;
    updateInvoice.mutate({
      id,
      data: {
        companyId: Number(companyId),
        customerName,
        customerEmail,
        customerAddress,
        issueDate: new Date(`${issueDate}T12:00:00`).toISOString(),
        dueDate: new Date(`${dueDate}T12:00:00`).toISOString(),
        subtotal: total,
        taxAmount: 0,
        totalAmount: total,
        status,
        items: [
          {
            description: cleanInvoiceServiceDescription(description),
            quantity: Number(quantity) || 0,
            unitPrice: Number(unitPrice) || 0,
            taxRate: 0,
            amount: earningsTotal,
          },
          ...expenses
            .filter((expense) => expense.description.trim())
            .map((expense) => {
              const amount = Number(expense.amount) || 0;
              return {
                description: `${COMPENSATION_ITEM_PREFIX} ${expense.description.trim()}`,
                quantity: 1,
                unitPrice: amount,
                taxRate: 0,
                amount,
              };
            }),
        ],
      },
    }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetInvoiceQueryKey(id) });
        queryClient.invalidateQueries({ queryKey: getListInvoicesQueryKey() });
        toast({ title: "Payslip invoice updated" });
        setLocation(`/payslip-invoices/${id}`);
      },
      onError: (error) => toast({
        variant: "destructive",
        title: "Could not update payslip invoice",
        description: error.message,
      }),
    });
  };

  if (isLoading) return <div className="flex h-64 items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  if (isError || !invoice || !isPayslipInvoiceNumber(invoice.invoiceNumber)) {
    return <div className="py-12 text-center"><h2 className="text-2xl font-bold">Payslip invoice not found</h2><Button className="mt-4" onClick={() => setLocation("/payslip-invoices")}>Back to Payslip Invoices</Button></div>;
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="outline" size="icon" onClick={() => setLocation(`/payslip-invoices/${id}`)} aria-label="Back to invoice"><ArrowLeft className="h-4 w-4" /></Button>
        <div>
          <h1 className="text-3xl font-bold">Edit {invoice.invoiceNumber}</h1>
          <p className="mt-1 text-muted-foreground">Choose the company whose business details should appear on this invoice.</p>
        </div>
      </div>

      <form onSubmit={save} className="space-y-6">
        <Card>
          <CardHeader><CardTitle>Employee and invoice details</CardTitle></CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2 sm:col-span-2"><Label>Company</Label><select className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm" value={companyId} onChange={(event) => setCompanyId(event.target.value)} required><option value="" disabled>Select a company</option>{(companies || []).map((company) => <option key={company.id} value={company.id}>{company.name}</option>)}</select></div>
            <div className="space-y-2"><Label>Employee name</Label><Input value={customerName} onChange={(event) => setCustomerName(event.target.value)} required /></div>
            <div className="space-y-2"><Label>Email</Label><Input type="email" value={customerEmail} onChange={(event) => setCustomerEmail(event.target.value)} /></div>
            <div className="space-y-2"><Label>Invoice date</Label><Input type="date" value={issueDate} onChange={(event) => setIssueDate(event.target.value)} required /></div>
            <div className="space-y-2"><Label>Due date</Label><Input type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} required /></div>
            <div className="space-y-2 sm:col-span-2"><Label>Employee address</Label><Textarea value={customerAddress} onChange={(event) => setCustomerAddress(event.target.value)} rows={2} /></div>
            <div className="space-y-2"><Label>Payment status</Label><select className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm" value={status} onChange={(event) => setStatus(event.target.value)}><option value="draft">Draft</option><option value="sent">Sent</option><option value="paid">Paid</option><option value="overdue">Overdue</option></select></div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Service</CardTitle></CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-2 sm:col-span-3"><Label>Description</Label><Textarea value={description} onChange={(event) => setDescription(event.target.value)} rows={3} required /></div>
            <div className="space-y-2"><Label>Hours</Label><Input type="number" min="0" step="0.01" value={quantity} onChange={(event) => setQuantity(event.target.value)} required /></div>
            <div className="space-y-2"><Label>Rate (AUD)</Label><Input type="number" min="0" step="0.01" value={unitPrice} onChange={(event) => setUnitPrice(event.target.value)} required /></div>
            <div className="flex items-end pb-2 font-semibold">Total: {new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD" }).format(total)}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <CardTitle>Compensation / expenses</CardTitle>
            <Button type="button" variant="outline" size="sm" onClick={() => setExpenses((current) => [...current, { description: "", amount: "0" }])}>
              <Plus className="mr-2 h-4 w-4" />Add expense
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {expenses.length === 0 ? (
              <p className="text-sm text-muted-foreground">No expenses added.</p>
            ) : expenses.map((expense, index) => (
              <div key={index} className="grid gap-3 sm:grid-cols-[1fr_180px_auto]">
                <div className="space-y-2"><Label>Description</Label><Input placeholder="Fuel expense" value={expense.description} onChange={(event) => setExpenses((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, description: event.target.value } : item))} /></div>
                <div className="space-y-2"><Label>Amount (AUD)</Label><Input type="number" min="0" step="0.01" value={expense.amount} onChange={(event) => setExpenses((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, amount: event.target.value } : item))} /></div>
                <Button type="button" variant="ghost" size="icon" className="self-end" aria-label="Remove expense" onClick={() => setExpenses((current) => current.filter((_, itemIndex) => itemIndex !== index))}><Trash2 className="h-4 w-4" /></Button>
              </div>
            ))}
            <p className="text-right font-semibold">Total including expenses: {new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD" }).format(total)}</p>
          </CardContent>
        </Card>

        <div className="flex justify-end gap-3">
          <Button type="button" variant="outline" onClick={() => setLocation(`/payslip-invoices/${id}`)}>Cancel</Button>
          <Button type="submit" disabled={updateInvoice.isPending}>
            {updateInvoice.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
            Save invoice
          </Button>
        </div>
      </form>
    </div>
  );
}
