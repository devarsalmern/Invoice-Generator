import { useRoute, useLocation, Link } from "wouter";
import {
  getGetCompanyQueryKey,
  getGetInvoiceQueryKey,
  getGetPayslipQueryKey,
  getListInvoicesQueryKey,
  useDeleteInvoice,
  useGetCompany,
  useGetInvoice,
  useGetPayslip,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Loader2, Pencil, Printer, Trash2 } from "lucide-react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import PayslipInvoiceTemplate from "./PayslipInvoiceTemplate";
import { getSourcePayslipId, isPayslipInvoiceNumber } from "./payslipInvoiceUtils";

export default function PayslipInvoiceDetail() {
  const [, params] = useRoute("/payslip-invoices/:id");
  const [, setLocation] = useLocation();
  const id = Number(params?.id);
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user } = useAuth();
  const { data: invoice, isLoading, isError } = useGetInvoice(id, {
    query: { enabled: Number.isInteger(id) && id > 0, queryKey: getGetInvoiceQueryKey(id) },
  });
  const sourcePayslipId = invoice ? getSourcePayslipId(invoice.invoiceNumber) : null;
  const { data: payslip } = useGetPayslip(sourcePayslipId || 0, {
    query: { enabled: sourcePayslipId !== null, queryKey: getGetPayslipQueryKey(sourcePayslipId || 0) },
  });
  const { data: company } = useGetCompany(invoice?.companyId || 0, {
    query: { enabled: !!invoice?.companyId, queryKey: getGetCompanyQueryKey(invoice?.companyId || 0) },
  });
  const deleteInvoice = useDeleteInvoice();

  const printInvoice = () => {
    const previousTitle = document.title;
    const username = user?.name || user?.email?.split("@")[0] || "user";
    const safeUsername = username.trim().replace(/[^a-zA-Z0-9_-]+/g, "-").replace(/^-|-$/g, "");
    document.title = `${safeUsername || "user"}-${invoice?.invoiceNumber || "invoice"}`;

    const restoreTitle = () => {
      document.title = previousTitle;
      window.removeEventListener("afterprint", restoreTitle);
    };
    window.addEventListener("afterprint", restoreTitle, { once: true });
    window.print();
  };

  const handleDelete = () => {
    deleteInvoice.mutate({ id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListInvoicesQueryKey() });
        toast({ title: "Payslip invoice deleted" });
        setLocation("/payslip-invoices");
      },
      onError: (error) => toast({
        variant: "destructive",
        title: "Could not delete payslip invoice",
        description: error.message,
      }),
    });
  };

  if (isLoading) {
    return <div className="flex h-64 items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  }
  if (isError || !invoice || !isPayslipInvoiceNumber(invoice.invoiceNumber)) {
    return (
      <div className="py-12 text-center">
        <h2 className="text-2xl font-bold">Payslip invoice not found</h2>
        <Button className="mt-4" onClick={() => setLocation("/payslip-invoices")}>Back to Payslip Invoices</Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <style>{`@media print {
        @page { size: A4; margin: 8mm; }
        body { background: white !important; }
        .no-print { display: none !important; }
        .payslip-invoice-template,
        .payslip-invoice-template * { visibility: visible !important; }
        .payslip-invoice-template {
          position: absolute !important;
          left: 0 !important;
          top: 0 !important;
          width: 100% !important;
          max-width: none !important;
          min-height: 270mm !important;
          margin: 0 !important;
          box-shadow: none !important;
        }
      }`}</style>
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button variant="outline" size="icon" onClick={() => setLocation("/payslip-invoices")} aria-label="Back to payslip invoices">
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold">{invoice.invoiceNumber}</h1>
            <p className="text-sm text-muted-foreground">Invoice created from payslip</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={printInvoice}><Printer className="mr-2 h-4 w-4" />Print / Save PDF</Button>
          <Button variant="outline" asChild><Link href={`/payslip-invoices/${id}/edit`}><Pencil className="mr-2 h-4 w-4" />Edit</Link></Button>
          <AlertDialog>
            <AlertDialogTrigger asChild><Button variant="destructive" size="icon" aria-label="Delete invoice"><Trash2 className="h-4 w-4" /></Button></AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete payslip invoice?</AlertDialogTitle>
                <AlertDialogDescription>This removes this invoice document. The original payslip stays unchanged.</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                  {deleteInvoice.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Delete
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>
      <PayslipInvoiceTemplate invoice={invoice} company={company} payslip={payslip} />
    </div>
  );
}
