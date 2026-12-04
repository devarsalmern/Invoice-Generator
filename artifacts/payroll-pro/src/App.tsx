import { AppLayout } from "./components/layout/AppLayout";
import { Switch, Route, Router as WouterRouter, Redirect } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/hooks/use-auth";
import NotFound from "@/pages/not-found";

import Login from "@/pages/auth/Login";
import Register from "@/pages/auth/Register";
import Dashboard from "@/pages/dashboard/Dashboard";
import VerifyDocument from "@/pages/verify/VerifyDocument";

import CompanyList from "@/pages/companies/CompanyList";
import CompanyForm from "@/pages/companies/CompanyForm";
import CompanyDetail from "@/pages/companies/CompanyDetail";

import EmployeeList from "@/pages/employees/EmployeeList";
import EmployeeForm from "@/pages/employees/EmployeeForm";
import EmployeeDetail from "@/pages/employees/EmployeeDetail";

import PayslipList from "@/pages/payslips/PayslipList";
import PayslipForm from "@/pages/payslips/PayslipForm";
import PayslipDetail from "@/pages/payslips/PayslipDetail";
import PayslipPrint from "@/pages/payslips/PayslipPrint";
import PayslipEditForm from "@/pages/payslips/PayslipEditForm";
import PayrollSlipManager from "@/pages/payroll-slips/PayrollSlipManager";
import VerifyEmployeePaySlip from "@/pages/payroll-slips/VerifyEmployeePaySlip";

import InvoiceList from "@/pages/invoices/InvoiceList";
import InvoiceForm from "@/pages/invoices/InvoiceForm";
import InvoiceDetail from "@/pages/invoices/InvoiceDetail";
import PayslipInvoiceList from "@/pages/invoices/PayslipInvoiceList";
import PayslipInvoiceDetail from "@/pages/invoices/PayslipInvoiceDetail";
import PayslipInvoiceEdit from "@/pages/invoices/PayslipInvoiceEdit";

import AuditLogsList from "@/pages/audit-logs/AuditLogsList";
import Settings from "@/pages/settings/Settings";

const queryClient = new QueryClient();

function ProtectedRoute({ component: Component, ...rest }: any) {
  const { user, isLoading } = useAuth();
  if (isLoading) return null;
  if (!user) return <Redirect to="/login" />;
  return <Component {...rest} />;
}

function Router() {
  return (
    <Switch>
      <Route path="/login" component={Login} />
      <Route path="/register" component={Register} />
      <Route path="/verify/:token" component={VerifyDocument} />
      <Route path="/employee-pay-slips/verify/:token" component={VerifyEmployeePaySlip} />

      {/* Print route — no AppLayout, must be before /payslips/:id */}
      <Route path="/payslips/:id/print">
        {() => <ProtectedRoute component={PayslipPrint} />}
      </Route>

      <Route path="/">
        <Redirect to="/dashboard" />
      </Route>

      <Route path="/dashboard">
        {() => <AppLayout><ProtectedRoute component={Dashboard} /></AppLayout>}
      </Route>

      <Route path="/companies">
        {() => <AppLayout><ProtectedRoute component={CompanyList} /></AppLayout>}
      </Route>
      <Route path="/companies/new">
        {() => <AppLayout><ProtectedRoute component={CompanyForm} /></AppLayout>}
      </Route>
      <Route path="/companies/:id/edit">
        {() => <AppLayout><ProtectedRoute component={CompanyForm} /></AppLayout>}
      </Route>
      <Route path="/companies/:id">
        {() => <AppLayout><ProtectedRoute component={CompanyDetail} /></AppLayout>}
      </Route>

      <Route path="/employees">
        {() => <AppLayout><ProtectedRoute component={EmployeeList} /></AppLayout>}
      </Route>
      <Route path="/employees/new">
        {() => <AppLayout><ProtectedRoute component={EmployeeForm} /></AppLayout>}
      </Route>
      <Route path="/employees/:id/edit">
        {() => <AppLayout><ProtectedRoute component={EmployeeForm} /></AppLayout>}
      </Route>
      <Route path="/employees/:id">
        {() => <AppLayout><ProtectedRoute component={EmployeeDetail} /></AppLayout>}
      </Route>

      <Route path="/payslips">
        {() => <AppLayout><ProtectedRoute component={PayslipList} /></AppLayout>}
      </Route>
      <Route path="/payslips/new">
        {() => <AppLayout><ProtectedRoute component={PayslipForm} /></AppLayout>}
      </Route>
      <Route path="/payslips/:id/edit">
        {() => <AppLayout><ProtectedRoute component={PayslipEditForm} /></AppLayout>}
      </Route>
      <Route path="/payslips/:id">
        {() => <AppLayout><ProtectedRoute component={PayslipDetail} /></AppLayout>}
      </Route>

      <Route path="/employee-pay-slips">
        {() => <AppLayout><ProtectedRoute component={PayrollSlipManager} /></AppLayout>}
      </Route>

      <Route path="/invoices">
        {() => <AppLayout><ProtectedRoute component={InvoiceList} /></AppLayout>}
      </Route>
      <Route path="/invoices/new">
        {() => <AppLayout><ProtectedRoute component={InvoiceForm} /></AppLayout>}
      </Route>
      <Route path="/invoices/:id">
        {() => <AppLayout><ProtectedRoute component={InvoiceDetail} /></AppLayout>}
      </Route>

      <Route path="/payslip-invoices">
        {() => <AppLayout><ProtectedRoute component={PayslipInvoiceList} /></AppLayout>}
      </Route>
      <Route path="/payslip-invoices/:id/edit">
        {() => <AppLayout><ProtectedRoute component={PayslipInvoiceEdit} /></AppLayout>}
      </Route>
      <Route path="/payslip-invoices/:id">
        {() => <AppLayout><ProtectedRoute component={PayslipInvoiceDetail} /></AppLayout>}
      </Route>

      <Route path="/audit-logs">
        {() => <AppLayout><ProtectedRoute component={AuditLogsList} /></AppLayout>}
      </Route>
      <Route path="/settings">
        {() => <AppLayout><ProtectedRoute component={Settings} /></AppLayout>}
      </Route>

      <Route>
        <NotFound />
      </Route>
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Router />
          </WouterRouter>
          <Toaster />
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
