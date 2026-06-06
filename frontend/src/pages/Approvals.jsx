import React, { useState, useEffect, useCallback } from 'react';
import {
  Box, Typography, Paper, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Chip, IconButton, Grid, Tooltip, Button,
  Dialog, DialogTitle, DialogContent, DialogActions, TextField, Divider,
  Skeleton, Alert, Snackbar, CircularProgress
} from '@mui/material';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import CancelOutlinedIcon from '@mui/icons-material/CancelOutlined';
import VisibilityIcon from '@mui/icons-material/Visibility';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import HistoryIcon from '@mui/icons-material/History';
import RefreshIcon from '@mui/icons-material/Refresh';
import PersonIcon from '@mui/icons-material/Person';
import approvalService from '../services/approvalService';
import useAuth from '../hooks/useAuth';

const fmt = (v) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(v);

const statusColors = { Pending: 'warning', Approved: 'success', Rejected: 'error' };

const fmtDate = (d) =>
  d
    ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
    : '—';

export default function Approvals() {
  const { user } = useAuth();
  const [approvals, setApprovals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState('');
  const [snack, setSnack] = useState({ open: false, message: '', severity: 'success' });

  // Dialogs
  const [actionDialog, setActionDialog] = useState(null); // { item, type: 'approve'|'reject' }
  const [remarks, setRemarks] = useState('');
  const [viewItem, setViewItem] = useState(null);

  const showSnack = (message, severity = 'success') =>
    setSnack({ open: true, message, severity });

  // ── Fetch all approvals from DB ──────────────────────────────────────────
  const fetchApprovals = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await approvalService.getAll();
      setApprovals(data.approvals || []);
    } catch (err) {
      console.error('fetchApprovals error:', err);
      setError(
        err.response?.data?.message ||
        err.message ||
        'Failed to load approvals. Is the backend running on port 5000?'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchApprovals();
  }, [fetchApprovals]);

  // ── Approve / Reject ─────────────────────────────────────────────────────
  const handleAction = async () => {
    if (!actionDialog) return;
    setActionLoading(true);
    try {
      // Ensure _id is always a plain string (guards against ObjectId object)
      const id = String(actionDialog.item._id);
      console.log('[Approvals] processAction →', id, actionDialog.type);

      const res = await approvalService.processAction(id, actionDialog.type, remarks);

      console.log('[Approvals] processAction result:', res);
      showSnack(
        res.message ||
        `Request ${actionDialog.type === 'approve' ? 'approved' : 'rejected'} successfully!`
      );
      setActionDialog(null);
      setRemarks('');
      // Patch updated record into local state immediately for instant UI feedback
      setApprovals((prev) =>
        prev.map((a) => (String(a._id) === id ? res.approval : a))
      );
    } catch (err) {
      console.error('[Approvals] processAction error:', err);
      const msg =
        err.response?.data?.message ||
        err.message ||
        'Action failed. Please try again.';
      showSnack(msg, 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const isManager = user?.role === 'Manager';
  const pending = approvals.filter((a) => a.status === 'Pending');
  const processed = approvals.filter((a) => a.status !== 'Pending');

  return (
    <Box>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 4 }}>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 700, color: '#fff', fontFamily: "'Outfit',sans-serif" }}>
            Approval Workflows
          </Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>
            {isManager
              ? 'Review, approve or reject vendor quotation requests — changes are saved permanently'
              : 'View all approval records and their statuses'}
          </Typography>
        </Box>
        <Tooltip title="Refresh">
          <IconButton
            onClick={fetchApprovals}
            disabled={loading}
            sx={{ color: '#6b7280', '&:hover': { color: '#fff', bgcolor: 'rgba(255,255,255,0.05)' } }}
          >
            <RefreshIcon />
          </IconButton>
        </Tooltip>
      </Box>

      {/* Error */}
      {error && (
        <Alert severity="error" sx={{ mb: 3, borderRadius: '14px' }} action={
          <Button size="small" color="inherit" startIcon={<RefreshIcon />} onClick={fetchApprovals}>
            Retry
          </Button>
        }>
          {error}
        </Alert>
      )}

      {/* Stats */}
      <Grid container spacing={2} sx={{ mb: 4 }}>
        {[
          { label: 'Pending Action', value: approvals.filter((a) => a.status === 'Pending').length, color: '#f59e0b' },
          { label: 'Approved', value: approvals.filter((a) => a.status === 'Approved').length, color: '#10b981' },
          { label: 'Rejected', value: approvals.filter((a) => a.status === 'Rejected').length, color: '#f43f5e' },
          { label: 'Total', value: approvals.length, color: '#6366f1' },
        ].map((s, i) => (
          <Grid item xs={6} sm={3} key={i}>
            <Paper sx={{ p: 2.5, borderRadius: '16px', background: 'rgba(17,24,39,0.6)', border: '1px solid rgba(255,255,255,0.06)', textAlign: 'center' }}>
              {loading
                ? <Skeleton height={40} sx={{ bgcolor: 'rgba(255,255,255,0.05)', borderRadius: 1, mx: 'auto', width: '60%' }} />
                : <Typography variant="h4" sx={{ fontWeight: 800, color: s.color, fontFamily: "'Outfit',sans-serif" }}>{s.value}</Typography>
              }
              <Typography variant="caption" sx={{ color: 'text.secondary' }}>{s.label}</Typography>
            </Paper>
          </Grid>
        ))}
      </Grid>

      {/* ── Pending Cards ─────────────────────────────────────────────────── */}
      <Box sx={{ mb: 4 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
          <AccessTimeIcon sx={{ color: '#f59e0b', fontSize: 20 }} />
          <Typography variant="h6" sx={{ color: '#fff', fontWeight: 700, fontFamily: "'Outfit',sans-serif" }}>
            {isManager ? 'Awaiting Your Action' : 'Pending Approvals'}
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
                <Skeleton variant="rectangular" height={160} sx={{ borderRadius: '18px', bgcolor: 'rgba(255,255,255,0.04)' }} />
              </Grid>
            ))}
          </Grid>
        ) : pending.length === 0 ? (
          <Paper sx={{ p: 4, borderRadius: '18px', background: 'rgba(16,185,129,0.06)', border: '1px solid rgba(16,185,129,0.2)', textAlign: 'center' }}>
            <CheckCircleOutlineIcon sx={{ fontSize: 40, color: '#10b981', mb: 1 }} />
            <Typography variant="body1" sx={{ color: '#10b981', fontWeight: 600 }}>All caught up!</Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>
              No pending approvals. Every request has been actioned.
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
                  transition: 'all 0.2s',
                  '&:hover': { borderColor: 'rgba(245,158,11,0.4)', transform: 'translateY(-2px)', boxShadow: '0 8px 30px rgba(245,158,11,0.08)' },
                }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
                    <Chip
                      label={a.quotationRef}
                      size="small"
                      sx={{ bgcolor: 'rgba(99,102,241,0.12)', color: '#818cf8', fontWeight: 700, fontFamily: 'monospace' }}
                    />
                    <Chip label="Pending" size="small" color="warning" sx={{ fontWeight: 600 }} />
                  </Box>

                  <Typography variant="subtitle1" sx={{ color: '#fff', fontWeight: 700, mb: 0.5 }}>
                    {a.rfqId?.title}
                  </Typography>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8, mb: 0.5 }}>
                    <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                      Vendor: <span style={{ color: '#d1d5db', fontWeight: 600 }}>{a.quotationId?.vendor?.name}</span>
                    </Typography>
                  </Box>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8, mb: 2 }}>
                    <PersonIcon sx={{ fontSize: 13, color: '#6b7280' }} />
                    <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                      Requested by <span style={{ color: '#9ca3af', fontWeight: 600 }}>{a.requestedBy?.name}</span>
                      {' · '}{fmtDate(a.createdAt)}
                    </Typography>
                  </Box>

                  <Divider sx={{ borderColor: 'rgba(255,255,255,0.05)', mb: 2 }} />

                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Box>
                      <Typography variant="caption" sx={{ color: '#6b7280' }}>Bid Amount</Typography>
                      <Typography variant="h6" sx={{ color: '#10b981', fontWeight: 800, fontFamily: "'Outfit',sans-serif" }}>
                        {fmt(a.quotationId?.totalAmount)}
                      </Typography>
                    </Box>
                    <Box sx={{ display: 'flex', gap: 1 }}>
                      <Tooltip title="View Details">
                        <IconButton size="small" onClick={() => setViewItem(a)}
                          sx={{ color: '#6b7280', '&:hover': { color: '#06b6d4', bgcolor: 'rgba(6,182,212,0.1)' } }}>
                          <VisibilityIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      {isManager && (
                        <>
                          <Button size="small" variant="contained" startIcon={<CheckCircleOutlineIcon />}
                            onClick={() => { setActionDialog({ item: a, type: 'approve' }); setRemarks(''); }}
                            sx={{ borderRadius: '10px', bgcolor: '#10b981', '&:hover': { bgcolor: '#059669' }, fontSize: '0.78rem', px: 1.5 }}>
                            Approve
                          </Button>
                          <Button size="small" variant="outlined" startIcon={<CancelOutlinedIcon />}
                            onClick={() => { setActionDialog({ item: a, type: 'reject' }); setRemarks(''); }}
                            sx={{ borderRadius: '10px', borderColor: '#f43f5e', color: '#f43f5e', '&:hover': { bgcolor: 'rgba(244,63,94,0.08)' }, fontSize: '0.78rem', px: 1.5 }}>
                            Reject
                          </Button>
                        </>
                      )}
                    </Box>
                  </Box>
                </Paper>
              </Grid>
            ))}
          </Grid>
        )}
      </Box>

      {/* ── Approval History Table ────────────────────────────────────────── */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
        <HistoryIcon sx={{ color: '#6b7280', fontSize: 20 }} />
        <Typography variant="h6" sx={{ color: '#fff', fontWeight: 700, fontFamily: "'Outfit',sans-serif" }}>
          Approval History
        </Typography>
        {!loading && processed.length > 0 && (
          <Chip label={processed.length} size="small" sx={{ bgcolor: 'rgba(99,102,241,0.12)', color: '#818cf8', fontWeight: 700 }} />
        )}
      </Box>

      <Paper sx={{ borderRadius: '20px', background: 'rgba(17,24,39,0.6)', border: '1px solid rgba(255,255,255,0.06)', overflow: 'hidden' }}>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow sx={{ '& th': { bgcolor: 'rgba(255,255,255,0.02)', color: '#6b7280', fontWeight: 600, fontSize: '0.78rem', borderBottom: '1px solid rgba(255,255,255,0.05)' } }}>
                <TableCell>Reference</TableCell>
                <TableCell>RFQ Title</TableCell>
                <TableCell>Vendor</TableCell>
                <TableCell>Amount</TableCell>
                <TableCell>Requested By</TableCell>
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
                    {Array.from({ length: 9 }).map((__, j) => (
                      <TableCell key={j}><Skeleton width={j === 1 ? 180 : 90} height={18} sx={{ bgcolor: 'rgba(255,255,255,0.04)', borderRadius: 1 }} /></TableCell>
                    ))}
                  </TableRow>
                ))
                : processed.length === 0
                  ? (
                    <TableRow>
                      <TableCell colSpan={9} align="center" sx={{ color: 'text.secondary', py: 5 }}>
                        No processed approvals yet.
                      </TableCell>
                    </TableRow>
                  )
                  : processed.map((a) => (
                    <TableRow key={a._id}
                      sx={{ '&:hover': { bgcolor: 'rgba(255,255,255,0.01)' }, '& td': { borderBottom: '1px solid rgba(255,255,255,0.04)', py: 1.8 } }}>
                      <TableCell sx={{ color: '#818cf8', fontFamily: 'monospace', fontWeight: 600, fontSize: '0.83rem' }}>
                        {a.quotationId?._id?.toString().slice(-6)}
                      </TableCell>
                      <TableCell sx={{ color: '#d1d5db', maxWidth: 180 }}>
                        <Typography variant="body2" sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {a.rfqId?.title}
                        </Typography>
                      </TableCell>
                      <TableCell sx={{ color: '#fff', fontWeight: 500, fontSize: '0.83rem' }}>{a.quotationId?.vendor?.name}</TableCell>
                      <TableCell sx={{ color: '#10b981', fontWeight: 700, fontSize: '0.83rem' }}>{fmt(a.quotationId?.totalAmount)}</TableCell>
                      <TableCell sx={{ color: '#9ca3af', fontSize: '0.82rem' }}>{a.requestedBy?.name}</TableCell>
                      <TableCell sx={{ color: '#6b7280', fontSize: '0.78rem', whiteSpace: 'nowrap' }}>
                        {fmtDate(a.createdAt)}
                      </TableCell>
                      <TableCell>
                        <Chip label={a.status} size="small" color={statusColors[a.status]} sx={{ fontWeight: 600, fontSize: '0.72rem' }} />
                      </TableCell>
                      <TableCell sx={{ color: '#9ca3af', fontSize: '0.82rem' }}>
                        {a.approvedBy?.name || '—'}
                      </TableCell>
                      <TableCell sx={{ color: 'text.secondary', maxWidth: 200, fontSize: '0.78rem' }}>
                        <Typography variant="caption" sx={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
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

      {/* ── View Detail Dialog ────────────────────────────────────────────── */}
      <Dialog open={!!viewItem} onClose={() => setViewItem(null)} maxWidth="xs" fullWidth
        PaperProps={{ sx: { bgcolor: '#111827', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '20px' } }}>
        {viewItem && (<>
          <DialogTitle sx={{ color: '#fff', fontFamily: "'Outfit',sans-serif", fontWeight: 700, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            {viewItem.quotationId?._id?.toString().slice(-6)}
            <Chip label={viewItem.status} size="small" color={statusColors[viewItem.status]} sx={{ fontWeight: 600 }} />
          </DialogTitle>
          <DialogContent>
            <Grid container spacing={1.5}>
              <Grid item xs={12}><Typography variant="caption" sx={{ color: '#6b7280' }}>RFQ Title</Typography><Typography sx={{ color: '#fff', fontWeight: 600 }}>{viewItem.rfqId?.title}</Typography></Grid>
              <Grid item xs={6}><Typography variant="caption" sx={{ color: '#6b7280' }}>Vendor</Typography><Typography sx={{ color: '#fff', fontWeight: 600 }}>{viewItem.quotationId?.vendor?.name}</Typography></Grid>
              <Grid item xs={6}><Typography variant="caption" sx={{ color: '#6b7280' }}>Bid Price</Typography><Typography sx={{ color: '#10b981', fontWeight: 700, fontSize: '1rem' }}>{fmt(viewItem.quotationId?.totalAmount)}</Typography></Grid>
              <Grid item xs={6}><Typography variant="caption" sx={{ color: '#6b7280' }}>Requested By</Typography><Typography sx={{ color: '#d1d5db' }}>{viewItem.requestedBy?.name}</Typography></Grid>
              <Grid item xs={6}><Typography variant="caption" sx={{ color: '#6b7280' }}>Date</Typography><Typography sx={{ color: '#d1d5db' }}>{fmtDate(viewItem.createdAt)}</Typography></Grid>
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

      {/* ── Confirm Approve/Reject Dialog ────────────────────────────────── */}
      <Dialog open={!!actionDialog} onClose={() => !actionLoading && setActionDialog(null)} maxWidth="xs" fullWidth
        PaperProps={{ sx: { bgcolor: '#111827', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '20px' } }}>
        {actionDialog && (<>
          <DialogTitle sx={{ color: '#fff', fontFamily: "'Outfit',sans-serif", fontWeight: 700 }}>
            {actionDialog.type === 'approve' ? '✅ Approve Quotation' : '❌ Reject Quotation'}
          </DialogTitle>
          <DialogContent>
            <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2 }}>
              You are <strong style={{ color: '#fff' }}>{actionDialog.type === 'approve' ? 'approving' : 'rejecting'}</strong> the quotation from{' '}
              <strong style={{ color: '#fff' }}>{actionDialog.item.quotationId?.vendor?.name}</strong> for{' '}
              <strong style={{ color: '#10b981' }}>{fmt(actionDialog.item.quotationId?.totalAmount)}</strong>.
              <br />
              <Typography component="span" variant="caption" sx={{ color: '#f59e0b', mt: 0.5, display: 'block' }}>
                ⚠ This action is permanent and will be saved to the database.
              </Typography>
            </Typography>
            <TextField
              label="Remarks (optional)"
              fullWidth multiline rows={3}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              disabled={actionLoading}
              placeholder={actionDialog.type === 'approve' ? 'e.g. Price is competitive, approved for PO generation.' : 'e.g. Delivery timeline is too long.'}
              sx={{ '& .MuiOutlinedInput-root': { borderRadius: '12px' } }}
            />
          </DialogContent>
          <DialogActions sx={{ p: 2.5, pt: 0 }}>
            <Button onClick={() => setActionDialog(null)} disabled={actionLoading} sx={{ color: 'text.secondary', borderRadius: '10px' }}>
              Cancel
            </Button>
            <Button
              onClick={handleAction}
              variant="contained"
              disabled={actionLoading}
              sx={{
                borderRadius: '10px', minWidth: 140,
                bgcolor: actionDialog.type === 'approve' ? '#10b981' : '#f43f5e',
                '&:hover': { bgcolor: actionDialog.type === 'approve' ? '#059669' : '#e11d48' },
              }}
            >
              {actionLoading
                ? <CircularProgress size={18} color="inherit" />
                : `Confirm ${actionDialog.type === 'approve' ? 'Approval' : 'Rejection'}`
              }
            </Button>
          </DialogActions>
        </>)}
      </Dialog>

      {/* Toast */}
      <Snackbar open={snack.open} autoHideDuration={4000} onClose={() => setSnack((s) => ({ ...s, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}>
        <Alert severity={snack.severity} onClose={() => setSnack((s) => ({ ...s, open: false }))} sx={{ borderRadius: '12px' }}>
          {snack.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}
