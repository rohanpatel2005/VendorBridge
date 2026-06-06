import React, { useState, useEffect, useCallback } from 'react';
import {
  Box, Typography, Button, Paper, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Chip, Avatar, IconButton,
  TextField, InputAdornment, Select, MenuItem, FormControl, InputLabel,
  Dialog, DialogTitle, DialogContent, DialogActions, Grid,
  Tooltip, Pagination, Skeleton, Alert, Snackbar, CircularProgress
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import SearchIcon from '@mui/icons-material/Search';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import RefreshIcon from '@mui/icons-material/Refresh';
import PeopleOutlinedIcon from '@mui/icons-material/PeopleOutlined';
import userService from '../../services/userService';

const ROLES = ['Admin', 'Procurement Officer', 'Manager', 'Vendor'];
const roleColors = {
  Admin: { bg: 'rgba(99,102,241,0.12)', color: '#818cf8' },
  'Procurement Officer': { bg: 'rgba(6,182,212,0.12)', color: '#67e8f9' },
  Manager: { bg: 'rgba(245,158,11,0.12)', color: '#fbbf24' },
  Vendor: { bg: 'rgba(16,185,129,0.12)', color: '#6ee7b7' },
};
const statusColors = { Active: 'success', Inactive: 'error', Pending: 'warning' };
const emptyForm = { name: '', email: '', role: 'Vendor', password: '', status: 'Active' };

export default function UserManagement() {
  const [users, setUsers] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [snack, setSnack] = useState({ open: false, message: '', severity: 'success' });

  const [search, setSearch] = useState('');
  const [filterRole, setFilterRole] = useState('All');
  const [page, setPage] = useState(1);
  const PER_PAGE = 8;

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState('');
  const [deleteDialog, setDeleteDialog] = useState(null);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, limit: PER_PAGE };
      if (filterRole !== 'All') params.role = filterRole;
      if (search.trim()) params.search = search.trim();
      const res = await userService.getUsers(params);
      const data = res.data || res;
      setUsers(data.users || []);
      setTotal(data.total || 0);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load users.');
    } finally {
      setLoading(false);
    }
  }, [page, filterRole, search]);

  useEffect(() => {
    const timer = setTimeout(() => fetchUsers(), search ? 400 : 0);
    return () => clearTimeout(timer);
  }, [fetchUsers, search]);

  const showSnack = (message, severity = 'success') => setSnack({ open: true, message, severity });

  const openAdd = () => {
    setForm(emptyForm);
    setEditTarget(null);
    setFormError('');
    setDialogOpen(true);
  };

  const openEdit = (u) => {
    setForm({ name: u.name, email: u.email, role: u.role, password: '', status: u.status || 'Active' });
    setEditTarget(u._id);
    setFormError('');
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!form.name || !form.email || !form.role) {
      setFormError('Name, email, and role are required.');
      return;
    }
    if (!editTarget && !form.password) {
      setFormError('Password is required for new users.');
      return;
    }
    setSaving(true);
    setFormError('');
    try {
      const payload = { ...form };
      if (editTarget && !payload.password) delete payload.password;
      if (editTarget) {
        await userService.updateUser(editTarget, payload);
        showSnack('User updated successfully!');
      } else {
        // Use register endpoint for creating users or a dedicated admin endpoint
        const api = (await import('../../services/api')).default;
        await api.post('/auth/register', payload);
        showSnack('User created successfully!');
      }
      setDialogOpen(false);
      fetchUsers();
    } catch (err) {
      setFormError(err.response?.data?.message || 'An error occurred.');
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteDialog) return;
    try {
      await userService.deleteUser(deleteDialog._id);
      showSnack('User deleted.', 'info');
      setDeleteDialog(null);
      fetchUsers();
    } catch (err) {
      showSnack(err.response?.data?.message || 'Delete failed.', 'error');
      setDeleteDialog(null);
    }
  };

  const fmtDate = (d) => d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';

  return (
    <Box>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 4 }}>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 700, color: '#fff', fontFamily: "'Outfit',sans-serif" }}>User Management</Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>Manage system users and their roles</Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Tooltip title="Refresh">
            <IconButton onClick={fetchUsers} sx={{ color: '#6b7280', '&:hover': { color: '#fff', bgcolor: 'rgba(255,255,255,0.05)' } }}>
              <RefreshIcon />
            </IconButton>
          </Tooltip>
          <Button variant="contained" startIcon={<AddIcon />} onClick={openAdd}
            sx={{ borderRadius: '12px', background: 'linear-gradient(135deg,#6366f1,#4f46e5)', boxShadow: '0 4px 14px rgba(99,102,241,0.35)', py: 1.2 }}>
            Add User
          </Button>
        </Box>
      </Box>

      {/* Stats */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        {[
          { label: 'Total Users', value: total, color: '#6366f1' },
          ...ROLES.map(role => ({
            label: role === 'Procurement Officer' ? 'POs' : `${role}s`,
            value: users.filter(u => u.role === role).length,
            color: roleColors[role].color,
          })),
        ].map((s, i) => (
          <Grid item xs={6} sm={2.4} key={i}>
            <Paper sx={{ p: 2, borderRadius: '16px', background: 'rgba(17,24,39,0.6)', border: '1px solid rgba(255,255,255,0.06)', textAlign: 'center' }}>
              {loading
                ? <Skeleton variant="text" height={36} sx={{ bgcolor: 'rgba(255,255,255,0.05)', mx: 'auto', width: '50%' }} />
                : <Typography variant="h5" sx={{ fontWeight: 800, color: s.color, fontFamily: "'Outfit',sans-serif" }}>{s.value}</Typography>
              }
              <Typography variant="caption" sx={{ color: 'text.secondary' }}>{s.label}</Typography>
            </Paper>
          </Grid>
        ))}
      </Grid>

      {error && (
        <Alert severity="error" sx={{ mb: 3, borderRadius: '14px' }} action={
          <Button color="inherit" size="small" startIcon={<RefreshIcon />} onClick={fetchUsers}>Retry</Button>
        }>{error}</Alert>
      )}

      {/* Filters */}
      <Box sx={{ display: 'flex', gap: 2, mb: 3, flexWrap: 'wrap' }}>
        <TextField placeholder="Search users…" value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} size="small"
          InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon sx={{ color: '#6b7280', fontSize: 18 }} /></InputAdornment> }}
          sx={{ flexGrow: 1, maxWidth: 380, '& .MuiOutlinedInput-root': { borderRadius: '12px', bgcolor: 'rgba(255,255,255,0.03)' } }} />
        <FormControl size="small" sx={{ minWidth: 180 }}>
          <InputLabel>Role</InputLabel>
          <Select value={filterRole} onChange={e => { setFilterRole(e.target.value); setPage(1); }} label="Role" sx={{ borderRadius: '12px', bgcolor: 'rgba(255,255,255,0.03)' }}>
            <MenuItem value="All">All Roles</MenuItem>
            {ROLES.map(r => <MenuItem key={r} value={r}>{r}</MenuItem>)}
          </Select>
        </FormControl>
      </Box>

      {/* Table */}
      <Paper sx={{ borderRadius: '20px', background: 'rgba(17,24,39,0.6)', border: '1px solid rgba(255,255,255,0.06)', overflow: 'hidden' }}>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow sx={{ '& th': { bgcolor: 'rgba(255,255,255,0.02)', color: '#6b7280', fontWeight: 600, fontSize: '0.78rem', borderBottom: '1px solid rgba(255,255,255,0.05)' } }}>
                <TableCell>User</TableCell>
                <TableCell>Email</TableCell>
                <TableCell>Role</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Joined</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading
                ? Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    {[180, 160, 100, 70, 90, 80].map((w, j) => (
                      <TableCell key={j}><Skeleton width={w} height={20} sx={{ bgcolor: 'rgba(255,255,255,0.04)', borderRadius: 1 }} /></TableCell>
                    ))}
                  </TableRow>
                ))
                : users.length === 0
                  ? <TableRow><TableCell colSpan={6} align="center" sx={{ color: 'text.secondary', py: 6 }}>
                    <PeopleOutlinedIcon sx={{ fontSize: 40, color: '#374151', mb: 1 }} />
                    <Typography variant="body2">No users found.</Typography>
                  </TableCell></TableRow>
                  : users.map(u => (
                    <TableRow key={u._id} sx={{ '&:hover': { bgcolor: 'rgba(255,255,255,0.01)' }, '& td': { borderBottom: '1px solid rgba(255,255,255,0.04)', py: 2 } }}>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                          <Avatar sx={{
                            width: 36, height: 36, fontSize: '0.85rem', fontWeight: 700,
                            bgcolor: roleColors[u.role]?.bg || 'rgba(99,102,241,0.12)',
                            color: roleColors[u.role]?.color || '#818cf8',
                            border: `1px solid ${roleColors[u.role]?.color || '#818cf8'}30`,
                          }}>
                            {u.name?.charAt(0).toUpperCase()}
                          </Avatar>
                          <Typography variant="subtitle2" sx={{ color: '#fff', fontWeight: 600 }}>{u.name}</Typography>
                        </Box>
                      </TableCell>
                      <TableCell sx={{ color: '#9ca3af', fontSize: '0.85rem' }}>{u.email}</TableCell>
                      <TableCell>
                        <Chip label={u.role} size="small" sx={{
                          fontWeight: 600, fontSize: '0.72rem',
                          bgcolor: roleColors[u.role]?.bg, color: roleColors[u.role]?.color,
                        }} />
                      </TableCell>
                      <TableCell>
                        <Chip label={u.status || 'Active'} size="small" color={statusColors[u.status] || 'success'} sx={{ fontWeight: 600, fontSize: '0.72rem' }} />
                      </TableCell>
                      <TableCell sx={{ color: '#6b7280', fontSize: '0.82rem' }}>{fmtDate(u.createdAt)}</TableCell>
                      <TableCell align="right">
                        <Tooltip title="Edit"><IconButton size="small" onClick={() => openEdit(u)} sx={{ color: '#6b7280', '&:hover': { color: '#6366f1', bgcolor: 'rgba(99,102,241,0.1)' } }}><EditIcon fontSize="small" /></IconButton></Tooltip>
                        <Tooltip title="Delete"><IconButton size="small" onClick={() => setDeleteDialog(u)} sx={{ color: '#6b7280', '&:hover': { color: '#f43f5e', bgcolor: 'rgba(244,63,94,0.1)' } }}><DeleteIcon fontSize="small" /></IconButton></Tooltip>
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
          {editTarget ? 'Edit User' : 'Add New User'}
        </DialogTitle>
        <DialogContent>
          {formError && <Alert severity="error" sx={{ mb: 2, borderRadius: '10px' }}>{formError}</Alert>}
          <Grid container spacing={2} sx={{ mt: 0.5 }}>
            <Grid item xs={12}>
              <TextField label="Full Name" fullWidth value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} size="small"
                sx={{ '& .MuiOutlinedInput-root': { borderRadius: '10px' } }} />
            </Grid>
            <Grid item xs={12}>
              <TextField label="Email Address" fullWidth value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} size="small"
                sx={{ '& .MuiOutlinedInput-root': { borderRadius: '10px' } }} />
            </Grid>
            <Grid item xs={6}>
              <FormControl fullWidth size="small">
                <InputLabel>Role</InputLabel>
                <Select value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value }))} label="Role" sx={{ borderRadius: '10px' }}>
                  {ROLES.map(r => <MenuItem key={r} value={r}>{r}</MenuItem>)}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={6}>
              <TextField label={editTarget ? 'New Password (optional)' : 'Password'} type="password" fullWidth
                value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} size="small"
                sx={{ '& .MuiOutlinedInput-root': { borderRadius: '10px' } }} />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ p: 2.5, pt: 0 }}>
          <Button onClick={() => setDialogOpen(false)} disabled={saving} sx={{ color: 'text.secondary', borderRadius: '10px' }}>Cancel</Button>
          <Button onClick={handleSave} variant="contained" disabled={saving}
            sx={{ borderRadius: '10px', background: 'linear-gradient(135deg,#6366f1,#4f46e5)', minWidth: 120 }}>
            {saving ? <CircularProgress size={18} color="inherit" /> : editTarget ? 'Update User' : 'Create User'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={!!deleteDialog} onClose={() => setDeleteDialog(null)} maxWidth="xs" fullWidth
        PaperProps={{ sx: { bgcolor: '#111827', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '20px' } }}>
        <DialogTitle sx={{ color: '#fff', fontFamily: "'Outfit',sans-serif", fontWeight: 700 }}>Delete User</DialogTitle>
        <DialogContent>
          <Typography variant="body2" sx={{ color: '#9ca3af' }}>
            Are you sure you want to delete <strong style={{ color: '#fff' }}>{deleteDialog?.name}</strong>? This action cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ p: 2.5, pt: 0 }}>
          <Button onClick={() => setDeleteDialog(null)} sx={{ color: 'text.secondary', borderRadius: '10px' }}>Cancel</Button>
          <Button onClick={confirmDelete} variant="contained" color="error" sx={{ borderRadius: '10px' }}>Delete</Button>
        </DialogActions>
      </Dialog>

      {/* Toast */}
      <Snackbar open={snack.open} autoHideDuration={4000} onClose={() => setSnack(s => ({ ...s, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}>
        <Alert severity={snack.severity} onClose={() => setSnack(s => ({ ...s, open: false }))} sx={{ borderRadius: '12px' }}>
          {snack.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}
