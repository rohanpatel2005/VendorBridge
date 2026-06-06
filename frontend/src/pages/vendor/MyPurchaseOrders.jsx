import React, { useState, useEffect, useCallback } from 'react';
import {
  Box, Typography, Paper, Grid, Card, CardContent, Chip, Button,
  Dialog, DialogTitle, DialogContent, DialogActions, Table, TableBody,
  TableCell, TableContainer, TableHead, TableRow, Skeleton, Alert,
  IconButton, Tooltip, Snackbar, Divider, CircularProgress
} from '@mui/material';
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import VisibilityIcon from '@mui/icons-material/Visibility';
import CheckCircleOutlinedIcon from '@mui/icons-material/CheckCircleOutlined';
import DoneAllOutlinedIcon from '@mui/icons-material/DoneAllOutlined';
import DownloadOutlinedIcon from '@mui/icons-material/DownloadOutlined';
import PrintOutlinedIcon from '@mui/icons-material/PrintOutlined';
import RefreshIcon from '@mui/icons-material/Refresh';
import InventoryOutlinedIcon from '@mui/icons-material/InventoryOutlined';
import poService from '../../services/poService';
import { downloadPOPDF, printPO } from '../../utils/pdfUtils';

const fmt = (v) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(v);

const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';

const statusConfig = {
  Sent: { bgcolor: 'rgba(6,182,212,0.12)', color: '#22d3ee', chipColor: 'info' },
  Acknowledged: { bgcolor: 'rgba(245,158,11,0.12)', color: '#fbbf24', chipColor: 'warning' },
  Completed: { bgcolor: 'rgba(16,185,129,0.12)', color: '#34d399', chipColor: 'success' },
};

const statCards = [
  { key: 'total', title: 'Total POs', color: '#6366f1', gradient: 'linear-gradient(135deg, rgba(99,102,241,0.18), rgba(99,102,241,0.05))' },
  { key: 'Sent', title: 'Sent', color: '#06b6d4', gradient: 'linear-gradient(135deg, rgba(6,182,212,0.18), rgba(6,182,212,0.05))' },
  { key: 'Acknowledged', title: 'Acknowledged', color: '#f59e0b', gradient: 'linear-gradient(135deg, rgba(245,158,11,0.18), rgba(245,158,11,0.05))' },
  { key: 'Completed', title: 'Completed', color: '#10b981', gradient: 'linear-gradient(135deg, rgba(16,185,129,0.18), rgba(16,185,129,0.05))' },
];

export default function MyPurchaseOrders() {
  const [purchaseOrders, setPurchaseOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(null);
  const [error, setError] = useState('');
  const [snack, setSnack] = useState({ open: false, message: '', severity: 'success' });
  const [viewPO, setViewPO] = useState(null);

  const showSnack = (message, severity = 'success') =>
    setSnack({ open: true, message, severity });

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await poService.getAll();
      setPurchaseOrders(res.purchaseOrders || []);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to load purchase orders.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleStatusUpdate = async (poId, newStatus) => {
    setActionLoading(poId);
    try {
      await poService.updateStatus(poId, newStatus);
      showSnack(`PO status updated to ${newStatus} successfully!`);
      setPurchaseOrders((prev) =>
        prev.map((po) => (po._id === poId ? { ...po, status: newStatus } : po))
      );
    } catch (err) {
      showSnack(err.response?.data?.message || 'Failed to update status.', 'error');
    } finally {
      setActionLoading(null);
    }
  };

  // Compute stats
  const stats = {
    total: purchaseOrders.length,
    Sent: purchaseOrders.filter(p => p.status === 'Sent').length,
    Acknowledged: purchaseOrders.filter(p => p.status === 'Acknowledged').length,
    Completed: purchaseOrders.filter(p => p.status === 'Completed').length,
  };

  return (
    <Box>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 4 }}>
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 0.5 }}>
            <Box sx={{
              p: 1, borderRadius: '12px',
              background: 'linear-gradient(135deg, rgba(6,182,212,0.2), rgba(99,102,241,0.1))',
              display: 'flex',
            }}>
              <LocalShippingOutlinedIcon sx={{ color: '#22d3ee', fontSize: 24 }} />
            </Box>
            <Typography variant="h5" sx={{ fontWeight: 700, color: '#fff', fontFamily: "'Outfit',sans-serif" }}>
              My Purchase Orders
            </Typography>
          </Box>
          <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5, ml: 0.5 }}>
            View and manage purchase orders assigned to you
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
                <TableCell>PO Number</TableCell>
                <TableCell>RFQ Title</TableCell>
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
                      {[100, 180, 100, 80, 90, 160].map((w, j) => (
                        <TableCell key={j}>
                          <Skeleton width={w} height={18} sx={{ bgcolor: 'rgba(255,255,255,0.04)', borderRadius: 1 }} />
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                : purchaseOrders.length === 0
                  ? (
                    <TableRow>
                      <TableCell colSpan={6} align="center" sx={{ color: 'text.secondary', py: 6 }}>
                        <InventoryOutlinedIcon sx={{ fontSize: 48, color: '#374151', mb: 1, display: 'block', mx: 'auto' }} />
                        <Typography variant="body1" sx={{ color: '#6b7280', fontWeight: 600 }}>No purchase orders yet</Typography>
                      </TableCell>
                    </TableRow>
                  )
                  : purchaseOrders.map((po) => {
                    const sc = statusConfig[po.status] || statusConfig.Sent;
                    return (
                      <TableRow key={po._id} sx={{
                        transition: 'background 0.2s',
                        '&:hover': { bgcolor: 'rgba(6,182,212,0.04)' },
                        '& td': { borderBottom: '1px solid rgba(255,255,255,0.04)', py: 1.8 },
                      }}>
                        <TableCell sx={{ color: '#818cf8', fontFamily: 'monospace', fontWeight: 700, fontSize: '0.85rem' }}>
                          {po.poNumber || `PO-${String(po._id).slice(-6)}`}
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2" sx={{ color: '#f3f4f6', fontWeight: 600, fontSize: '0.85rem' }}>
                            {typeof po.rfqId === 'object' ? po.rfqId?.title : 'N/A'}
                          </Typography>
                        </TableCell>
                        <TableCell sx={{ color: '#10b981', fontWeight: 700 }}>
                          {fmt(po.totalAmount || 0)}
                        </TableCell>
                        <TableCell>
                          <Chip label={po.status} size="small"
                            sx={{ bgcolor: sc.bgcolor, color: sc.color, fontWeight: 700, fontSize: '0.72rem' }} />
                        </TableCell>
                        <TableCell sx={{ color: '#6b7280', fontSize: '0.8rem', whiteSpace: 'nowrap' }}>
                          {fmtDate(po.createdAt)}
                        </TableCell>
                        <TableCell align="center">
                          <Box sx={{ display: 'flex', gap: 0.5, justifyContent: 'center', flexWrap: 'wrap' }}>
                            <Tooltip title="View">
                              <IconButton size="small" onClick={() => setViewPO(po)}
                                sx={{ color: '#6b7280', '&:hover': { color: '#06b6d4', bgcolor: 'rgba(6,182,212,0.1)' } }}>
                                <VisibilityIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                            {po.status === 'Sent' && (
                              <Tooltip title="Acknowledge">
                                <IconButton size="small"
                                  disabled={actionLoading === po._id}
                                  onClick={() => handleStatusUpdate(po._id, 'Acknowledged')}
                                  sx={{ color: '#6b7280', '&:hover': { color: '#f59e0b', bgcolor: 'rgba(245,158,11,0.1)' } }}>
                                  {actionLoading === po._id ? <CircularProgress size={16} /> : <CheckCircleOutlinedIcon fontSize="small" />}
                                </IconButton>
                              </Tooltip>
                            )}
                            {po.status === 'Acknowledged' && (
                              <Tooltip title="Mark Completed">
                                <IconButton size="small"
                                  disabled={actionLoading === po._id}
                                  onClick={() => handleStatusUpdate(po._id, 'Completed')}
                                  sx={{ color: '#6b7280', '&:hover': { color: '#10b981', bgcolor: 'rgba(16,185,129,0.1)' } }}>
                                  {actionLoading === po._id ? <CircularProgress size={16} /> : <DoneAllOutlinedIcon fontSize="small" />}
                                </IconButton>
                              </Tooltip>
                            )}
                            <Tooltip title="Download PDF">
                              <IconButton size="small" onClick={() => downloadPOPDF(po)}
                                sx={{ color: '#6b7280', '&:hover': { color: '#818cf8', bgcolor: 'rgba(99,102,241,0.1)' } }}>
                                <DownloadOutlinedIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                            <Tooltip title="Print">
                              <IconButton size="small" onClick={() => printPO(po)}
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

      {/* View PO Dialog */}
      <Dialog open={!!viewPO} onClose={() => setViewPO(null)} maxWidth="sm" fullWidth
        PaperProps={{ sx: { bgcolor: '#111827', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '20px' } }}>
        {viewPO && (<>
          <DialogTitle sx={{ color: '#fff', fontFamily: "'Outfit',sans-serif", fontWeight: 700, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            {viewPO.poNumber || `PO-${String(viewPO._id).slice(-6)}`}
            <Chip label={viewPO.status} size="small"
              sx={{ bgcolor: statusConfig[viewPO.status]?.bgcolor, color: statusConfig[viewPO.status]?.color, fontWeight: 700 }} />
          </DialogTitle>
          <DialogContent>
            <Grid container spacing={2}>
              <Grid item xs={12}>
                <Typography variant="caption" sx={{ color: '#6b7280' }}>RFQ Title</Typography>
                <Typography sx={{ color: '#fff', fontWeight: 600 }}>
                  {typeof viewPO.rfqId === 'object' ? viewPO.rfqId?.title : 'N/A'}
                </Typography>
              </Grid>
              <Grid item xs={6}>
                <Typography variant="caption" sx={{ color: '#6b7280' }}>Total Amount</Typography>
                <Typography sx={{ color: '#10b981', fontWeight: 700, fontSize: '1.1rem' }}>{fmt(viewPO.totalAmount || 0)}</Typography>
              </Grid>
              <Grid item xs={6}>
                <Typography variant="caption" sx={{ color: '#6b7280' }}>Date</Typography>
                <Typography sx={{ color: '#d1d5db' }}>{fmtDate(viewPO.createdAt)}</Typography>
              </Grid>
              {viewPO.vendorId && (
                <Grid item xs={12}>
                  <Typography variant="caption" sx={{ color: '#6b7280' }}>Vendor</Typography>
                  <Typography sx={{ color: '#d1d5db', fontWeight: 600 }}>
                    {typeof viewPO.vendorId === 'object' ? viewPO.vendorId?.name : viewPO.vendorId}
                  </Typography>
                </Grid>
              )}
              {viewPO.products?.length > 0 && (
                <Grid item xs={12}>
                  <Divider sx={{ borderColor: 'rgba(255,255,255,0.06)', my: 1 }} />
                  <Typography variant="subtitle2" sx={{ color: '#9ca3af', fontWeight: 600, mb: 1 }}>Items</Typography>
                  {viewPO.products.map((p, i) => (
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
            <Button onClick={() => setViewPO(null)} sx={{ color: 'text.secondary', borderRadius: '10px' }}>Close</Button>
            <Button startIcon={<DownloadOutlinedIcon />} onClick={() => downloadPOPDF(viewPO)}
              sx={{ borderRadius: '10px', color: '#818cf8', textTransform: 'none' }}>
              Download PDF
            </Button>
          </DialogActions>
        </>)}
      </Dialog>

      {/* Snackbar */}
      <Snackbar open={snack.open} autoHideDuration={4000}
        onClose={() => setSnack((s) => ({ ...s, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}>
        <Alert severity={snack.severity} onClose={() => setSnack((s) => ({ ...s, open: false }))}
          sx={{ borderRadius: '12px' }}>{snack.message}</Alert>
      </Snackbar>
    </Box>
  );
}
