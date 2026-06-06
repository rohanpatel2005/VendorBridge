import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Typography, Button, Paper, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Chip, IconButton, TextField,
  InputAdornment, Select, MenuItem, FormControl, InputLabel,
  Dialog, DialogTitle, DialogContent, DialogActions, Grid, Tooltip,
  Pagination, Skeleton, Alert, Snackbar, CircularProgress, Divider
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import SearchIcon from '@mui/icons-material/Search';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import VisibilityIcon from '@mui/icons-material/Visibility';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import GroupsIcon from '@mui/icons-material/Groups';
import RefreshIcon from '@mui/icons-material/Refresh';
import PublishIcon from '@mui/icons-material/Publish';
import AssignmentIndIcon from '@mui/icons-material/AssignmentInd';
import rfqService from '../services/rfqService';
import useAuth from '../hooks/useAuth';

const statusColors = { Open: 'success', Closed: 'error', Draft: 'default' };
const emptyForm = { title: '', description: '', quantity: '', deadline: '', status: 'Draft' };

export default function RFQs() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [rfqs, setRfqs] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [snack, setSnack] = useState({ open: false, message: '', severity: 'success' });

  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('All');
  const [page, setPage] = useState(1);
  const PER_PAGE = 8;

  const [dialogOpen, setDialogOpen] = useState(false);
  const [viewDialog, setViewDialog] = useState(null);
  const [editTarget, setEditTarget] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState('');

  // Fetch RFQs from the real backend
  const fetchRFQs = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, limit: PER_PAGE };
      if (filterStatus !== 'All') params.status = filterStatus;
      if (search.trim()) params.search = search.trim();
      const data = await rfqService.getAll(params);
      setRfqs(data.rfqs || []);
      setTotal(data.total || 0);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load RFQs. Is the backend running?');
    } finally {
      setLoading(false);
    }
  }, [page, filterStatus, search]);

  useEffect(() => {
    const timer = setTimeout(() => fetchRFQs(), search ? 400 : 0);
    return () => clearTimeout(timer);
  }, [fetchRFQs, search]);

  const showSnack = (message, severity = 'success') => setSnack({ open: true, message, severity });

  const openAdd = () => {
    setForm(emptyForm);
    setEditTarget(null);
    setFormError('');
    setDialogOpen(true);
  };

  const openEdit = (r) => {
    setForm({
      title: r.title,
      description: r.description || '',
      quantity: r.quantity,
      // Format date for input field (yyyy-mm-dd)
      deadline: r.deadline ? new Date(r.deadline).toISOString().split('T')[0] : '',
      status: r.status,
    });
    setEditTarget(r._id);
    setFormError('');
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!form.title || !form.quantity || !form.deadline) {
      setFormError('Title, quantity and deadline are required.');
      return;
    }
    setSaving(true);
    setFormError('');
    try {
      if (editTarget) {
        await rfqService.update(editTarget, form);
        showSnack('RFQ updated successfully!');
      } else {
        await rfqService.create(form);
        showSnack('RFQ created successfully!');
      }
      setDialogOpen(false);
      fetchRFQs();
    } catch (err) {
      setFormError(err.response?.data?.message || 'An error occurred. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this RFQ?')) return;
    try {
      await rfqService.delete(id);
      showSnack('RFQ deleted.', 'info');
      fetchRFQs();
    } catch (err) {
      showSnack(err.response?.data?.message || 'Delete failed.', 'error');
    }
  };

  const fmtDate = (d) => d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
  const isOverdue = (r) => r.deadline && new Date(r.deadline) < new Date() && r.status !== 'Closed';

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 4 }}>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 700, color: '#fff', fontFamily: "'Outfit',sans-serif" }}>Request for Quotations</Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>Create and manage RFQs sent to vendors for bidding</Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Tooltip title="Refresh">
            <IconButton onClick={fetchRFQs} sx={{ color: '#6b7280', '&:hover': { color: '#fff', bgcolor: 'rgba(255,255,255,0.05)' } }}>
              <RefreshIcon />
            </IconButton>
          </Tooltip>
          <Button variant="contained" startIcon={<AddIcon />} onClick={openAdd}
            sx={{ borderRadius: '12px', background: 'linear-gradient(135deg,#a855f7,#9333ea)', boxShadow: '0 4px 14px rgba(168,85,247,0.35)', py: 1.2 }}>
            Create RFQ
          </Button>
        </Box>
      </Box>

      {/* Status Summary */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        {[
          { label: 'Total RFQs', value: total, color: '#6366f1' },
          { label: 'Open', value: rfqs.filter(r => r.status === 'Open').length, color: '#10b981' },
          { label: 'Draft', value: rfqs.filter(r => r.status === 'Draft').length, color: '#9ca3af' },
          { label: 'Closed', value: rfqs.filter(r => r.status === 'Closed').length, color: '#f43f5e' },
        ].map((s, i) => (
          <Grid item xs={6} sm={3} key={i}>
            <Paper sx={{ p: 2.5, borderRadius: '16px', background: 'rgba(17,24,39,0.6)', border: '1px solid rgba(255,255,255,0.06)', textAlign: 'center' }}>
              {loading
                ? <Skeleton variant="text" height={40} sx={{ bgcolor: 'rgba(255,255,255,0.05)', mx: 'auto', width: '60%' }} />
                : <Typography variant="h4" sx={{ fontWeight: 800, color: s.color, fontFamily: "'Outfit',sans-serif" }}>{s.value}</Typography>
              }
              <Typography variant="caption" sx={{ color: 'text.secondary' }}>{s.label}</Typography>
            </Paper>
          </Grid>
        ))}
      </Grid>

      {error && (
        <Alert severity="error" sx={{ mb: 3, borderRadius: '14px' }} action={
          <Button color="inherit" size="small" startIcon={<RefreshIcon />} onClick={fetchRFQs}>Retry</Button>
        }>{error}</Alert>
      )}

      <Box sx={{ display: 'flex', gap: 2, mb: 3, flexWrap: 'wrap' }}>
        <TextField placeholder="Search RFQs…" value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} size="small"
          InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon sx={{ color: '#6b7280', fontSize: 18 }} /></InputAdornment> }}
          sx={{ flexGrow: 1, maxWidth: 380, '& .MuiOutlinedInput-root': { borderRadius: '12px', bgcolor: 'rgba(255,255,255,0.03)' } }} />
        <FormControl size="small" sx={{ minWidth: 140 }}>
          <InputLabel>Status</InputLabel>
          <Select value={filterStatus} onChange={e => { setFilterStatus(e.target.value); setPage(1); }} label="Status" sx={{ borderRadius: '12px', bgcolor: 'rgba(255,255,255,0.03)' }}>
            {['All', 'Draft', 'Open', 'Closed'].map(s => <MenuItem key={s} value={s}>{s}</MenuItem>)}
          </Select>
        </FormControl>
      </Box>

      <Paper sx={{ borderRadius: '20px', background: 'rgba(17,24,39,0.6)', border: '1px solid rgba(255,255,255,0.06)', overflow: 'hidden' }}>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow sx={{ '& th': { bgcolor: 'rgba(255,255,255,0.02)', color: '#6b7280', fontWeight: 600, fontSize: '0.78rem', borderBottom: '1px solid rgba(255,255,255,0.05)' } }}>
                <TableCell>RFQ Title</TableCell>
                <TableCell>Quantity</TableCell>
                <TableCell>Deadline</TableCell>
                <TableCell>Vendors</TableCell>
                <TableCell>Created By</TableCell>
                <TableCell>Status</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading
                ? Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    {[200, 60, 100, 80, 90, 60, 80].map((w, j) => (
                      <TableCell key={j}><Skeleton width={w} height={20} sx={{ bgcolor: 'rgba(255,255,255,0.04)', borderRadius: 1 }} /></TableCell>
                    ))}
                  </TableRow>
                ))
                : rfqs.length === 0
                  ? <TableRow><TableCell colSpan={7} align="center" sx={{ color: 'text.secondary', py: 6 }}>
                    <Typography variant="body2">No RFQs found. Click <strong>Create RFQ</strong> to get started.</Typography>
                  </TableCell></TableRow>
                  : rfqs.map(r => (
                    <TableRow key={r._id} sx={{ '&:hover': { bgcolor: 'rgba(255,255,255,0.01)' }, '& td': { borderBottom: '1px solid rgba(255,255,255,0.04)', py: 2 } }}>
                      <TableCell>
                        <Typography variant="subtitle2" sx={{ color: '#fff', fontWeight: 600 }}>{r.title}</Typography>
                        {r.description && <Typography variant="caption" sx={{ color: 'text.secondary' }}>{r.description.slice(0, 55)}{r.description.length > 55 ? '…' : ''}</Typography>}
                      </TableCell>
                      <TableCell sx={{ color: '#d1d5db', fontWeight: 600 }}>{r.quantity?.toLocaleString()}</TableCell>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8 }}>
                          <CalendarTodayIcon sx={{ fontSize: 13, color: isOverdue(r) ? '#f43f5e' : '#6b7280' }} />
                          <Typography variant="caption" sx={{ color: isOverdue(r) ? '#f43f5e' : '#d1d5db', fontWeight: isOverdue(r) ? 700 : 400 }}>
                            {fmtDate(r.deadline)}{isOverdue(r) && ' ⚠ Overdue'}
                          </Typography>
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8 }}>
                          <GroupsIcon sx={{ fontSize: 15, color: '#6b7280' }} />
                          <Typography variant="caption" sx={{ color: '#d1d5db' }}>{r.assignedVendors?.length || 0} assigned</Typography>
                        </Box>
                      </TableCell>
                      <TableCell sx={{ color: '#d1d5db', fontSize: '0.82rem' }}>{r.createdBy?.name || '—'}</TableCell>
                      <TableCell><Chip label={r.status} size="small" color={statusColors[r.status]} sx={{ fontWeight: 600, fontSize: '0.72rem' }} /></TableCell>
                      <TableCell align="right">
                        <Tooltip title="View"><IconButton size="small" onClick={() => setViewDialog(r)} sx={{ color: '#6b7280', '&:hover': { color: '#06b6d4', bgcolor: 'rgba(6,182,212,0.1)' } }}><VisibilityIcon fontSize="small" /></IconButton></Tooltip>
                        <Tooltip title="Edit"><IconButton size="small" onClick={() => openEdit(r)} sx={{ color: '#6b7280', '&:hover': { color: '#6366f1', bgcolor: 'rgba(99,102,241,0.1)' } }}><EditIcon fontSize="small" /></IconButton></Tooltip>
                        <Tooltip title="Assign Vendors"><IconButton size="small" onClick={() => navigate('/vendor-assignment')} sx={{ color: '#6b7280', '&:hover': { color: '#a855f7', bgcolor: 'rgba(168,85,247,0.1)' } }}><AssignmentIndIcon fontSize="small" /></IconButton></Tooltip>
                        {r.status === 'Draft' && (
                          <Tooltip title="Publish RFQ"><IconButton size="small" onClick={async () => { try { await rfqService.publishRFQ(r._id); setSnack({ open: true, message: 'RFQ published!', severity: 'success' }); fetchRFQs(); } catch (err) { setSnack({ open: true, message: err.response?.data?.message || 'Publish failed', severity: 'error' }); } }} sx={{ color: '#6b7280', '&:hover': { color: '#10b981', bgcolor: 'rgba(16,185,129,0.1)' } }}><PublishIcon fontSize="small" /></IconButton></Tooltip>
                        )}
                        <Tooltip title="Delete"><IconButton size="small" onClick={() => handleDelete(r._id)} sx={{ color: '#6b7280', '&:hover': { color: '#f43f5e', bgcolor: 'rgba(244,63,94,0.1)' } }}><DeleteIcon fontSize="small" /></IconButton></Tooltip>
                      </TableCell>
                    </TableRow>
                  ))
              }
            </TableBody>
          </Table>
        </TableContainer>
        {total > PER_PAGE && (
          <Box sx={{ p: 2, display: 'flex', justifyContent: 'center' }}>
            <Pagination count={Math.ceil(total / PER_PAGE)} page={page} onChange={(_, p) => setPage(p)} color="primary" />
          </Box>
        )}
      </Paper>

      {/* View Dialog */}
      <Dialog open={!!viewDialog} onClose={() => setViewDialog(null)} maxWidth="sm" fullWidth
        PaperProps={{ sx: { bgcolor: '#111827', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '20px' } }}>
        {viewDialog && (<>
          <DialogTitle sx={{ color: '#fff', fontFamily: "'Outfit',sans-serif", fontWeight: 700, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            {viewDialog.title}
            <Chip label={viewDialog.status} size="small" color={statusColors[viewDialog.status]} sx={{ fontWeight: 600 }} />
          </DialogTitle>
          <DialogContent>
            {viewDialog.description && <Typography variant="body2" sx={{ color: 'text.secondary', mb: 3 }}>{viewDialog.description}</Typography>}
            <Divider sx={{ borderColor: 'rgba(255,255,255,0.06)', mb: 2 }} />
            <Grid container spacing={2}>
              <Grid item xs={6}><Typography variant="caption" sx={{ color: '#6b7280' }}>Quantity</Typography><Typography sx={{ color: '#fff', fontWeight: 600 }}>{viewDialog.quantity}</Typography></Grid>
              <Grid item xs={6}><Typography variant="caption" sx={{ color: '#6b7280' }}>Deadline</Typography><Typography sx={{ color: '#fff', fontWeight: 600 }}>{fmtDate(viewDialog.deadline)}</Typography></Grid>
              <Grid item xs={6}><Typography variant="caption" sx={{ color: '#6b7280' }}>Created By</Typography><Typography sx={{ color: '#fff', fontWeight: 600 }}>{viewDialog.createdBy?.name || '—'}</Typography></Grid>
              <Grid item xs={6}><Typography variant="caption" sx={{ color: '#6b7280' }}>Vendors Assigned</Typography><Typography sx={{ color: '#fff', fontWeight: 600 }}>{viewDialog.assignedVendors?.length || 0}</Typography></Grid>
              {viewDialog.productItems?.length > 0 && (
                <Grid item xs={12}>
                  <Typography variant="caption" sx={{ color: '#6b7280', display: 'block', mb: 1 }}>Product Items</Typography>
                  {viewDialog.productItems.map((item, i) => (
                    <Chip key={i} label={`${item.name} (×${item.quantity} ${item.unit})`} size="small"
                      sx={{ mr: 0.5, mb: 0.5, bgcolor: 'rgba(99,102,241,0.1)', color: '#818cf8' }} />
                  ))}
                </Grid>
              )}
            </Grid>
          </DialogContent>
          <DialogActions sx={{ p: 2 }}>
            <Button onClick={() => setViewDialog(null)} sx={{ color: 'text.secondary', borderRadius: '10px' }}>Close</Button>
          </DialogActions>
        </>)}
      </Dialog>

      {/* Create/Edit Dialog */}
      <Dialog open={dialogOpen} onClose={() => !saving && setDialogOpen(false)} maxWidth="sm" fullWidth
        PaperProps={{ sx: { bgcolor: '#111827', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '20px' } }}>
        <DialogTitle sx={{ color: '#fff', fontFamily: "'Outfit',sans-serif", fontWeight: 700 }}>
          {editTarget ? 'Edit RFQ' : 'Create New RFQ'}
        </DialogTitle>
        <DialogContent>
          {formError && <Alert severity="error" sx={{ mb: 2, borderRadius: '10px' }}>{formError}</Alert>}
          <Grid container spacing={2} sx={{ mt: 0.5 }}>
            <Grid item xs={12}>
              <TextField label="RFQ Title" fullWidth value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} size="small" sx={{ '& .MuiOutlinedInput-root': { borderRadius: '10px' } }} />
            </Grid>
            <Grid item xs={12}>
              <TextField label="Description" fullWidth multiline rows={3} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} size="small" sx={{ '& .MuiOutlinedInput-root': { borderRadius: '10px' } }} />
            </Grid>
            <Grid item xs={6}>
              <TextField label="Total Quantity" type="number" fullWidth value={form.quantity} onChange={e => setForm(f => ({ ...f, quantity: e.target.value }))} size="small" sx={{ '& .MuiOutlinedInput-root': { borderRadius: '10px' } }} />
            </Grid>
            <Grid item xs={6}>
              <TextField label="Deadline" type="date" fullWidth value={form.deadline} onChange={e => setForm(f => ({ ...f, deadline: e.target.value }))} size="small" InputLabelProps={{ shrink: true }} sx={{ '& .MuiOutlinedInput-root': { borderRadius: '10px' } }} />
            </Grid>
            <Grid item xs={12}>
              <FormControl fullWidth size="small">
                <InputLabel>Status</InputLabel>
                <Select value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))} label="Status" sx={{ borderRadius: '10px' }}>
                  {['Draft', 'Open', 'Closed'].map(s => <MenuItem key={s} value={s}>{s}</MenuItem>)}
                </Select>
              </FormControl>
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ p: 2.5, pt: 0 }}>
          <Button onClick={() => setDialogOpen(false)} disabled={saving} sx={{ color: 'text.secondary', borderRadius: '10px' }}>Cancel</Button>
          <Button onClick={handleSave} variant="contained" disabled={saving}
            sx={{ borderRadius: '10px', background: 'linear-gradient(135deg,#a855f7,#9333ea)', minWidth: 130 }}>
            {saving ? <CircularProgress size={18} color="inherit" /> : editTarget ? 'Update RFQ' : 'Create RFQ'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Toast Notification */}
      <Snackbar open={snack.open} autoHideDuration={4000} onClose={() => setSnack(s => ({ ...s, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}>
        <Alert severity={snack.severity} onClose={() => setSnack(s => ({ ...s, open: false }))} sx={{ borderRadius: '12px' }}>
          {snack.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}
