import React, { useState, useEffect, useCallback } from 'react';
import {
  Box, Typography, Paper, Grid, Card, CardContent, Chip, Button,
  Dialog, DialogTitle, DialogContent, DialogActions, Table, TableBody,
  TableCell, TableContainer, TableHead, TableRow, Skeleton, Alert,
  IconButton, Tooltip, Divider
} from '@mui/material';
import ReceiptOutlinedIcon from '@mui/icons-material/ReceiptOutlined';
import VisibilityIcon from '@mui/icons-material/Visibility';
import DownloadOutlinedIcon from '@mui/icons-material/DownloadOutlined';
import PrintOutlinedIcon from '@mui/icons-material/PrintOutlined';
import RefreshIcon from '@mui/icons-material/Refresh';
import invoiceService from '../../services/invoiceService';
import { downloadInvoicePDF, printInvoice } from '../../utils/pdfUtils';

const fmt = (v) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(v);

const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';

const statusConfig = {
  Paid: { bgcolor: 'rgba(16,185,129,0.12)', color: '#34d399' },
  Unpaid: { bgcolor: 'rgba(245,158,11,0.12)', color: '#fbbf24' },
  Overdue: { bgcolor: 'rgba(244,63,94,0.12)', color: '#fb7185' },
};

const statCards = [
  { key: 'total', title: 'Total Invoices', color: '#6366f1', gradient: 'linear-gradient(135deg, rgba(99,102,241,0.18), rgba(99,102,241,0.05))' },
  { key: 'Paid', title: 'Paid', color: '#10b981', gradient: 'linear-gradient(135deg, rgba(16,185,129,0.18), rgba(16,185,129,0.05))' },
  { key: 'Unpaid', title: 'Unpaid', color: '#f59e0b', gradient: 'linear-gradient(135deg, rgba(245,158,11,0.18), rgba(245,158,11,0.05))' },
  { key: 'Overdue', title: 'Overdue', color: '#f43f5e', gradient: 'linear-gradient(135deg, rgba(244,63,94,0.18), rgba(244,63,94,0.05))' },
];

export default function MyInvoices() {
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [viewInvoice, setViewInvoice] = useState(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await invoiceService.getAll();
      setInvoices(res.invoices || []);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to load invoices.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  // Compute stats
  const stats = {
    total: invoices.length,
    Paid: invoices.filter(inv => inv.status === 'Paid').length,
    Unpaid: invoices.filter(inv => inv.status === 'Unpaid').length,
    Overdue: invoices.filter(inv => inv.status === 'Overdue').length,
  };

  return (
    <Box>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 4 }}>
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 0.5 }}>
            <Box sx={{
              p: 1, borderRadius: '12px',
              background: 'linear-gradient(135deg, rgba(16,185,129,0.2), rgba(6,182,212,0.1))',
              display: 'flex',
            }}>
              <ReceiptOutlinedIcon sx={{ color: '#34d399', fontSize: 24 }} />
            </Box>
            <Typography variant="h5" sx={{ fontWeight: 700, color: '#fff', fontFamily: "'Outfit',sans-serif" }}>
              My Invoices
            </Typography>
          </Box>
          <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5, ml: 0.5 }}>
            View and download your invoices
          </Typography>
        </Box>
        <Tooltip title="Refresh">
          <IconButton onClick={fetchData} disabled={loading}
            sx={{ color: '#6b7280', '&:hover': { color: '#fff', bgcolor: 'rgba(255,255,255,0.05)' } }}>
            <RefreshIcon />
          </IconButton>
        </Tooltip>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3, borderRadius: '14px' }} action={
          <Button size="small" color="inherit" startIcon={<RefreshIcon />} onClick={fetchData}>Retry</Button>
        }>{error}</Alert>
      )}

      {/* Stat Cards */}
      <Grid container spacing={2} sx={{ mb: 4 }}>
        {statCards.map((s) => (
          <Grid item xs={6} sm={3} key={s.key}>
            <Card sx={{
              background: s.gradient, border: `1px solid ${s.color}25`, borderRadius: '16px',
              transition: 'all 0.3s ease',
              '&:hover': { transform: 'translateY(-2px)', boxShadow: `0 12px 24px ${s.color}12` },
            }}>
              <CardContent sx={{ p: 2.5, textAlign: 'center' }}>
                {loading ? (
                  <Skeleton height={40} width="50%" sx={{ bgcolor: 'rgba(255,255,255,0.05)', borderRadius: 2, mx: 'auto' }} />
                ) : (
                  <Typography variant="h4" sx={{ fontWeight: 800, color: '#fff', fontFamily: "'Outfit',sans-serif" }}>
                    {stats[s.key]}
                  </Typography>
                )}
                <Typography variant="caption" sx={{ color: 'text.secondary' }}>{s.title}</Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Table */}
      <Paper sx={{
        borderRadius: '20px', background: 'rgba(17,24,39,0.6)',
        border: '1px solid rgba(255,255,255,0.06)', overflow: 'hidden',
      }}>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow sx={{
                '& th': {
                  bgcolor: 'rgba(255,255,255,0.02)', color: '#6b7280',
                  fontWeight: 600, fontSize: '0.78rem',
                  borderBottom: '1px solid rgba(255,255,255,0.05)',
                  textTransform: 'uppercase', letterSpacing: '0.05em',
                },
              }}>
                <TableCell>Invoice #</TableCell>
                <TableCell>PO Number</TableCell>
                <TableCell>Subtotal</TableCell>
                <TableCell>Tax</TableCell>
                <TableCell>Total Amount</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Date</TableCell>
                <TableCell align="center">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading
                ? Array.from({ length: 4 }).map((_, i) => (
                    <TableRow key={i}>
                      {[100, 100, 80, 70, 100, 80, 90, 120].map((w, j) => (
                        <TableCell key={j}>
                          <Skeleton width={w} height={18} sx={{ bgcolor: 'rgba(255,255,255,0.04)', borderRadius: 1 }} />
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                : invoices.length === 0
                  ? (
                    <TableRow>
                      <TableCell colSpan={8} align="center" sx={{ color: 'text.secondary', py: 6 }}>
                        <ReceiptOutlinedIcon sx={{ fontSize: 48, color: '#374151', mb: 1, display: 'block', mx: 'auto' }} />
                        <Typography variant="body1" sx={{ color: '#6b7280', fontWeight: 600 }}>No invoices yet</Typography>
                        <Typography variant="caption" sx={{ color: '#4b5563' }}>
                          Invoices will appear here once generated for your completed orders
                        </Typography>
                      </TableCell>
                    </TableRow>
                  )
                  : invoices.map((inv) => {
                    const sc = statusConfig[inv.status] || statusConfig.Unpaid;
                    return (
                      <TableRow key={inv._id} sx={{
                        transition: 'background 0.2s',
                        '&:hover': { bgcolor: 'rgba(16,185,129,0.04)' },
                        '& td': { borderBottom: '1px solid rgba(255,255,255,0.04)', py: 1.8 },
                      }}>
                        <TableCell sx={{ color: '#818cf8', fontFamily: 'monospace', fontWeight: 700, fontSize: '0.85rem' }}>
                          {inv.invoiceNumber || `INV-${String(inv._id).slice(-6)}`}
                        </TableCell>
                        <TableCell sx={{ color: '#d1d5db', fontWeight: 500, fontSize: '0.83rem' }}>
                          {typeof inv.poId === 'object' ? inv.poId?.poNumber : inv.poId || 'N/A'}
                        </TableCell>
                        <TableCell sx={{ color: '#9ca3af' }}>
                          {fmt(inv.subtotal || 0)}
                        </TableCell>
                        <TableCell sx={{ color: '#9ca3af' }}>
                          {fmt(inv.taxAmount || 0)}
                        </TableCell>
                        <TableCell sx={{ color: '#10b981', fontWeight: 700 }}>
                          {fmt(inv.totalAmount || 0)}
                        </TableCell>
                        <TableCell>
                          <Chip label={inv.status} size="small"
                            sx={{ bgcolor: sc.bgcolor, color: sc.color, fontWeight: 700, fontSize: '0.72rem' }} />
                        </TableCell>
                        <TableCell sx={{ color: '#6b7280', fontSize: '0.8rem', whiteSpace: 'nowrap' }}>
                          {fmtDate(inv.createdAt)}
                        </TableCell>
                        <TableCell align="center">
                          <Box sx={{ display: 'flex', gap: 0.5, justifyContent: 'center' }}>
                            <Tooltip title="View">
                              <IconButton size="small" onClick={() => setViewInvoice(inv)}
                                sx={{ color: '#6b7280', '&:hover': { color: '#06b6d4', bgcolor: 'rgba(6,182,212,0.1)' } }}>
                                <VisibilityIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                            <Tooltip title="Download PDF">
                              <IconButton size="small" onClick={() => downloadInvoicePDF(inv)}
                                sx={{ color: '#6b7280', '&:hover': { color: '#818cf8', bgcolor: 'rgba(99,102,241,0.1)' } }}>
                                <DownloadOutlinedIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                            <Tooltip title="Print">
                              <IconButton size="small" onClick={() => printInvoice(inv)}
                                sx={{ color: '#6b7280', '&:hover': { color: '#a855f7', bgcolor: 'rgba(168,85,247,0.1)' } }}>
                                <PrintOutlinedIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          </Box>
                        </TableCell>
                      </TableRow>
                    );
                  })
              }
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      {/* View Invoice Dialog */}
      <Dialog open={!!viewInvoice} onClose={() => setViewInvoice(null)} maxWidth="sm" fullWidth
        PaperProps={{ sx: { bgcolor: '#111827', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '20px' } }}>
        {viewInvoice && (<>
          <DialogTitle sx={{ color: '#fff', fontFamily: "'Outfit',sans-serif", fontWeight: 700, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            {viewInvoice.invoiceNumber || `INV-${String(viewInvoice._id).slice(-6)}`}
            <Chip label={viewInvoice.status} size="small"
              sx={{ bgcolor: statusConfig[viewInvoice.status]?.bgcolor, color: statusConfig[viewInvoice.status]?.color, fontWeight: 700 }} />
          </DialogTitle>
          <DialogContent>
            <Grid container spacing={2}>
              <Grid item xs={6}>
                <Typography variant="caption" sx={{ color: '#6b7280' }}>PO Number</Typography>
                <Typography sx={{ color: '#d1d5db', fontWeight: 600 }}>
                  {typeof viewInvoice.poId === 'object' ? viewInvoice.poId?.poNumber : viewInvoice.poId || 'N/A'}
                </Typography>
              </Grid>
              <Grid item xs={6}>
                <Typography variant="caption" sx={{ color: '#6b7280' }}>Date</Typography>
                <Typography sx={{ color: '#d1d5db' }}>{fmtDate(viewInvoice.createdAt)}</Typography>
              </Grid>

              <Grid item xs={12}>
                <Divider sx={{ borderColor: 'rgba(255,255,255,0.06)', my: 1 }} />
              </Grid>

              <Grid item xs={4}>
                <Typography variant="caption" sx={{ color: '#6b7280' }}>Subtotal</Typography>
                <Typography sx={{ color: '#d1d5db', fontWeight: 600 }}>{fmt(viewInvoice.subtotal || 0)}</Typography>
              </Grid>
              <Grid item xs={4}>
                <Typography variant="caption" sx={{ color: '#6b7280' }}>Tax</Typography>
                <Typography sx={{ color: '#d1d5db', fontWeight: 600 }}>{fmt(viewInvoice.taxAmount || 0)}</Typography>
              </Grid>
              <Grid item xs={4}>
                <Typography variant="caption" sx={{ color: '#6b7280' }}>Grand Total</Typography>
                <Typography sx={{ color: '#10b981', fontWeight: 800, fontSize: '1.2rem' }}>{fmt(viewInvoice.totalAmount || 0)}</Typography>
              </Grid>

              {viewInvoice.products?.length > 0 && (
                <Grid item xs={12}>
                  <Divider sx={{ borderColor: 'rgba(255,255,255,0.06)', my: 1 }} />
                  <Typography variant="subtitle2" sx={{ color: '#9ca3af', fontWeight: 600, mb: 1 }}>Products</Typography>
                  {viewInvoice.products.map((p, i) => (
                    <Paper key={i} sx={{ p: 1.5, mb: 1, borderRadius: '10px', bgcolor: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.04)' }}>
                      <Typography variant="body2" sx={{ color: '#d1d5db', fontWeight: 600 }}>
                        {p.name || p.productName || `Item ${i + 1}`}
                      </Typography>
                      <Typography variant="caption" sx={{ color: '#6b7280' }}>
                        Qty: {p.quantity || '—'} · {fmt(p.price || p.unitPrice || 0)}
                      </Typography>
                    </Paper>
                  ))}
                </Grid>
              )}
            </Grid>
          </DialogContent>
          <DialogActions sx={{ p: 2, gap: 1 }}>
            <Button onClick={() => setViewInvoice(null)} sx={{ color: 'text.secondary', borderRadius: '10px' }}>Close</Button>
            <Button startIcon={<DownloadOutlinedIcon />} onClick={() => downloadInvoicePDF(viewInvoice)}
              sx={{ borderRadius: '10px', color: '#818cf8', textTransform: 'none' }}>
              Download PDF
            </Button>
            <Button startIcon={<PrintOutlinedIcon />} onClick={() => printInvoice(viewInvoice)}
              sx={{ borderRadius: '10px', color: '#c084fc', textTransform: 'none' }}>
              Print
            </Button>
          </DialogActions>
        </>)}
      </Dialog>
    </Box>
  );
}
