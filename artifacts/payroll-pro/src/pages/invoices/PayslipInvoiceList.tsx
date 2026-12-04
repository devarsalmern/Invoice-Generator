import { useEffect, useRef, useState } from "react";
import { useLocation } from "wouter";
import { customFetch, useListInvoices, getListInvoicesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { format, parseISO } from "date-fns";
import { Eye, FilePlus2, Loader2, Pencil, Receipt, RefreshCw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { isPayslipInvoiceNumber } from "./payslipInvoiceUtils";

const money = (value: number | string) =>
  new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD" }).format(Number(value) || 0);

const dateLabel = (value: string) => {
  try {
    return format(parseISO(value.slice(0, 10)), "d MMM yyyy");
  } catch {
    return value;
  }
};

export default function PayslipInvoiceList() {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const hasAutoSynced = useRef(false);
  const [syncing, setSyncing] = useState(false);
  const { data: invoices, isLoading, isError } = useListInvoices({}, {
    query: { queryKey: getListInvoicesQueryKey({}) },
  });
  const payslipInvoices = (invoices || []).filter((invoice) =>
    isPayslipInvoiceNumber(invoice.invoiceNumber),
  ).sort((a, b) => {
    const numberA = Number(a.invoiceNumber.match(/\d+/)?.[0] || 0);
    const numberB = Number(b.invoiceNumber.match(/\d+/)?.[0] || 0);
    return numberA - numberB;
  });

  const syncFromPayslips = async (automatic = false) => {
    if (syncing) return;
    setSyncing(true);
    try {
      const result = await customFetch<{ createdCount: number }>(
        "/api/invoices/generate-from-payslips",
        { method: "POST" },
      );
      await queryClient.invalidateQueries({ queryKey: getListInvoicesQueryKey({}) });
      if (!automatic || result.createdCount > 0) {
        toast({
          title: result.createdCount
            ? `Generated ${result.createdCount} payslip invoice${result.createdCount === 1 ? "" : "s"}`
            : "Payslip invoices are up to date",
        });
      }
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Could not generate payslip invoices",
        description: error instanceof Error ? error.message : "Please try again.",
      });
    } finally {
      setSyncing(false);
    }
  };

  useEffect(() => {
    if (!isLoading && !isError && !hasAutoSynced.current) {
      hasAutoSynced.current = true;
      void syncFromPayslips(true);
    }
  }, [isLoading, isError]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Payslip Invoices</h1>
          <p className="mt-2 text-muted-foreground">
            Invoice documents created from your payslips using the new template.
          </p>
        </div>
        <Button onClick={() => void syncFromPayslips()} disabled={syncing}>
          {syncing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4" />}
          Generate missing invoices
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Receipt className="h-5 w-5" />
            Generated invoices ({payslipInvoices.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Invoice</TableHead>
                  <TableHead>Employee</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-28 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading || syncing ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                      <Loader2 className="mr-2 inline h-4 w-4 animate-spin" />
                      Loading payslip invoices…
                    </TableCell>
                  </TableRow>
                ) : isError ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-24 text-center text-destructive">
                      Could not load invoices.
                    </TableCell>
                  </TableRow>
                ) : payslipInvoices.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-32 text-center text-muted-foreground">
                      <FilePlus2 className="mx-auto mb-2 h-7 w-7 opacity-40" />
                      No payslip invoices yet. Generate them from your existing payslips.
                    </TableCell>
                  </TableRow>
                ) : (
                  payslipInvoices.map((invoice) => (
                    <TableRow
                      key={invoice.id}
                      className="cursor-pointer"
                      onClick={() => setLocation(`/payslip-invoices/${invoice.id}`)}
                    >
                      <TableCell className="font-mono font-medium">{invoice.invoiceNumber}</TableCell>
                      <TableCell>{invoice.customerName}</TableCell>
                      <TableCell>{dateLabel(invoice.issueDate)}</TableCell>
                      <TableCell className="text-right font-medium">{money(invoice.totalAmount)}</TableCell>
                      <TableCell>
                        <Badge variant={invoice.status === "paid" ? "default" : "secondary"}>
                          {invoice.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex justify-end gap-1" onClick={(event) => event.stopPropagation()}>
                          <Button variant="ghost" size="icon" aria-label="Edit invoice" onClick={() => setLocation(`/payslip-invoices/${invoice.id}/edit`)}>
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" aria-label="View invoice" onClick={() => setLocation(`/payslip-invoices/${invoice.id}`)}>
                            <Eye className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
