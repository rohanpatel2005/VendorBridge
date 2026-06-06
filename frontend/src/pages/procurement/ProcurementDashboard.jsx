import React, { useState, useEffect } from 'react';
import {
  Box, Typography, Paper, Grid, Skeleton, Button, Chip,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow
} from '@mui/material';
import {
  DescriptionOutlined, FormatQuoteOutlined, HourglassEmptyOutlined,
  ShoppingCartOutlined, ArrowForward, TrendingUp
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import dashboardService from '../../services/dashboardService';

const fmt = (v) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(v);

const fallbackStats = {
  activeRFQs: 8,
  quotationsReceived: 23,
  pendingApprovals: 5,
  totalPOs: 32,
  recentRFQs: [
    { _id: '1', title: 'Server Hardware Q3', status: 'Open', quantity: 50, deadline: '2026-07-15', assignedVendors: [1, 2, 3] },
    { _id: '2', title: 'Office Furniture Bundle', status: 'Draft', quantity: 200, deadline: '2026-07-20', assignedVendors: [] },
    { _id: '3', title: 'Network Equipment', status: 'Open', quantity: 25, deadline: '2026-06-30', assignedVendors: [1] },
    { _id: '4', title: 'Chemical Supplies', status: 'Closed', quantity: 100, deadline: '2026-06-10', assignedVendors: [1, 2] },
    { _id: '5', title: 'IT Infrastructure', status: 'Open', quantity: 15, deadline: '2026-08-01', assignedVendors: [1, 2, 3, 4] },
  ],
  workflow: [
    { stage: 'RFQ Created', count: 12, color: '#6366f1' },
    { stage: 'Vendors Assigned', count: 8, color: '#a855f7' },
    { stage: 'Quotes Received', count: 6, color: '#06b6d4' },
    { stage: 'PO Generated', count: 4, color: '#10b981' },
    { stage: 'Completed', count: 2, color: '#f59e0b' },
  ],
};

const statusColors = { Open: 'success', Closed: 'error', Draft: 'default' };

const KPICard = ({ icon, label, value, gradient, loading }) => (
  <Paper sx={{
    p: 3, borderRadius: '20px', position: 'relative', overflow: 'hidden',
    background: `linear-gradient(135deg, ${gradient})`,
    border: '1px solid rgba(255,255,255,0.1)',
    transition: 'transform 0.2s ease, box-shadow 0.2s ease',
    '&:hover': { transform: 'translateY(-4px)', boxShadow: '0 12px 40px rgba(0,0,0,0.3)' },
  }}>
    <Box sx={{ position: 'absolute', top: -15, right: -15, opacity: 0.08, fontSize: 100 }}>
      {icon}
    </Box>
    <Box sx={{ position: 'relative', zIndex: 1 }}>
      <Box sx={{
        width: 44, height: 44, borderRadius: '12px', display: 'flex',
        alignItems: 'center', justifyContent: 'center',
        bgcolor: 'rgba(255,255,255,0.15)', mb: 2,
      }}>
        {React.cloneElement(icon, { sx: { color: '#fff', fontSize: 22 } })}
      </Box>
      {loading ? (
        <Skeleton variant="text" width={50} height={36} sx={{ bgcolor: 'rgba(255,255,255,0.15)' }} />
      ) : (
        <Typography variant="h4" sx={{ fontWeight: 800, color: '#fff', fontFamily: "'Outfit', sans-serif", lineHeight: 1.1, mb: 0.5 }}>
          {value}
        </Typography>
      )}
      <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.75)', fontWeight: 500 }}>{label}</Typography>
    </Box>
  </Paper>
);

export default function ProcurementDashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const data = await dashboardService.getStats();
        setStats(data);
      } catch {
        setStats(fallbackStats);
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  const s = stats || fallbackStats;
  const fmtDate = (d) => d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';

  const kpis = [
    { icon: <DescriptionOutlined />, label: 'Active RFQs', value: s.activeRFQs, gradient: '#6366f1 0%, #8b5cf6 100%' },
    { icon: <FormatQuoteOutlined />, label: 'Quotations Received', value: s.quotationsReceived, gradient: '#a855f7 0%, #7c3aed 100%' },
    { icon: <HourglassEmptyOutlined />, label: 'Pending Approvals', value: s.pendingApprovals, gradient: '#f59e0b 0%, #d97706 100%' },
    { icon: <ShoppingCartOutlined />, label: 'Total POs', value: s.totalPOs, gradient: '#10b981 0%, #059669 100%' },
  ];

  const recentRFQs = s.recentRFQs || fallbackStats.recentRFQs;
  const workflow = s.workflow || fallbackStats.workflow;

  return (
    <Box sx={{ '@keyframes fadeInUp': { from: { opacity: 0, transform: 'translateY(20px)' }, to: { opacity: 1, transform: 'translateY(0)' } } }}>
      {/* Header */}
      <Box sx={{ mb: 4, animation: 'fadeInUp 0.5s ease' }}>
        <Typography variant="h5" sx={{ fontWeight: 700, color: '#fff', fontFamily: "'Outfit', sans-serif" }}>
          Procurement Dashboard
        </Typography>
        <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>
          Your procurement workflow at a glance
        </Typography>
      </Box>

      {/* KPI Cards */}
      <Grid container spacing={2.5} sx={{ mb: 4 }}>
        {kpis.map((kpi, i) => (
          <Grid item xs={6} sm={3} key={i} sx={{ animation: `fadeInUp 0.5s ease ${i * 0.1}s both` }}>
            <KPICard {...kpi} loading={loading} />
          </Grid>
        ))}
      </Grid>

      <Grid container spacing={3} sx={{ mb: 4 }}>
        {/* Recent RFQs */}
        <Grid item xs={12} md={7}>
          <Paper sx={{
            p: 3, borderRadius: '20px',
            background: 'rgba(17,24,39,0.6)',
            border: '1px solid rgba(255,255,255,0.06)',
            animation: 'fadeInUp 0.6s ease 0.3s both',
          }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2.5 }}>
              <Typography variant="h6" sx={{ fontWeight: 700, color: '#fff', fontFamily: "'Outfit', sans-serif" }}>
                Recent RFQs
              </Typography>
              <Button size="small" endIcon={<ArrowForward sx={{ fontSize: 14 }} />}
                onClick={() => navigate('/rfqs')}
                sx={{ color: '#818cf8', textTransform: 'none', '&:hover': { bgcolor: 'rgba(99,102,241,0.08)' } }}>
                View All
              </Button>
            </Box>
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow sx={{ '& th': { color: '#6b7280', fontWeight: 600, fontSize: '0.75rem', borderBottom: '1px solid rgba(255,255,255,0.06)' } }}>
                    <TableCell>Title</TableCell>
                    <TableCell>Qty</TableCell>
                    <TableCell>Deadline</TableCell>
                    <TableCell>Vendors</TableCell>
                    <TableCell>Status</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {recentRFQs.slice(0, 5).map((rfq) => (
                    <TableRow key={rfq._id} sx={{ '& td': { borderBottom: '1px solid rgba(255,255,255,0.04)', py: 1.5 } }}>
                      <TableCell sx={{ color: '#f3f4f6', fontWeight: 500, fontSize: '0.85rem' }}>{rfq.title}</TableCell>
                      <TableCell sx={{ color: '#d1d5db' }}>{rfq.quantity}</TableCell>
                      <TableCell sx={{ color: '#9ca3af', fontSize: '0.8rem' }}>{fmtDate(rfq.deadline)}</TableCell>
                      <TableCell sx={{ color: '#d1d5db' }}>{rfq.assignedVendors?.length || 0}</TableCell>
                      <TableCell><Chip label={rfq.status} size="small" color={statusColors[rfq.status]} sx={{ fontWeight: 600, fontSize: '0.7rem' }} /></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>
        </Grid>

        {/* Workflow Status */}
        <Grid item xs={12} md={5}>
          <Paper sx={{
            p: 3, borderRadius: '20px',
            background: 'rgba(17,24,39,0.6)',
            border: '1px solid rgba(255,255,255,0.06)',
            animation: 'fadeInUp 0.6s ease 0.4s both',
          }}>
            <Typography variant="h6" sx={{ fontWeight: 700, color: '#fff', fontFamily: "'Outfit', sans-serif", mb: 3 }}>
              Workflow Status
            </Typography>
            {workflow.map((w, i) => (
              <Box key={i} sx={{ mb: 2.5, '&:last-child': { mb: 0 } }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.8 }}>
                  <Typography variant="body2" sx={{ color: '#d1d5db', fontWeight: 500 }}>{w.stage}</Typography>
                  <Typography variant="body2" sx={{ color: w.color, fontWeight: 700 }}>{w.count}</Typography>
                </Box>
                <Box sx={{
                  height: 6, borderRadius: 3,
                  bgcolor: 'rgba(255,255,255,0.06)',
                  overflow: 'hidden',
                }}>
                  <Box sx={{
                    height: '100%', borderRadius: 3,
                    width: `${(w.count / 15) * 100}%`,
                    bgcolor: w.color,
                    transition: 'width 1s ease',
                  }} />
                </Box>
              </Box>
            ))}
          </Paper>
        </Grid>
      </Grid>

      {/* Quick Actions */}
      <Box sx={{ animation: 'fadeInUp 0.6s ease 0.5s both' }}>
        <Typography variant="h6" sx={{ fontWeight: 700, color: '#fff', fontFamily: "'Outfit', sans-serif", mb: 2 }}>
          Quick Actions
        </Typography>
        <Grid container spacing={2}>
          {[
            { label: 'Create RFQ', path: '/rfqs', gradient: '#6366f1, #8b5cf6', icon: <DescriptionOutlined /> },
            { label: 'Compare Quotations', path: '/quotation-comparison', gradient: '#a855f7, #7c3aed', icon: <FormatQuoteOutlined /> },
            { label: 'Generate PO', path: '/purchase-orders', gradient: '#10b981, #059669', icon: <ShoppingCartOutlined /> },
          ].map((action, i) => (
            <Grid item xs={12} sm={4} key={i}>
              <Button
                fullWidth
                onClick={() => navigate(action.path)}
                endIcon={<ArrowForward />}
                sx={{
                  py: 2.5, borderRadius: '16px',
                  background: `linear-gradient(135deg, ${action.gradient})`,
                  color: '#fff', fontWeight: 700, fontSize: '0.95rem',
                  textTransform: 'none',
                  boxShadow: '0 4px 20px rgba(0,0,0,0.2)',
                  transition: 'all 0.2s ease',
                  '&:hover': { transform: 'translateY(-2px)', boxShadow: '0 8px 30px rgba(0,0,0,0.3)' },
                }}
              >
                <Box sx={{ mr: 1, display: 'flex' }}>{action.icon}</Box>
                {action.label}
              </Button>
            </Grid>
          ))}
        </Grid>
      </Box>
    </Box>
  );
}
