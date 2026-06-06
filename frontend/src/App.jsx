import React, { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider, CssBaseline, Box, CircularProgress } from '@mui/material';
import theme from './theme';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './routes/ProtectedRoute';
import MainLayout from './layouts/MainLayout';
import AuthLayout from './layouts/AuthLayout';
import useAuth from './hooks/useAuth';

// Auth Pages (eager-loaded for instant access)
const Login = lazy(() => import('./pages/Login'));
const Register = lazy(() => import('./pages/Register'));
const Unauthorized = lazy(() => import('./pages/Unauthorized'));

// Admin Pages
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const UserManagement = lazy(() => import('./pages/admin/UserManagement'));
const Reports = lazy(() => import('./pages/admin/Reports'));
const Settings = lazy(() => import('./pages/admin/Settings'));

// Procurement Pages
const ProcurementDashboard = lazy(() => import('./pages/procurement/ProcurementDashboard'));
const VendorAssignment = lazy(() => import('./pages/procurement/VendorAssignment'));
const QuotationComparison = lazy(() => import('./pages/procurement/QuotationComparison'));

// Shared Pages
const Vendors = lazy(() => import('./pages/Vendors'));
const RFQs = lazy(() => import('./pages/RFQs'));
const Approvals = lazy(() => import('./pages/Approvals'));
const PurchaseOrders = lazy(() => import('./pages/PurchaseOrders'));
const Invoices = lazy(() => import('./pages/Invoices'));

// Manager Pages
const ManagerDashboard = lazy(() => import('./pages/manager/ManagerDashboard'));
const WorkflowMonitoring = lazy(() => import('./pages/manager/WorkflowMonitoring'));

// Vendor Pages
const VendorDashboard = lazy(() => import('./pages/vendor/VendorDashboard'));
const MyRFQs = lazy(() => import('./pages/vendor/MyRFQs'));
const SubmitQuotation = lazy(() => import('./pages/vendor/SubmitQuotation'));
const MyQuotations = lazy(() => import('./pages/vendor/MyQuotations'));
const MyPurchaseOrders = lazy(() => import('./pages/vendor/MyPurchaseOrders'));
const MyInvoices = lazy(() => import('./pages/vendor/MyInvoices'));

// Activity Logs (shared across Admin, PO, Manager)
const ActivityLogs = lazy(() => import('./pages/ActivityLogs'));

// Suspense loading fallback
const PageLoader = () => (
  <Box sx={{
    display: 'flex', justifyContent: 'center', alignItems: 'center',
    minHeight: '60vh',
  }}>
    <CircularProgress
      size={44}
      thickness={4}
      sx={{
        color: '#6366f1',
        '& .MuiCircularProgress-circle': {
          strokeLinecap: 'round',
        },
      }}
    />
  </Box>
);

// Role-based dashboard router
function RoleBasedDashboard() {
  const { user } = useAuth();
  switch (user?.role) {
    case 'Admin':
      return <AdminDashboard />;
    case 'Procurement Officer':
      return <ProcurementDashboard />;
    case 'Manager':
      return <ManagerDashboard />;
    case 'Vendor':
      return <VendorDashboard />;
    default:
      return <Navigate to="/login" />;
  }
}

function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <AuthProvider>
        <Router>
          <Suspense fallback={<PageLoader />}>
            <Routes>
              {/* Public Auth Routes */}
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/unauthorized" element={<Unauthorized />} />

              {/* Protected ERP Routes — wrapped in MainLayout sidebar shell */}
              <Route element={<ProtectedRoute />}>
                <Route element={<MainLayout />}>
                  {/* Dashboard — role-aware */}
                  <Route path="/" element={<RoleBasedDashboard />} />

                  {/* ─── Admin Only ─── */}
                  <Route element={<ProtectedRoute allowedRoles={['Admin']} />}>
                    <Route path="/users" element={<UserManagement />} />
                    <Route path="/settings" element={<Settings />} />
                  </Route>

                  {/* ─── Admin + Procurement Officer ─── */}
                  <Route element={<ProtectedRoute allowedRoles={['Admin', 'Procurement Officer']} />}>
                    <Route path="/vendors" element={<Vendors />} />
                  </Route>

                  {/* ─── Procurement Officer Only ─── */}
                  <Route element={<ProtectedRoute allowedRoles={['Procurement Officer']} />}>
                    <Route path="/rfqs" element={<RFQs />} />
                    <Route path="/vendor-assignment" element={<VendorAssignment />} />
                    <Route path="/quotation-comparison" element={<QuotationComparison />} />
                  </Route>

                  {/* ─── PO + Admin (PO/Invoice Management) ─── */}
                  <Route element={<ProtectedRoute allowedRoles={['Admin', 'Procurement Officer']} />}>
                    <Route path="/purchase-orders" element={<PurchaseOrders />} />
                    <Route path="/invoices" element={<Invoices />} />
                  </Route>

                  {/* ─── Admin + Manager (Approvals) ─── */}
                  <Route element={<ProtectedRoute allowedRoles={['Admin', 'Manager']} />}>
                    <Route path="/approvals" element={<Approvals />} />
                  </Route>

                  {/* ─── Admin + Manager (Reports) ─── */}
                  <Route element={<ProtectedRoute allowedRoles={['Admin', 'Manager']} />}>
                    <Route path="/reports" element={<Reports />} />
                  </Route>

                  {/* ─── Admin + PO + Manager (Activity Logs) ─── */}
                  <Route element={<ProtectedRoute allowedRoles={['Admin', 'Procurement Officer', 'Manager']} />}>
                    <Route path="/activity-logs" element={<ActivityLogs />} />
                  </Route>

                  {/* ─── Manager Only ─── */}
                  <Route element={<ProtectedRoute allowedRoles={['Manager']} />}>
                    <Route path="/workflow" element={<WorkflowMonitoring />} />
                  </Route>

                  {/* ─── Vendor Only ─── */}
                  <Route element={<ProtectedRoute allowedRoles={['Vendor']} />}>
                    <Route path="/my-rfqs" element={<MyRFQs />} />
                    <Route path="/submit-quotation" element={<SubmitQuotation />} />
                    <Route path="/submit-quotation/:rfqId" element={<SubmitQuotation />} />
                    <Route path="/my-quotations" element={<MyQuotations />} />
                    <Route path="/my-purchase-orders" element={<MyPurchaseOrders />} />
                    <Route path="/my-invoices" element={<MyInvoices />} />
                  </Route>
                </Route>
              </Route>

              {/* Catch-all */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </Router>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
