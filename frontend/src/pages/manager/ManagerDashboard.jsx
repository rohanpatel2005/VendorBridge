import React, { useState, useEffect, useCallback } from 'react';
import {
  Box, Typography, Paper, Grid, Card, CardContent, Chip, Button, Divider,
  Dialog, DialogTitle, DialogContent, DialogActions, TextField, IconButton,
  Skeleton, Alert, Snackbar, CircularProgress, Tooltip, Table, TableBody,
  TableCell, TableContainer, TableHead, TableRow
} from '@mui/material';
import HourglassEmptyOutlinedIcon from '@mui/icons-material/HourglassEmptyOutlined';
import CheckCircleOutlinedIcon from '@mui/icons-material/CheckCircleOutlined';
import CancelOutlinedIcon from '@mui/icons-material/CancelOutlined';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import HistoryIcon from '@mui/icons-material/History';
import RefreshIcon from '@mui/icons-material/Refresh';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import VisibilityIcon from '@mui/icons-material/Visibility';
import dashboardService from '../../services/dashboardService';
import approvalService from '../../services/approvalService';

const fmt = (v) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(v);

const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';

const statusColors = { Pending: 'warning', Approved: 'success', Rejected: 'error' };

const kpiCards = [
  {
    key: 'pendingApprovals',
    title: 'Pending Approvals',
    icon: <HourglassEmptyOutlinedIcon />,
    gradient: 'linear-gradient(135deg, rgba(245,158,11,0.18), rgba(245,158,11,0.05))',
    borderColor: 'rgba(245,158,11,0.25)',
    color: '#f59e0b',
    glowColor: 'rgba(245,158,11,0.15)',
  },
  {
    key: 'approvedRequests',
    title: 'Approved This Month',
    icon: <CheckCircleOutlinedIcon />,
    gradient: 'linear-gradient(135deg, rgba(16,185,129,0.18), rgba(16,185,129,0.05))',
    borderColor: 'rgba(16,185,129,0.25)',
    color: '#10b981',
    glowColor: 'rgba(16,185,129,0.15)',
  },
  {
    key: 'rejectedRequests',
    title: 'Rejected This Month',
    icon: <CancelOutlinedIcon />,
    gradient: 'linear-gradient(135deg, rgba(244,63,94,0.18), rgba(244,63,94,0.05))',
    borderColor: 'rgba(244,63,94,0.25)',
    color: '#f43f5e',
    glowColor: 'rgba(244,63,94,0.15)',
  },
  {
    key: 'activeRFQs',
    title: 'Active RFQs',
    icon: <DescriptionOutlinedIcon />,
    gradient: 'linear-gradient(135deg, rgba(99,102,241,0.18), rgba(99,102,241,0.05))',
    borderColor: 'rgba(99,102,241,0.25)',
    color: '#6366f1',
    glowColor: 'rgba(99,102,241,0.15)',
  },
];

export default function ManagerDashboard() {
  const [stats, setStats] = useState(null);
  const [approvals, setApprovals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState('');
  const [snack, setSnack] = useState({ open: false, message: '', severity: 'success' });
  const [actionDialog, setActionDialog] = useState(null);
  const [remarks, setRemarks] = useState('');
  const [viewItem, setViewItem] = useState(null);

  const showSnack = (message, severity = 'success') =>
    setSnack({ open: true, message, severity });

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [dashRes, appRes] = await Promise.all([
        dashboardService.getStats(),
        approvalService.getAll(),
      ]);
      if (dashRes.success) setStats(dashRes.stats);
      setApprovals(appRes.approvals || []);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to load dashboard data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleAction = async () => {
    if (!actionDialog) return;
    setActionLoading(true);
    try {
      const id = String(actionDialog.item._id);
      const res = await approvalService.processAction(id, actionDialog.type, remarks);
      showSnack(
        res.message ||
        `Request ${actionDialog.type === 'approve' ? 'approved' : 'rejected'} successfully!`
      );
      setActionDialog(null);
      setRemarks('');
      setApprovals((prev) =>
        prev.map((a) => (String(a._id) === id ? res.approval : a))
      );
      // Refresh stats
      try {
        const dashRes = await dashboardService.getStats();
        if (dashRes.success) setStats(dashRes.stats);
      } catch (_) {}
    } catch (err) {
      showSnack(err.response?.data?.message || err.message || 'Action failed.', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const pending = approvals.filter((a) => a.status === 'Pending');
  const processed = approvals.filter((a) => a.status !== 'Pending').slice(0, 10);

  return (
    <Box>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 4 }}>
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 0.5 }}>
            <Box sx={{
              p: 1, borderRadius: '12px',
              background: 'linear-gradient(135deg, rgba(245,158,11,0.2), rgba(168,85,247,0.1))',
              display: 'flex',
            }}>
              <HourglassEmptyOutlinedIcon sx={{ color: '#fbbf24', fontSize: 24 }} />
            </Box>
            <Typography variant="h5" sx={{ fontWeight: 700, color: '#fff', fontFamily: "'Outfit',sans-serif" }}>
              Manager Dashboard
            </Typography>
          </Box>
          <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5, ml: 0.5 }}>
            Review and action pending approval requests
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

      {/* KPI Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        {kpiCards.map((kpi) => (
          <Grid item xs={6} sm={3} key={kpi.key}>
            <Card sx={{
              background: kpi.gradient,
              border: `1px solid ${kpi.borderColor}`,
              borderRadius: '20px',
              position: 'relative', overflow: 'hidden',
              transition: 'all 0.3s ease',
              '&:hover': {
                transform: 'translateY(-4px)',
                boxShadow: `0 20px 40px ${kpi.glowColor}`,
              },
              '&::before': {
                content: '""', position: 'absolute', top: 0, left: 0, right: 0,
                height: '2px', background: `linear-gradient(90deg, ${kpi.color}, transparent)`,
              },
            }}>
              <CardContent sx={{ p: 3 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                  <Box sx={{ p: 1.5, borderRadius: '14px', bgcolor: `${kpi.color}18`, color: kpi.color, display: 'flex' }}>
                    {kpi.icon}
                  </Box>
                </Box>
                {loading ? (
                  <Box>
                    <Skeleton height={40} width="60%" sx={{ bgcolor: 'rgba(255,255,255,0.05)', borderRadius: 2 }} />
                    <Skeleton height={18} width="80%" sx={{ bgcolor: 'rgba(255,255,255,0.05)', borderRadius: 2, mt: 1 }} />
                  </Box>
                ) : (
                  <Box>
                    <Typography variant="h3" sx={{
                      fontWeight: 800, color: '#fff', fontFamily: "'Outfit',sans-serif", lineHeight: 1.1,
                    }}>
                      {stats?.[kpi.key] ?? 0}
                    </Typography>
                    <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.8, fontWeight: 500 }}>
                      {kpi.title}
                    </Typography>
                  </Box>
                )}
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Pending Approvals Section */}
      <Box sx={{ mb: 4 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
          <AccessTimeIcon sx={{ color: '#f59e0b', fontSize: 20 }} />
          <Typography variant="h6" sx={{ color: '#fff', fontWeight: 700, fontFamily: "'Outfit',sans-serif" }}>
            Pending Approvals
          </Typography>
          {!loading && (
            <Chip
              label={pending.length === 0 ? 'All clear' : pending.length}
              size="small"
              sx={{
                bgcolor: pending.length === 0 ? 'rgba(16,185,129,0.15)' : 'rgba(245,158,11,0.15)',
                color: pending.length === 0 ? '#10b981' : '#f59e0b',
                fontWeight: 700,
              }}
            />
          )}
        </Box>

        {loading ? (
          <Grid container spacing={2}>
            {[0, 1].map((i) => (
              <Grid item xs={12} md={6} key={i}>
                <Skeleton variant="rectangular" height={180} sx={{ borderRadius: '18px', bgcolor: 'rgba(255,255,255,0.04)' }} />
              </Grid>
            ))}
          </Grid>
        ) : pending.length === 0 ? (
          <Paper sx={{
            p: 4, borderRadius: '18px',
            background: 'rgba(16,185,129,0.06)', border: '1px solid rgba(16,185,129,0.2)',
            textAlign: 'center',
          }}>
            <CheckCircleOutlinedIcon sx={{ fontSize: 40, color: '#10b981', mb: 1 }} />
            <Typography variant="body1" sx={{ color: '#10b981', fontWeight: 600 }}>All caught up!</Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>
              No pending approvals to review.
            </Typography>
          </Paper>
        ) : (
          <Grid container spacing={2}>
            {pending.map((a) => (
              <Grid item xs={12} md={6} key={a._id}>
                <Paper sx={{
                  p: 3, borderRadius: '18px',
                  background: 'rgba(17,24,39,0.7)',
                  border: '1px solid rgba(245,158,11,0.2)',
                  transition: 'all 0.25s ease',
                  '&:hover': {
                    borderColor: 'rgba(245,158,11,0.4)',
                    transform: 'translateY(-2px)',
                    boxShadow: '0 8px 30px rgba(245,158,11,0.08)',
                  },
                }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
                    <Chip
                      label={a.quotationRef || `QTN-${String(a._id).slice(-6)}`}
                      size="small"
                      sx={{ bgcolor: 'rgba(99,102,241,0.12)', color: '#818cf8', fontWeight: 700, fontFamily: 'monospace' }}
                    />
                    <Chip label="Pending" size="small" color="warning" sx={{ fontWeight: 600 }} />
                  </Box>

                  <Typography variant="subtitle1" sx={{ color: '#fff', fontWeight: 700, mb: 0.5 }}>
                    {a.rfqTitle || a.rfqId?.title || 'Untitled RFQ'}
                  </Typography>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8, mb: 0.5 }}>
                    <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                      Vendor: <span style={{ color: '#d1d5db', fontWeight: 600 }}>{a.vendor || a.quotationId?.vendor?.name || 'N/A'}</span>
                    </Typography>
                  </Box>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8, mb: 2 }}>
                    <PersonOutlineIcon sx={{ fontSize: 13, color: '#6b7280' }} />
                    <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                      Submitted {fmtDate(a.createdAt)}
                    </Typography>
                  </Box>

                  <Divider sx={{ borderColor: 'rgba(255,255,255,0.05)', mb: 2 }} />

                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Box>
                      <Typography variant="caption" sx={{ color: '#6b7280' }}>Amount</Typography>
                      <Typography variant="h6" sx={{ color: '#10b981', fontWeight: 800, fontFamily: "'Outfit',sans-serif" }}>
                        {fmt(a.price || a.quotationId?.totalAmount || 0)}
                      </Typography>
                    </Box>
                    <Box sx={{ display: 'flex', gap: 1 }}>
                      <Tooltip title="View Details">
                        <IconButton size="small" onClick={() => setViewItem(a)}
                          sx={{ color: '#6b7280', '&:hover': { color: '#06b6d4', bgcolor: 'rgba(6,182,212,0.1)' } }}>
                          <VisibilityIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Button size="small" variant="contained"
                        startIcon={<CheckCircleOutlinedIcon />}
                        onClick={() => { setActionDialog({ item: a, type: 'approve' }); setRemarks(''); }}
                        sx={{
                          borderRadius: '10px', bgcolor: '#10b981',
                          '&:hover': { bgcolor: '#059669' },
                          fontSize: '0.78rem', px: 1.5, textTransform: 'none',
                        }}>
                        Approve
                      </Button>
                      <Button size="small" variant="outlined"
                        startIcon={<CancelOutlinedIcon />}
                        onClick={() => { setActionDialog({ item: a, type: 'reject' }); setRemarks(''); }}
                        sx={{
                          borderRadius: '10px', borderColor: '#f43f5e', color: '#f43f5e',
                          '&:hover': { bgcolor: 'rgba(244,63,94,0.08)' },
                          fontSize: '0.78rem', px: 1.5, textTransform: 'none',
                        }}>
                        Reject
                      </Button>
                    </Box>
                  </Box>
                </Paper>
              </Grid>
            ))}
          </Grid>
        )}
      </Box>

      {/* Recent Approval History */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
        <HistoryIcon sx={{ color: '#6b7280', fontSize: 20 }} />
        <Typography variant="h6" sx={{ color: '#fff', fontWeight: 700, fontFamily: "'Outfit',sans-serif" }}>
          Recent Approval History
        </Typography>
        {!loading && processed.length > 0 && (
          <Chip label={processed.length} size="small"
            sx={{ bgcolor: 'rgba(99,102,241,0.12)', color: '#818cf8', fontWeight: 700 }} />
        )}
      </Box>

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
                },
              }}>
                <TableCell>Reference</TableCell>
                <TableCell>RFQ Title</TableCell>
                <TableCell>Vendor</TableCell>
                <TableCell>Amount</TableCell>
                <TableCell>Date</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Actioned By</TableCell>
                <TableCell>Remarks</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading
                ? Array.from({ length: 3 }).map((_, i) => (
                    <TableRow key={i}>
                      {Array.from({ length: 8 }).map((__, j) => (
                        <TableCell key={j}>
                          <Skeleton width={j === 1 ? 180 : 90} height={18}
                            sx={{ bgcolor: 'rgba(255,255,255,0.04)', borderRadius: 1 }} />
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                : processed.length === 0
                  ? (
                    <TableRow>
                      <TableCell colSpan={8} align="center" sx={{ color: 'text.secondary', py: 5 }}>
                        No processed approvals yet.
                      </TableCell>
                    </TableRow>
                  )
                  : processed.map((a) => (
                    <TableRow key={a._id}
                      sx={{
                        transition: 'background 0.2s',
                        '&:hover': { bgcolor: 'rgba(255,255,255,0.01)' },
                        '& td': { borderBottom: '1px solid rgba(255,255,255,0.04)', py: 1.8 },
                      }}>
                      <TableCell sx={{ color: '#818cf8', fontFamily: 'monospace', fontWeight: 600, fontSize: '0.83rem' }}>
                        {a.quotationRef || `QTN-${String(a._id).slice(-6)}`}
                      </TableCell>
                      <TableCell sx={{ color: '#d1d5db', maxWidth: 180 }}>
                        <Typography variant="body2" sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {a.rfqTitle || a.rfqId?.title || 'N/A'}
                        </Typography>
                      </TableCell>
                      <TableCell sx={{ color: '#fff', fontWeight: 500, fontSize: '0.83rem' }}>
                        {a.vendor || a.quotationId?.vendor?.name || 'N/A'}
                      </TableCell>
                      <TableCell sx={{ color: '#10b981', fontWeight: 700, fontSize: '0.83rem' }}>
                        {fmt(a.price || a.quotationId?.totalAmount || 0)}
                      </TableCell>
                      <TableCell sx={{ color: '#6b7280', fontSize: '0.78rem', whiteSpace: 'nowrap' }}>
                        {fmtDate(a.createdAt)}
                      </TableCell>
                      <TableCell>
                        <Chip label={a.status} size="small" color={statusColors[a.status]}
                          sx={{ fontWeight: 600, fontSize: '0.72rem' }} />
                      </TableCell>
                      <TableCell sx={{ color: '#9ca3af', fontSize: '0.82rem' }}>
                        {a.approvedBy?.name || '—'}
                      </TableCell>
                      <TableCell sx={{ color: 'text.secondary', maxWidth: 200, fontSize: '0.78rem' }}>
                        <Typography variant="caption" sx={{
                          display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                        }}>
                          {a.remarks || '—'}
                        </Typography>
                      </TableCell>
                    </TableRow>
                  ))
              }
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      {/* View Detail Dialog */}
      <Dialog open={!!viewItem} onClose={() => setViewItem(null)} maxWidth="xs" fullWidth
        PaperProps={{ sx: { bgcolor: '#111827', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '20px' } }}>
        {viewItem && (<>
          <DialogTitle sx={{ color: '#fff', fontFamily: "'Outfit',sans-serif", fontWeight: 700, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            {viewItem.quotationRef || `QTN-${String(viewItem._id).slice(-6)}`}
            <Chip label={viewItem.status} size="small" color={statusColors[viewItem.status]} sx={{ fontWeight: 600 }} />
          </DialogTitle>
          <DialogContent>
            <Grid container spacing={1.5}>
              <Grid item xs={12}>
                <Typography variant="caption" sx={{ color: '#6b7280' }}>RFQ Title</Typography>
                <Typography sx={{ color: '#fff', fontWeight: 600 }}>{viewItem.rfqTitle || viewItem.rfqId?.title || 'N/A'}</Typography>
              </Grid>
              <Grid item xs={6}>
                <Typography variant="caption" sx={{ color: '#6b7280' }}>Vendor</Typography>
                <Typography sx={{ color: '#fff', fontWeight: 600 }}>{viewItem.vendor || viewItem.quotationId?.vendor?.name || 'N/A'}</Typography>
              </Grid>
              <Grid item xs={6}>
                <Typography variant="caption" sx={{ color: '#6b7280' }}>Amount</Typography>
                <Typography sx={{ color: '#10b981', fontWeight: 700 }}>{fmt(viewItem.price || viewItem.quotationId?.totalAmount || 0)}</Typography>
              </Grid>
              <Grid item xs={6}>
                <Typography variant="caption" sx={{ color: '#6b7280' }}>Requested By</Typography>
                <Typography sx={{ color: '#d1d5db' }}>{viewItem.requestedBy?.name || viewItem.requestedBy || '—'}</Typography>
              </Grid>
              <Grid item xs={6}>
                <Typography variant="caption" sx={{ color: '#6b7280' }}>Date</Typography>
                <Typography sx={{ color: '#d1d5db' }}>{fmtDate(viewItem.createdAt)}</Typography>
              </Grid>
              {viewItem.remarks && (
                <Grid item xs={12}>
                  <Divider sx={{ borderColor: 'rgba(255,255,255,0.06)', my: 0.5 }} />
                  <Typography variant="caption" sx={{ color: '#6b7280' }}>Remarks</Typography>
                  <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>{viewItem.remarks}</Typography>
                </Grid>
              )}
            </Grid>
          </DialogContent>
          <DialogActions sx={{ p: 2 }}>
            <Button onClick={() => setViewItem(null)} sx={{ color: 'text.secondary', borderRadius: '10px' }}>Close</Button>
          </DialogActions>
        </>)}
      </Dialog>

      {/* Confirm Action Dialog */}
      <Dialog open={!!actionDialog} onClose={() => !actionLoading && setActionDialog(null)} maxWidth="xs" fullWidth
        PaperProps={{ sx: { bgcolor: '#111827', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '20px' } }}>
        {actionDialog && (<>
          <DialogTitle sx={{ color: '#fff', fontFamily: "'Outfit',sans-serif", fontWeight: 700 }}>
            {actionDialog.type === 'approve' ? '✅ Approve Request' : '❌ Reject Request'}
          </DialogTitle>
          <DialogContent>
            <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2 }}>
              You are <strong style={{ color: '#fff' }}>{actionDialog.type === 'approve' ? 'approving' : 'rejecting'}</strong> the quotation from{' '}
              <strong style={{ color: '#fff' }}>{actionDialog.item.vendor || actionDialog.item.quotationId?.vendor?.name}</strong> for{' '}
              <strong style={{ color: '#10b981' }}>{fmt(actionDialog.item.price || actionDialog.item.quotationId?.totalAmount || 0)}</strong>.
            </Typography>
            <TextField
              label="Remarks (optional)" fullWidth multiline rows={3}
              value={remarks} onChange={(e) => setRemarks(e.target.value)}
              disabled={actionLoading}
              placeholder={actionDialog.type === 'approve' ? 'e.g. Competitive pricing, approved.' : 'e.g. Timeline too long.'}
              sx={{ '& .MuiOutlinedInput-root': { borderRadius: '12px' } }}
            />
          </DialogContent>
          <DialogActions sx={{ p: 2.5, pt: 0 }}>
            <Button onClick={() => setActionDialog(null)} disabled={actionLoading}
              sx={{ color: 'text.secondary', borderRadius: '10px' }}>Cancel</Button>
            <Button onClick={handleAction} variant="contained" disabled={actionLoading}
              sx={{
                borderRadius: '10px', minWidth: 140,
                bgcolor: actionDialog.type === 'approve' ? '#10b981' : '#f43f5e',
                '&:hover': { bgcolor: actionDialog.type === 'approve' ? '#059669' : '#e11d48' },
              }}>
              {actionLoading
                ? <CircularProgress size={18} color="inherit" />
                : `Confirm ${actionDialog.type === 'approve' ? 'Approval' : 'Rejection'}`}
            </Button>
          </DialogActions>
        </>)}
      </Dialog>

      {/* Snackbar */}
      <Snackbar open={snack.open} autoHideDuration={4000}
        onClose={() => setSnack((s) => ({ ...s, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}>
        <Alert severity={snack.severity}
          onClose={() => setSnack((s) => ({ ...s, open: false }))}
          sx={{ borderRadius: '12px' }}>
          {snack.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}
