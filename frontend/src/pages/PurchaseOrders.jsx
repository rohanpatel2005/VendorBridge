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
import AssignmentIcon from '@mui/icons-material/Assignment';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import AddIcon from '@mui/icons-material/Add';
import useAuth from '../hooks/useAuth';
import poService from '../services/poService';
import { downloadPOPDF, printPO } from '../utils/pdfUtils';

const statusColors = { Draft: 'default', Sent: 'info', Acknowledged: 'warning', Completed: 'success', Cancelled: 'error' };
const fmt = (v) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(v);

export default function PurchaseOrders() {
  const { user } = useAuth();
  const [pos, setPos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  const [viewPO, setViewPO] = useState(null);
  const [snack, setSnack] = useState({ open: false, message: '', severity: 'success' });

  const showSnack = (message, severity = 'success') => setSnack({ open: true, message, severity });

  const fetchPOs = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await poService.getAll();
      setPos(data.pos || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load purchase orders.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPOs();
  }, [fetchPOs]);

  const handleDownload = (po) => {
    try {
      downloadPOPDF(po);
      showSnack(`Downloading ${po.poNumber}.pdf…`);
    } catch (e) {
      console.error(e);
      showSnack('PDF generation failed. Please try again.', 'error');
    }
  };

  const handlePrint = (po) => {
    try {
      printPO(po);
    } catch (e) {
      console.error(e);
      showSnack('Could not open print window. Check your browser popup settings.', 'error');
    }
  };

  const updateStatus = async (po, newStatus) => {
    try {
      await poService.updateStatus(po._id, newStatus);
      showSnack(`PO marked as ${newStatus}`);
      fetchPOs();
      if (viewPO && viewPO._id === po._id) {
        setViewPO({ ...viewPO, status: newStatus });
      }
    } catch (err) {
      showSnack(err.response?.data?.message || 'Failed to update status', 'error');
    }
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 4 }}>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 700, color: '#fff', fontFamily: "'Outfit',sans-serif" }}>Purchase Orders</Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>View, download and print all generated purchase orders</Typography>
        </Box>
        {user?.role === 'Procurement Officer' && (
          <Button variant="contained" startIcon={<AddIcon />}
            onClick={async () => {
              try {
                const quotationService = (await import('../services/quotationService')).default;
                const res = await quotationService.getQuotations({ status: 'Approved', limit: 50 });
                const approved = res.data?.quotations || res.data || [];
                if (approved.length === 0) {
                  showSnack('No approved quotations available to generate PO from.', 'info');
                  return;
                }
                // For now, generate PO from the first approved quotation
                const q = approved[0];
                await poService.create({ quotationId: q._id });
                showSnack('Purchase Order generated successfully!');
                fetchPOs();
              } catch (err) {
                showSnack(err.response?.data?.message || 'Failed to generate PO.', 'error');
              }
            }}
            sx={{ borderRadius: '12px', background: 'linear-gradient(135deg,#10b981,#059669)', boxShadow: '0 4px 14px rgba(16,185,129,0.35)', py: 1.2 }}>
            Generate PO
          </Button>
        )}
      </Box>

      {/* Stats */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        {[
          { label: 'Total POs', value: pos.length, color: '#6366f1' },
          { label: 'Sent', value: pos.filter(p => p.status === 'Sent').length, color: '#06b6d4' },
          { label: 'Acknowledged', value: pos.filter(p => p.status === 'Acknowledged').length, color: '#f59e0b' },
          { label: 'Completed', value: pos.filter(p => p.status === 'Completed').length, color: '#10b981' },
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
                <TableCell>PO Number</TableCell>
                <TableCell>RFQ Title</TableCell>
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
              ) : pos.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 6, color: 'text.secondary' }}>
                    No purchase orders found.
                  </TableCell>
                </TableRow>
              ) : pos.map(p => (
                <TableRow key={p._id} sx={{ '&:hover': { bgcolor: 'rgba(255,255,255,0.01)' }, '& td': { borderBottom: '1px solid rgba(255,255,255,0.04)', py: 2 } }}>
                  <TableCell>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <AssignmentIcon sx={{ fontSize: 16, color: '#6366f1' }} />
                      <Typography sx={{ color: '#818cf8', fontWeight: 700, fontFamily: 'monospace', fontSize: '0.88rem' }}>{p.poNumber}</Typography>
                    </Box>
                  </TableCell>
                  <TableCell sx={{ color: '#d1d5db' }}>{p.rfqId?.title}</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 500 }}>{p.vendorId?.name}</TableCell>
                  <TableCell sx={{ color: '#10b981', fontWeight: 700 }}>{fmt(p.totalAmount)}</TableCell>
                  <TableCell sx={{ color: '#6b7280', fontSize: '0.83rem' }}>{new Date(p.createdAt).toLocaleDateString()}</TableCell>
                  <TableCell><Chip label={p.status} size="small" color={statusColors[p.status]} sx={{ fontWeight: 600 }} /></TableCell>
                  <TableCell align="right">
                    <Tooltip title="View PO">
                      <IconButton size="small" onClick={() => setViewPO(p)} sx={{ color: '#6b7280', '&:hover': { color: '#06b6d4', bgcolor: 'rgba(6,182,212,0.1)' } }}>
                        <VisibilityIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Download PDF">
                      <IconButton size="small" onClick={() => handleDownload(p)} sx={{ color: '#6b7280', '&:hover': { color: '#10b981', bgcolor: 'rgba(16,185,129,0.1)' } }}>
                        <DownloadIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Print PO">
                      <IconButton size="small" onClick={() => handlePrint(p)} sx={{ color: '#6b7280', '&:hover': { color: '#f59e0b', bgcolor: 'rgba(245,158,11,0.1)' } }}>
                        <PrintIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      {/* PO View Dialog */}
      <Dialog open={!!viewPO} onClose={() => setViewPO(null)} maxWidth="sm" fullWidth
        PaperProps={{ sx: { bgcolor: '#111827', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '20px' } }}>
        {viewPO && (<>
          <DialogTitle sx={{ fontFamily: "'Outfit',sans-serif", fontWeight: 700 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Box>
                <Typography sx={{ color: '#fff', fontWeight: 700, fontFamily: "'Outfit',sans-serif" }}>Purchase Order</Typography>
                <Typography variant="caption" sx={{ color: '#818cf8', fontFamily: 'monospace' }}>{viewPO.poNumber}</Typography>
              </Box>
              <Chip label={viewPO.status} size="small" color={statusColors[viewPO.status]} sx={{ fontWeight: 600 }} />
            </Box>
          </DialogTitle>
          <DialogContent>
            <Grid container spacing={2} sx={{ mb: 2 }}>
              <Grid item xs={6}>
                <Typography variant="caption" sx={{ color: '#6b7280' }}>Vendor</Typography>
                <Typography sx={{ color: '#fff', fontWeight: 600 }}>{viewPO.vendorId?.name}</Typography>
              </Grid>
              <Grid item xs={6}>
                <Typography variant="caption" sx={{ color: '#6b7280' }}>Issue Date</Typography>
                <Typography sx={{ color: '#fff', fontWeight: 600 }}>{new Date(viewPO.createdAt).toLocaleDateString()}</Typography>
              </Grid>
              <Grid item xs={12}>
                <Typography variant="caption" sx={{ color: '#6b7280' }}>RFQ Reference</Typography>
                <Typography sx={{ color: '#d1d5db' }}>{viewPO.rfqId?.title}</Typography>
              </Grid>
            </Grid>
            <Divider sx={{ borderColor: 'rgba(255,255,255,0.06)', mb: 2 }} />
            <Typography variant="caption" sx={{ color: '#6b7280', mb: 1.5, display: 'block', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Line Items
            </Typography>
            {viewPO.items.map((item, i) => (
              <Box key={i} sx={{ display: 'flex', justifyContent: 'space-between', py: 1.2, borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                <Typography variant="body2" sx={{ color: '#d1d5db' }}>{item.name}</Typography>
                <Box sx={{ textAlign: 'right' }}>
                  <Typography variant="caption" sx={{ color: '#6b7280', display: 'block' }}>Qty: {item.quantity} × {fmt(item.price)}</Typography>
                  <Typography variant="body2" sx={{ color: '#fff', fontWeight: 600 }}>{fmt(item.quantity * item.price)}</Typography>
                </Box>
              </Box>
            ))}
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 2, pt: 2, borderTop: '2px solid rgba(99,102,241,0.3)' }}>
              <Typography sx={{ color: '#fff', fontWeight: 700 }}>Grand Total</Typography>
              <Typography sx={{ color: '#10b981', fontWeight: 800, fontSize: '1.1rem', fontFamily: "'Outfit',sans-serif" }}>
                {fmt(viewPO.totalAmount)}
              </Typography>
            </Box>

            {/* Action buttons for Procurement Officer only */}
            {user?.role === 'Procurement Officer' && viewPO.status === 'Sent' && (
              <Box sx={{ mt: 3, textAlign: 'center' }}>
                <Button variant="contained" color="warning" onClick={() => updateStatus(viewPO, 'Acknowledged')} sx={{ borderRadius: '10px' }}>
                  Mark as Acknowledged
                </Button>
              </Box>
            )}
            {user?.role === 'Procurement Officer' && viewPO.status === 'Acknowledged' && (
              <Box sx={{ mt: 3, textAlign: 'center' }}>
                <Button variant="contained" color="success" onClick={() => updateStatus(viewPO, 'Completed')} sx={{ borderRadius: '10px' }}>
                  Mark Completed
                </Button>
              </Box>
            )}
          </DialogContent>
          <DialogActions sx={{ p: 2.5, pt: 1, gap: 1 }}>
            <Button onClick={() => setViewPO(null)} sx={{ color: 'text.secondary', borderRadius: '10px' }}>Close</Button>
            <Button startIcon={<PrintIcon />} variant="outlined"
              onClick={() => handlePrint(viewPO)}
              sx={{ borderRadius: '10px', borderColor: 'rgba(255,255,255,0.18)', color: '#f59e0b', '&:hover': { bgcolor: 'rgba(245,158,11,0.08)', borderColor: '#f59e0b' } }}>
              Print
            </Button>
            <Button startIcon={<DownloadIcon />} variant="contained"
              onClick={() => handleDownload(viewPO)}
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
