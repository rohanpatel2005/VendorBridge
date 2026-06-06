import React, { useState, useEffect, useCallback } from 'react';
import {
  Box, Typography, Paper, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Chip, Avatar, TextField, InputAdornment,
  Pagination, Skeleton, Select, MenuItem, FormControl, InputLabel,
  Tooltip, IconButton
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import RefreshIcon from '@mui/icons-material/Refresh';
import HistoryOutlinedIcon from '@mui/icons-material/HistoryOutlined';
import activityLogService from '../services/activityLogService';

const actionColors = {
  CREATE: { bg: 'rgba(16,185,129,0.12)', color: '#6ee7b7' },
  UPDATE: { bg: 'rgba(6,182,212,0.12)', color: '#67e8f9' },
  DELETE: { bg: 'rgba(244,63,94,0.12)', color: '#fb7185' },
  LOGIN: { bg: 'rgba(99,102,241,0.12)', color: '#818cf8' },
  LOGOUT: { bg: 'rgba(107,114,128,0.12)', color: '#9ca3af' },
  APPROVE: { bg: 'rgba(16,185,129,0.12)', color: '#6ee7b7' },
  REJECT: { bg: 'rgba(244,63,94,0.12)', color: '#fb7185' },
  SUBMIT: { bg: 'rgba(168,85,247,0.12)', color: '#c084fc' },
  DEFAULT: { bg: 'rgba(99,102,241,0.12)', color: '#818cf8' },
};

export default function ActivityLogs() {
  const [logs, setLogs] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterAction, setFilterAction] = useState('All');
  const [page, setPage] = useState(1);
  const PER_PAGE = 15;

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: PER_PAGE };
      if (filterAction !== 'All') params.action = filterAction;
      if (search.trim()) params.search = search.trim();
      const res = await activityLogService.getActivityLogs(params);
      const data = res.data || res;
      setLogs(data.logs || data.activityLogs || []);
      setTotal(data.total || 0);
    } catch {
      setLogs([]);
    } finally {
      setLoading(false);
    }
  }, [page, filterAction, search]);

  useEffect(() => {
    const timer = setTimeout(() => fetchLogs(), search ? 400 : 0);
    return () => clearTimeout(timer);
  }, [fetchLogs, search]);

  const fmtDate = (d) => d ? new Date(d).toLocaleString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  }) : '—';

  const getActionStyle = (action) => {
    const key = action?.toUpperCase() || 'DEFAULT';
    return actionColors[key] || actionColors.DEFAULT;
  };

  return (
    <Box sx={{ '@keyframes fadeInUp': { from: { opacity: 0, transform: 'translateY(20px)' }, to: { opacity: 1, transform: 'translateY(0)' } } }}>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 4, animation: 'fadeInUp 0.5s ease' }}>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 700, color: '#fff', fontFamily: "'Outfit', sans-serif" }}>Activity Logs</Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>Audit trail of all system activities</Typography>
        </Box>
        <Tooltip title="Refresh">
          <IconButton onClick={fetchLogs} sx={{ color: '#6b7280', '&:hover': { color: '#fff', bgcolor: 'rgba(255,255,255,0.05)' } }}>
            <RefreshIcon />
          </IconButton>
        </Tooltip>
      </Box>

      {/* Filters */}
      <Box sx={{ display: 'flex', gap: 2, mb: 3, flexWrap: 'wrap', animation: 'fadeInUp 0.5s ease 0.1s both' }}>
        <TextField placeholder="Search activity…" value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} size="small"
          InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon sx={{ color: '#6b7280', fontSize: 18 }} /></InputAdornment> }}
          sx={{ flexGrow: 1, maxWidth: 380, '& .MuiOutlinedInput-root': { borderRadius: '12px', bgcolor: 'rgba(255,255,255,0.03)' } }} />
        <FormControl size="small" sx={{ minWidth: 160 }}>
          <InputLabel>Action Type</InputLabel>
          <Select value={filterAction} onChange={e => { setFilterAction(e.target.value); setPage(1); }} label="Action Type" sx={{ borderRadius: '12px', bgcolor: 'rgba(255,255,255,0.03)' }}>
            <MenuItem value="All">All Actions</MenuItem>
            {['CREATE', 'UPDATE', 'DELETE', 'LOGIN', 'LOGOUT', 'APPROVE', 'REJECT', 'SUBMIT'].map(a => (
              <MenuItem key={a} value={a}>{a}</MenuItem>
            ))}
          </Select>
        </FormControl>
      </Box>

      {/* Table */}
      <Paper sx={{
        borderRadius: '20px', background: 'rgba(17,24,39,0.6)',
        border: '1px solid rgba(255,255,255,0.06)', overflow: 'hidden',
        animation: 'fadeInUp 0.5s ease 0.2s both',
      }}>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow sx={{ '& th': { bgcolor: 'rgba(255,255,255,0.02)', color: '#6b7280', fontWeight: 600, fontSize: '0.78rem', borderBottom: '1px solid rgba(255,255,255,0.05)' } }}>
                <TableCell>User</TableCell>
                <TableCell>Action</TableCell>
                <TableCell>Resource</TableCell>
                <TableCell>Details</TableCell>
                <TableCell>IP Address</TableCell>
                <TableCell>Timestamp</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading
                ? Array.from({ length: 8 }).map((_, i) => (
                  <TableRow key={i}>
                    {Array.from({ length: 6 }).map((_, j) => (
                      <TableCell key={j}><Skeleton width={80 + j * 15} sx={{ bgcolor: 'rgba(255,255,255,0.04)' }} /></TableCell>
                    ))}
                  </TableRow>
                ))
                : logs.length === 0
                  ? <TableRow><TableCell colSpan={6} align="center" sx={{ py: 6, color: '#6b7280' }}>
                    <HistoryOutlinedIcon sx={{ fontSize: 40, color: '#374151', mb: 1, display: 'block', mx: 'auto' }} />
                    No activity logs found
                  </TableCell></TableRow>
                  : logs.map((log) => {
                    const style = getActionStyle(log.action);
                    return (
                      <TableRow key={log._id} sx={{ '&:hover': { bgcolor: 'rgba(255,255,255,0.01)' }, '& td': { borderBottom: '1px solid rgba(255,255,255,0.04)', py: 1.8 } }}>
                        <TableCell>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <Avatar sx={{ width: 28, height: 28, bgcolor: 'rgba(99,102,241,0.15)', color: '#818cf8', fontSize: '0.7rem', fontWeight: 700 }}>
                              {log.userName?.charAt(0) || log.user?.name?.charAt(0) || '?'}
                            </Avatar>
                            <Typography variant="body2" sx={{ color: '#d1d5db', fontWeight: 500 }}>
                              {log.userName || log.user?.name || '—'}
                            </Typography>
                          </Box>
                        </TableCell>
                        <TableCell>
                          <Chip label={log.action} size="small" sx={{ fontWeight: 700, fontSize: '0.68rem', bgcolor: style.bg, color: style.color }} />
                        </TableCell>
                        <TableCell sx={{ color: '#d1d5db', fontSize: '0.85rem' }}>{log.resource || log.entity || '—'}</TableCell>
                        <TableCell sx={{ color: '#9ca3af', fontSize: '0.8rem', maxWidth: 200 }}>
                          <Typography variant="caption" noWrap sx={{ display: 'block' }}>{log.details || log.description || '—'}</Typography>
                        </TableCell>
                        <TableCell sx={{ color: '#6b7280', fontFamily: 'monospace', fontSize: '0.8rem' }}>{log.ipAddress || log.ip || '—'}</TableCell>
                        <TableCell sx={{ color: '#6b7280', fontSize: '0.8rem' }}>{fmtDate(log.createdAt || log.timestamp)}</TableCell>
                      </TableRow>
                    );
                  })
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
    </Box>
  );
}
