import React, { useState, useEffect, useCallback } from 'react';
import {
  Box, Typography, Button, Paper, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Chip, Avatar, IconButton,
  TextField, InputAdornment, Select, MenuItem, FormControl, InputLabel,
  Dialog, DialogTitle, DialogContent, DialogActions, Grid, Rating,
  Tooltip, Pagination, Skeleton, Alert, Snackbar, CircularProgress
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import SearchIcon from '@mui/icons-material/Search';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import RefreshIcon from '@mui/icons-material/Refresh';
import vendorService from '../services/vendorService';
import useAuth from '../hooks/useAuth';

const CATEGORIES = ['Heavy Machinery', 'IT Infrastructure', 'Raw Materials', 'Logistics', 'Construction', 'Electronics', 'Furniture', 'Chemicals', 'Services'];
const STATUSES = ['Active', 'Inactive', 'Pending'];
const statusColors = { Active: 'success', Inactive: 'error', Pending: 'warning' };
const emptyForm = { name: '', gstNumber: '', email: '', phone: '', address: '', category: '', rating: 3, status: 'Active' };

export default function Vendors() {
  const { user } = useAuth();
  const [vendors, setVendors] = useState([]);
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
  const [editTarget, setEditTarget] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState('');

  // Fetch vendors from the real backend
  const fetchVendors = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, limit: PER_PAGE };
      if (filterStatus !== 'All') params.status = filterStatus;
      if (search.trim()) params.search = search.trim();
      const data = await vendorService.getAll(params);
      setVendors(data.vendors || []);
      setTotal(data.total || 0);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load vendors. Is the backend running?');
    } finally {
      setLoading(false);
    }
  }, [page, filterStatus, search]);

  // Re-fetch whenever filters or page change (debounced for search)
  useEffect(() => {
    const timer = setTimeout(() => fetchVendors(), search ? 400 : 0);
    return () => clearTimeout(timer);
  }, [fetchVendors, search]);

  const showSnack = (message, severity = 'success') => setSnack({ open: true, message, severity });

  const openAdd = () => {
    setForm(emptyForm);
    setEditTarget(null);
    setFormError('');
    setDialogOpen(true);
  };

  const openEdit = (v) => {
    setForm({
      name: v.name, gstNumber: v.gstNumber, email: v.email,
      phone: v.phone, address: v.address, category: v.category,
      rating: v.rating, status: v.status,
    });
    setEditTarget(v._id);
    setFormError('');
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!form.name || !form.gstNumber || !form.email || !form.phone || !form.address || !form.category) {
      setFormError('All fields are required.');
      return;
    }
    setSaving(true);
    setFormError('');
    try {
      if (editTarget) {
        await vendorService.update(editTarget, form);
        showSnack('Vendor updated successfully!');
      } else {
        await vendorService.create(form);
        showSnack('Vendor added successfully!');
      }
      setDialogOpen(false);
      fetchVendors();
    } catch (err) {
      setFormError(err.response?.data?.message || 'An error occurred. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this vendor?')) return;
    try {
      await vendorService.delete(id);
      showSnack('Vendor deleted.', 'info');
      fetchVendors();
    } catch (err) {
      showSnack(err.response?.data?.message || 'Delete failed.', 'error');
    }
  };

  // Stats derived from total counts (approximation from current page)
  const activeCount = vendors.filter(v => v.status === 'Active').length;
  const pendingCount = vendors.filter(v => v.status === 'Pending').length;
  const avgRating = vendors.length ? (vendors.reduce((a, v) => a + (v.rating || 0), 0) / vendors.length).toFixed(1) : '—';

  return (
    <Box>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 4 }}>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 700, color: '#fff', fontFamily: "'Outfit',sans-serif" }}>Vendor Management</Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>Manage and monitor all registered vendors</Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Tooltip title="Refresh">
            <IconButton onClick={fetchVendors} sx={{ color: '#6b7280', '&:hover': { color: '#fff', bgcolor: 'rgba(255,255,255,0.05)' } }}>
              <RefreshIcon />
            </IconButton>
          </Tooltip>
          <Button variant="contained" startIcon={<AddIcon />} onClick={openAdd}
            sx={{ borderRadius: '12px', background: 'linear-gradient(135deg,#6366f1,#4f46e5)', boxShadow: '0 4px 14px rgba(99,102,241,0.35)', py: 1.2 }}>
            Add Vendor
          </Button>
        </Box>
      </Box>

      {/* Stats Row */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        {[
          { label: 'Total Vendors', value: total, color: '#6366f1' },
          { label: 'Active', value: activeCount, color: '#10b981' },
          { label: 'Pending', value: pendingCount, color: '#f59e0b' },
          { label: 'Avg Rating', value: avgRating, color: '#a855f7' },
        ].map((s, i) => (
          <Grid item xs={6} sm={3} key={i}>
            <Paper sx={{ p: 2.5, borderRadius: '16px', background: 'rgba(17,24,39,0.6)', border: '1px solid rgba(255,255,255,0.06)', textAlign: 'center' }}>
              {loading
                ? <Skeleton variant="text" height={40} sx={{ bgcolor: 'rgba(255,255,255,0.05)', mx: 'auto', width: '60%' }} />
                : <Typography variant="h4" sx={{ fontWeight: 800, color: s.color, fontFamily: "'Outfit',sans-serif" }}>{s.value}</Typography>
              }
              <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 500 }}>{s.label}</Typography>
            </Paper>
          </Grid>
        ))}
      </Grid>

      {/* Error Banner */}
      {error && (
        <Alert severity="error" sx={{ mb: 3, borderRadius: '14px' }} action={
          <Button color="inherit" size="small" startIcon={<RefreshIcon />} onClick={fetchVendors}>Retry</Button>
        }>{error}</Alert>
      )}

      {/* Filter Bar */}
      <Box sx={{ display: 'flex', gap: 2, mb: 3, flexWrap: 'wrap' }}>
        <TextField placeholder="Search vendors…" value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} size="small"
          InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon sx={{ color: '#6b7280', fontSize: 18 }} /></InputAdornment> }}
          sx={{ flexGrow: 1, maxWidth: 380, '& .MuiOutlinedInput-root': { borderRadius: '12px', bgcolor: 'rgba(255,255,255,0.03)' } }} />
        <FormControl size="small" sx={{ minWidth: 140 }}>
          <InputLabel>Status</InputLabel>
          <Select value={filterStatus} onChange={e => { setFilterStatus(e.target.value); setPage(1); }} label="Status" sx={{ borderRadius: '12px', bgcolor: 'rgba(255,255,255,0.03)' }}>
            <MenuItem value="All">All</MenuItem>
            {STATUSES.map(s => <MenuItem key={s} value={s}>{s}</MenuItem>)}
          </Select>
        </FormControl>
      </Box>

      {/* Table */}
      <Paper sx={{ borderRadius: '20px', background: 'rgba(17,24,39,0.6)', border: '1px solid rgba(255,255,255,0.06)', overflow: 'hidden' }}>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow sx={{ '& th': { bgcolor: 'rgba(255,255,255,0.02)', color: '#6b7280', fontWeight: 600, fontSize: '0.78rem', borderBottom: '1px solid rgba(255,255,255,0.05)' } }}>
                <TableCell>Vendor</TableCell>
                <TableCell>Category</TableCell>
                <TableCell>GST Number</TableCell>
                <TableCell>Contact</TableCell>
                <TableCell>Rating</TableCell>
                <TableCell>Status</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading
                ? Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    {[40, 80, 110, 160, 90, 60, 70].map((w, j) => (
                      <TableCell key={j}><Skeleton width={w} height={20} sx={{ bgcolor: 'rgba(255,255,255,0.04)', borderRadius: 1 }} /></TableCell>
                    ))}
                  </TableRow>
                ))
                : vendors.length === 0
                  ? <TableRow><TableCell colSpan={7} align="center" sx={{ color: 'text.secondary', py: 6 }}>
                    <Typography variant="body2">No vendors found. Click <strong>Add Vendor</strong> to get started.</Typography>
                  </TableCell></TableRow>
                  : vendors.map(v => (
                    <TableRow key={v._id} sx={{ '&:hover': { bgcolor: 'rgba(255,255,255,0.01)' }, '& td': { borderBottom: '1px solid rgba(255,255,255,0.04)', py: 2 } }}>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                          <Avatar sx={{ bgcolor: '#6366f115', color: '#818cf8', width: 38, height: 38, fontSize: '0.9rem', fontWeight: 700, border: '1px solid rgba(99,102,241,0.2)' }}>
                            {v.name.charAt(0)}
                          </Avatar>
                          <Box>
                            <Typography variant="subtitle2" sx={{ color: '#fff', fontWeight: 600 }}>{v.name}</Typography>
                            <Typography variant="caption" sx={{ color: 'text.secondary' }}>{v.address}</Typography>
                          </Box>
                        </Box>
                      </TableCell>
                      <TableCell><Chip label={v.category} size="small" sx={{ bgcolor: 'rgba(99,102,241,0.1)', color: '#818cf8', fontWeight: 600, fontSize: '0.72rem' }} /></TableCell>
                      <TableCell sx={{ color: 'text.secondary', fontFamily: 'monospace', fontSize: '0.82rem' }}>{v.gstNumber}</TableCell>
                      <TableCell>
                        <Typography variant="caption" sx={{ color: '#d1d5db', display: 'block' }}>{v.email}</Typography>
                        <Typography variant="caption" sx={{ color: 'text.secondary' }}>{v.phone}</Typography>
                      </TableCell>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8 }}>
                          <Rating value={v.rating} readOnly precision={0.1} size="small" sx={{ '& .MuiRating-iconFilled': { color: '#f59e0b' } }} />
                          <Typography variant="caption" sx={{ color: '#f59e0b', fontWeight: 700 }}>{v.rating}</Typography>
                        </Box>
                      </TableCell>
                      <TableCell><Chip label={v.status} size="small" color={statusColors[v.status]} sx={{ fontWeight: 600, fontSize: '0.72rem' }} /></TableCell>
                      <TableCell align="right">
                        <Tooltip title="Edit"><IconButton size="small" onClick={() => openEdit(v)} sx={{ color: '#6b7280', '&:hover': { color: '#6366f1', bgcolor: 'rgba(99,102,241,0.1)' } }}><EditIcon fontSize="small" /></IconButton></Tooltip>
                        {user?.role === 'Admin' && (
                          <Tooltip title="Delete"><IconButton size="small" onClick={() => handleDelete(v._id)} sx={{ color: '#6b7280', '&:hover': { color: '#f43f5e', bgcolor: 'rgba(244,63,94,0.1)' } }}><DeleteIcon fontSize="small" /></IconButton></Tooltip>
                        )}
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

      {/* Add/Edit Dialog */}
      <Dialog open={dialogOpen} onClose={() => !saving && setDialogOpen(false)} maxWidth="sm" fullWidth
        PaperProps={{ sx: { bgcolor: '#111827', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '20px' } }}>
        <DialogTitle sx={{ color: '#fff', fontFamily: "'Outfit',sans-serif", fontWeight: 700 }}>
          {editTarget ? 'Edit Vendor' : 'Add New Vendor'}
        </DialogTitle>
        <DialogContent>
          {formError && <Alert severity="error" sx={{ mb: 2, borderRadius: '10px' }}>{formError}</Alert>}
          <Grid container spacing={2} sx={{ mt: 0.5 }}>
            {[['name', 'Vendor Name', 12], ['gstNumber', 'GST Number', 6], ['email', 'Email Address', 6], ['phone', 'Phone Number', 6], ['address', 'Address / City', 6]].map(([field, label, xs]) => (
              <Grid item xs={xs} key={field}>
                <TextField label={label} fullWidth value={form[field]} onChange={e => setForm(f => ({ ...f, [field]: e.target.value }))} size="small" sx={{ '& .MuiOutlinedInput-root': { borderRadius: '10px' } }} />
              </Grid>
            ))}
            <Grid item xs={6}>
              <FormControl fullWidth size="small">
                <InputLabel>Category</InputLabel>
                <Select value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))} label="Category" sx={{ borderRadius: '10px' }}>
                  {CATEGORIES.map(c => <MenuItem key={c} value={c}>{c}</MenuItem>)}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={6}>
              <FormControl fullWidth size="small">
                <InputLabel>Status</InputLabel>
                <Select value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))} label="Status" sx={{ borderRadius: '10px' }}>
                  {STATUSES.map(s => <MenuItem key={s} value={s}>{s}</MenuItem>)}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12}>
              <Typography variant="caption" sx={{ color: 'text.secondary', mb: 0.5, display: 'block' }}>Vendor Rating</Typography>
              <Rating value={form.rating} onChange={(_, v) => setForm(f => ({ ...f, rating: v }))} precision={0.5} sx={{ '& .MuiRating-iconFilled': { color: '#f59e0b' } }} />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ p: 2.5, pt: 0 }}>
          <Button onClick={() => setDialogOpen(false)} disabled={saving} sx={{ color: 'text.secondary', borderRadius: '10px' }}>Cancel</Button>
          <Button onClick={handleSave} variant="contained" disabled={saving}
            sx={{ borderRadius: '10px', background: 'linear-gradient(135deg,#6366f1,#4f46e5)', minWidth: 120 }}>
            {saving ? <CircularProgress size={18} color="inherit" /> : editTarget ? 'Update Vendor' : 'Add Vendor'}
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
