import React, { useState, useEffect, useCallback } from 'react';
import {
  Box, Typography, Paper, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Chip, IconButton, Grid, Tooltip, Button,
  Dialog, DialogTitle, DialogContent, DialogActions, Divider,
  Snackbar, Alert, Skeleton
} from '@mui/material';
import VisibilityIcon from '@mui/icons-material/Visibility';
import DownloadIcon from '@mui/icons-material/Download';
import PrintIcon from '@mui/icons-material/Print';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import useAuth from '../hooks/useAuth';
import invoiceService from '../services/invoiceService';
import { downloadInvoicePDF, printInvoice } from '../utils/pdfUtils';

const statusColors = { Paid: 'success', Unpaid: 'warning', Overdue: 'error', Cancelled: 'default' };
const fmt = (v) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(v);

export default function Invoices() {
  const { user } = useAuth();
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  const [viewInv, setViewInv] = useState(null);
  const [snack, setSnack] = useState({ open: false, message: '', severity: 'success' });

  const showSnack = (message, severity = 'success') => setSnack({ open: true, message, severity });

  const fetchInvoices = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await invoiceService.getAll();
      setInvoices(data.invoices || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load invoices.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchInvoices();
  }, [fetchInvoices]);

  const handleDownload = (inv) => {
    try {
      downloadInvoicePDF(inv);
      showSnack(`Downloading ${inv.invoiceNumber}.pdf…`);
    } catch (e) {
      console.error(e);
      showSnack('PDF generation failed. Please try again.', 'error');
    }
  };

  const handlePrint = (inv) => {
    try {
      printInvoice(inv);
    } catch (e) {
      console.error(e);
      showSnack('Could not open print window. Check your browser popup settings.', 'error');
    }
  };

  const markAsPaid = async (inv) => {
    try {
      await invoiceService.updateStatus(inv._id, 'Paid');
      showSnack('Invoice marked as Paid');
      fetchInvoices();
      if (viewInv && viewInv._id === inv._id) {
        setViewInv({ ...viewInv, status: 'Paid' });
      }
    } catch (err) {
      showSnack(err.response?.data?.message || 'Failed to update status', 'error');
    }
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 4 }}>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 700, color: '#fff', fontFamily: "'Outfit',sans-serif" }}>Invoices</Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>Track payments, view details and manage billing</Typography>
        </Box>
        {user?.role === 'Procurement Officer' && (
          <Button variant="contained"
            onClick={async () => {
              try {
                const poServiceMod = (await import('../services/poService')).default;
                const poRes = await poServiceMod.getAll();
                const allPOs = poRes.pos || poRes.data?.pos || [];
                const completedPOs = allPOs.filter(po => po.status === 'Completed');
                const invoicedPoIds = new Set(invoices.map(inv => inv.purchaseOrderId?._id || inv.purchaseOrderId));
                const availablePOs = completedPOs.filter(po => !invoicedPoIds.has(po._id));
                
                if (availablePOs.length === 0) {
                  showSnack('No pending completed POs available to create invoice from.', 'info');
                  return;
                }
                await invoiceService.create(availablePOs[0]._id);
                showSnack('Invoice created successfully!');
                fetchInvoices();
              } catch (err) {
                showSnack(err.response?.data?.message || 'Failed to create invoice.', 'error');
              }
            }}
            sx={{ borderRadius: '12px', background: 'linear-gradient(135deg,#06b6d4,#0891b2)', boxShadow: '0 4px 14px rgba(6,182,212,0.35)', py: 1.2 }}>
            Create Invoice
          </Button>
        )}
      </Box>

      {/* Stats */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        {[
          { label: 'Total Invoices', value: invoices.length, color: '#6366f1' },
          { label: 'Paid', value: invoices.filter(i => i.status === 'Paid').length, color: '#10b981' },
          { label: 'Unpaid', value: invoices.filter(i => i.status === 'Unpaid').length, color: '#f59e0b' },
          { label: 'Overdue', value: invoices.filter(i => i.status === 'Overdue').length, color: '#f43f5e' },
        ].map((s, i) => (
          <Grid item xs={6} sm={3} key={i}>
            <Paper sx={{ p: 2.5, borderRadius: '16px', background: 'rgba(17,24,39,0.6)', border: '1px solid rgba(255,255,255,0.06)', textAlign: 'center' }}>
              {loading 
                ? <Skeleton variant="text" height={40} sx={{ bgcolor: 'rgba(255,255,255,0.05)', mx: 'auto', width: '50%' }} />
                : <Typography variant="h4" sx={{ fontWeight: 800, color: s.color, fontFamily: "'Outfit',sans-serif" }}>{s.value}</Typography>
              }
              <Typography variant="caption" sx={{ color: 'text.secondary' }}>{s.label}</Typography>
            </Paper>
          </Grid>
        ))}
      </Grid>

      {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}

      {/* Table */}
      <Paper sx={{ borderRadius: '20px', background: 'rgba(17,24,39,0.6)', border: '1px solid rgba(255,255,255,0.06)', overflow: 'hidden' }}>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow sx={{ '& th': { bgcolor: 'rgba(255,255,255,0.02)', color: '#6b7280', fontWeight: 600, fontSize: '0.78rem', borderBottom: '1px solid rgba(255,255,255,0.05)' } }}>
                <TableCell>Invoice #</TableCell>
                <TableCell>PO Reference</TableCell>
                <TableCell>Vendor</TableCell>
                <TableCell>Grand Total</TableCell>
                <TableCell>Date</TableCell>
                <TableCell>Status</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                Array.from({ length: 3 }).map((_, i) => (
                  <TableRow key={i}>
                    {Array.from({ length: 7 }).map((_, j) => (
                      <TableCell key={j}><Skeleton width={80} sx={{ bgcolor: 'rgba(255,255,255,0.05)' }} /></TableCell>
                    ))}
                  </TableRow>
                ))
              ) : invoices.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 6, color: 'text.secondary' }}>
                    No invoices found.
                  </TableCell>
                </TableRow>
              ) : invoices.map(inv => (
                <TableRow key={inv._id} sx={{ '&:hover': { bgcolor: 'rgba(255,255,255,0.01)' }, '& td': { borderBottom: '1px solid rgba(255,255,255,0.04)', py: 2 } }}>
                  <TableCell>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <ReceiptLongIcon sx={{ fontSize: 16, color: '#06b6d4' }} />
                      <Typography sx={{ color: '#67e8f9', fontWeight: 700, fontFamily: 'monospace', fontSize: '0.88rem' }}>{inv.invoiceNumber}</Typography>
                    </Box>
                  </TableCell>
                  <TableCell sx={{ color: '#d1d5db', fontFamily: 'monospace', fontSize: '0.85rem' }}>{inv.purchaseOrderId?.poNumber}</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 500 }}>{inv.vendorId?.name}</TableCell>
                  <TableCell sx={{ color: '#10b981', fontWeight: 700 }}>{fmt(inv.totalAmount)}</TableCell>
                  <TableCell sx={{ color: '#6b7280', fontSize: '0.83rem' }}>{new Date(inv.createdAt).toLocaleDateString()}</TableCell>
                  <TableCell><Chip label={inv.status} size="small" color={statusColors[inv.status]} sx={{ fontWeight: 600 }} /></TableCell>
                  <TableCell align="right">
                    <Tooltip title="View Invoice">
                      <IconButton size="small" onClick={() => setViewInv(inv)} sx={{ color: '#6b7280', '&:hover': { color: '#6366f1', bgcolor: 'rgba(99,102,241,0.1)' } }}>
                        <VisibilityIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Download PDF">
                      <IconButton size="small" onClick={() => handleDownload(inv)} sx={{ color: '#6b7280', '&:hover': { color: '#10b981', bgcolor: 'rgba(16,185,129,0.1)' } }}>
                        <DownloadIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Print Invoice">
                      <IconButton size="small" onClick={() => handlePrint(inv)} sx={{ color: '#6b7280', '&:hover': { color: '#f59e0b', bgcolor: 'rgba(245,158,11,0.1)' } }}>
                        <PrintIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    {user?.role === 'Procurement Officer' && inv.status === 'Unpaid' && (
                      <Tooltip title="Mark as Paid">
                        <IconButton size="small" onClick={() => markAsPaid(inv)} sx={{ color: '#6b7280', '&:hover': { color: '#10b981', bgcolor: 'rgba(16,185,129,0.1)' } }}>
                          <CheckCircleIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      {/* View & Download Dialog */}
      <Dialog open={!!viewInv} onClose={() => setViewInv(null)} maxWidth="sm" fullWidth
        PaperProps={{ sx: { bgcolor: '#111827', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '20px' } }}>
        {viewInv && (<>
          <DialogTitle>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <Box>
                <Typography sx={{ color: '#fff', fontWeight: 700, fontFamily: "'Outfit',sans-serif", fontSize: '1.1rem' }}>Tax Invoice</Typography>
                <Typography variant="caption" sx={{ color: '#818cf8', fontFamily: 'monospace' }}>{viewInv.invoiceNumber}</Typography>
              </Box>
              <Chip label={viewInv.status} size="small" color={statusColors[viewInv.status]} sx={{ fontWeight: 600 }} />
            </Box>
          </DialogTitle>
          <DialogContent>
            <Grid container spacing={2} sx={{ mb: 2 }}>
              <Grid item xs={6}><Typography variant="caption" sx={{ color: '#6b7280' }}>Vendor</Typography><Typography sx={{ color: '#fff', fontWeight: 600 }}>{viewInv.vendorId?.name}</Typography></Grid>
              <Grid item xs={6}><Typography variant="caption" sx={{ color: '#6b7280' }}>Date</Typography><Typography sx={{ color: '#fff', fontWeight: 600 }}>{new Date(viewInv.createdAt).toLocaleDateString()}</Typography></Grid>
              <Grid item xs={6}><Typography variant="caption" sx={{ color: '#6b7280' }}>PO Reference</Typography><Typography sx={{ color: '#818cf8', fontFamily: 'monospace', fontWeight: 600 }}>{viewInv.purchaseOrderId?.poNumber}</Typography></Grid>
            </Grid>
            <Divider sx={{ borderColor: 'rgba(255,255,255,0.06)', mb: 2 }} />
            <Typography variant="caption" sx={{ color: '#6b7280', mb: 1.5, display: 'block', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Products / Services</Typography>
            {viewInv.products.map((p, i) => (
              <Box key={i} sx={{ display: 'flex', justifyContent: 'space-between', py: 1.2, borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                <Box>
                  <Typography variant="body2" sx={{ color: '#d1d5db' }}>{p.name}</Typography>
                  <Typography variant="caption" sx={{ color: '#6b7280' }}>Qty: {p.quantity || p.qty} × {fmt(p.price)}</Typography>
                </Box>
                <Typography variant="body2" sx={{ color: '#fff', fontWeight: 600 }}>{fmt((p.quantity || p.qty) * p.price)}</Typography>
              </Box>
            ))}
            <Box sx={{ mt: 2 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', py: 0.8 }}>
                <Typography variant="body2" sx={{ color: 'text.secondary' }}>Subtotal</Typography>
                <Typography variant="body2" sx={{ color: '#d1d5db' }}>{fmt(viewInv.totalAmount - (viewInv.taxAmount || 0))}</Typography>
              </Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', py: 0.8 }}>
                <Typography variant="body2" sx={{ color: 'text.secondary' }}>GST (18%)</Typography>
                <Typography variant="body2" sx={{ color: '#f59e0b' }}>{fmt(viewInv.taxAmount || 0)}</Typography>
              </Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', pt: 1.5, mt: 0.5, borderTop: '2px solid rgba(99,102,241,0.3)' }}>
                <Typography sx={{ color: '#fff', fontWeight: 700 }}>Grand Total</Typography>
                <Typography sx={{ color: '#10b981', fontWeight: 800, fontSize: '1.1rem', fontFamily: "'Outfit',sans-serif" }}>{fmt(viewInv.totalAmount)}</Typography>
              </Box>
            </Box>
          </DialogContent>
          <DialogActions sx={{ p: 2.5, pt: 1, gap: 1 }}>
            <Button onClick={() => setViewInv(null)} sx={{ color: 'text.secondary', borderRadius: '10px' }}>Close</Button>
            <Button startIcon={<PrintIcon />} variant="outlined"
              onClick={() => handlePrint(viewInv)}
              sx={{ borderRadius: '10px', borderColor: 'rgba(255,255,255,0.18)', color: '#f59e0b', '&:hover': { bgcolor: 'rgba(245,158,11,0.08)', borderColor: '#f59e0b' } }}>
              Print
            </Button>
            <Button startIcon={<DownloadIcon />} variant="contained"
              onClick={() => handleDownload(viewInv)}
              sx={{ borderRadius: '10px', background: 'linear-gradient(135deg,#6366f1,#4f46e5)' }}>
              Download PDF
            </Button>
          </DialogActions>
        </>)}
      </Dialog>

      {/* Toast */}
      <Snackbar open={snack.open} autoHideDuration={3500} onClose={() => setSnack(s => ({ ...s, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}>
        <Alert severity={snack.severity} onClose={() => setSnack(s => ({ ...s, open: false }))} sx={{ borderRadius: '12px' }}>
          {snack.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}
