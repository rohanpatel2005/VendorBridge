import React, { useState, useEffect } from 'react';
import {
  Box, Typography, Paper, Grid, Skeleton, Avatar, Button,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Chip
} from '@mui/material';
import {
  PeopleOutlined, StoreOutlined, DescriptionOutlined,
  ShoppingCartOutlined, ReceiptOutlined, TrendingUp,
  ArrowForward
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import {
  AreaChart, Area, PieChart, Pie, Cell, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip,
  ResponsiveContainer, Legend
} from 'recharts';
import dashboardService from '../../services/dashboardService';

// Fallback mock data when API is unavailable
const fallbackStats = {
  totalUsers: 24,
  totalVendors: 18,
  activeRFQs: 12,
  totalPOs: 45,
  totalInvoicedValue: 2450000,
  spendingTrend: [
    { month: 'Jan', amount: 320000 },
    { month: 'Feb', amount: 480000 },
    { month: 'Mar', amount: 410000 },
    { month: 'Apr', amount: 620000 },
    { month: 'May', amount: 550000 },
    { month: 'Jun', amount: 700000 },
  ],
  approvalDistribution: [
    { name: 'Pending', value: 8, color: '#f59e0b' },
    { name: 'Approved', value: 22, color: '#10b981' },
    { name: 'Rejected', value: 5, color: '#f43f5e' },
  ],
  vendorRatings: [
    { name: 'TechSupply Co', rating: 4.8 },
    { name: 'BuildRight Ltd', rating: 4.5 },
    { name: 'RawMat India', rating: 4.3 },
    { name: 'LogiPro Services', rating: 4.1 },
    { name: 'ElectroVend', rating: 3.9 },
  ],
  recentActivity: [
    { user: 'Rohit S.', action: 'Created RFQ', target: 'Server Hardware Q3', time: '2 min ago' },
    { user: 'Admin', action: 'Approved Quotation', target: 'IT Infra Bundle', time: '15 min ago' },
    { user: 'Priya K.', action: 'Generated PO', target: 'PO-2026-0045', time: '1 hr ago' },
    { user: 'Vendor A', action: 'Submitted Quotation', target: 'Office Furniture', time: '2 hrs ago' },
    { user: 'Manager', action: 'Rejected Quotation', target: 'Chemical Supply', time: '3 hrs ago' },
  ],
};

const fmt = (v) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(v);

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
        <Skeleton variant="text" width={60} height={36} sx={{ bgcolor: 'rgba(255,255,255,0.15)' }} />
      ) : (
        <Typography variant="h4" sx={{
          fontWeight: 800, color: '#fff', fontFamily: "'Outfit', sans-serif",
          lineHeight: 1.1, mb: 0.5,
        }}>
          {value}
        </Typography>
      )}
      <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.75)', fontWeight: 500 }}>
        {label}
      </Typography>
    </Box>
  </Paper>
);

export default function AdminDashboard() {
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

  const kpis = [
    { icon: <PeopleOutlined />, label: 'Total Users', value: s.totalUsers, gradient: '#6366f1 0%, #8b5cf6 100%' },
    { icon: <StoreOutlined />, label: 'Total Vendors', value: s.totalVendors, gradient: '#a855f7 0%, #7c3aed 100%' },
    { icon: <DescriptionOutlined />, label: 'Active RFQs', value: s.activeRFQs, gradient: '#06b6d4 0%, #0891b2 100%' },
    { icon: <ShoppingCartOutlined />, label: 'Total POs', value: s.totalPOs, gradient: '#10b981 0%, #059669 100%' },
    { icon: <ReceiptOutlined />, label: 'Invoiced Value', value: fmt(s.totalInvoicedValue || 0), gradient: '#f59e0b 0%, #d97706 100%' },
  ];

  const spendData = s.spendingTrend || fallbackStats.spendingTrend;
  const approvalData = s.approvalDistribution || fallbackStats.approvalDistribution;
  const vendorData = s.vendorRatings || fallbackStats.vendorRatings;
  const activityData = s.recentActivity || fallbackStats.recentActivity;

  return (
    <Box sx={{ '@keyframes fadeInUp': { from: { opacity: 0, transform: 'translateY(20px)' }, to: { opacity: 1, transform: 'translateY(0)' } } }}>
      {/* Header */}
      <Box sx={{ mb: 4, animation: 'fadeInUp 0.5s ease' }}>
        <Typography variant="h5" sx={{ fontWeight: 700, color: '#fff', fontFamily: "'Outfit', sans-serif" }}>
          Admin Dashboard
        </Typography>
        <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>
          System overview and key performance indicators
        </Typography>
      </Box>

      {/* KPI Cards */}
      <Grid container spacing={2.5} sx={{ mb: 4 }}>
        {kpis.map((kpi, i) => (
          <Grid item xs={6} sm={4} md={2.4} key={i} sx={{ animation: `fadeInUp 0.5s ease ${i * 0.1}s both` }}>
            <KPICard {...kpi} loading={loading} />
          </Grid>
        ))}
      </Grid>

      {/* Charts Section */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        {/* Spending Trend */}
        <Grid item xs={12} md={7}>
          <Paper sx={{
            p: 3, borderRadius: '20px',
            background: 'rgba(17,24,39,0.6)',
            border: '1px solid rgba(255,255,255,0.06)',
            backdropFilter: 'blur(10px)',
            animation: 'fadeInUp 0.6s ease 0.3s both',
          }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
              <Box>
                <Typography variant="h6" sx={{ fontWeight: 700, color: '#fff', fontFamily: "'Outfit', sans-serif" }}>
                  Spending Trend
                </Typography>
                <Typography variant="caption" sx={{ color: '#6b7280' }}>Last 6 months procurement spend</Typography>
              </Box>
              <TrendingUp sx={{ color: '#10b981', fontSize: 20 }} />
            </Box>
            <ResponsiveContainer width="100%" height={280}>
              <AreaChart data={spendData}>
                <defs>
                  <linearGradient id="spendGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="month" stroke="#6b7280" fontSize={12} />
                <YAxis stroke="#6b7280" fontSize={12} tickFormatter={(v) => `₹${v / 1000}K`} />
                <RechartsTooltip
                  contentStyle={{ background: '#1f2937', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12, color: '#fff' }}
                  formatter={(value) => [fmt(value), 'Spend']}
                />
                <Area type="monotone" dataKey="amount" stroke="#6366f1" strokeWidth={2.5} fill="url(#spendGradient)" />
              </AreaChart>
            </ResponsiveContainer>
          </Paper>
        </Grid>

        {/* Approval Distribution */}
        <Grid item xs={12} md={5}>
          <Paper sx={{
            p: 3, borderRadius: '20px',
            background: 'rgba(17,24,39,0.6)',
            border: '1px solid rgba(255,255,255,0.06)',
            backdropFilter: 'blur(10px)',
            animation: 'fadeInUp 0.6s ease 0.4s both',
          }}>
            <Typography variant="h6" sx={{ fontWeight: 700, color: '#fff', fontFamily: "'Outfit', sans-serif", mb: 3 }}>
              Approval Distribution
            </Typography>
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie
                  data={approvalData}
                  cx="50%" cy="50%"
                  innerRadius={70} outerRadius={100}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {approvalData.map((entry, index) => (
                    <Cell key={index} fill={entry.color} />
                  ))}
                </Pie>
                <Legend
                  verticalAlign="bottom"
                  formatter={(value) => <span style={{ color: '#9ca3af', fontSize: '0.82rem' }}>{value}</span>}
                />
                <RechartsTooltip
                  contentStyle={{ background: '#1f2937', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12, color: '#fff' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </Paper>
        </Grid>
      </Grid>

      {/* Vendor Ratings */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} md={5}>
          <Paper sx={{
            p: 3, borderRadius: '20px',
            background: 'rgba(17,24,39,0.6)',
            border: '1px solid rgba(255,255,255,0.06)',
            animation: 'fadeInUp 0.6s ease 0.5s both',
          }}>
            <Typography variant="h6" sx={{ fontWeight: 700, color: '#fff', fontFamily: "'Outfit', sans-serif", mb: 3 }}>
              Top Vendor Ratings
            </Typography>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={vendorData} layout="vertical" margin={{ left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis type="number" domain={[0, 5]} stroke="#6b7280" fontSize={12} />
                <YAxis dataKey="name" type="category" width={110} stroke="#9ca3af" fontSize={11} />
                <RechartsTooltip
                  contentStyle={{ background: '#1f2937', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12, color: '#fff' }}
                />
                <Bar dataKey="rating" fill="#a855f7" radius={[0, 6, 6, 0]} barSize={18} />
              </BarChart>
            </ResponsiveContainer>
          </Paper>
        </Grid>

        {/* Recent Activity */}
        <Grid item xs={12} md={7}>
          <Paper sx={{
            p: 3, borderRadius: '20px',
            background: 'rgba(17,24,39,0.6)',
            border: '1px solid rgba(255,255,255,0.06)',
            animation: 'fadeInUp 0.6s ease 0.55s both',
          }}>
            <Typography variant="h6" sx={{ fontWeight: 700, color: '#fff', fontFamily: "'Outfit', sans-serif", mb: 3 }}>
              Recent Activity
            </Typography>
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow sx={{ '& th': { color: '#6b7280', fontWeight: 600, fontSize: '0.75rem', borderBottom: '1px solid rgba(255,255,255,0.06)' } }}>
                    <TableCell>User</TableCell>
                    <TableCell>Action</TableCell>
                    <TableCell>Target</TableCell>
                    <TableCell>Time</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {activityData.slice(0, 10).map((a, i) => (
                    <TableRow key={i} sx={{ '& td': { borderBottom: '1px solid rgba(255,255,255,0.04)', py: 1.5 } }}>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Avatar sx={{ width: 28, height: 28, bgcolor: '#6366f1', fontSize: '0.7rem', fontWeight: 700 }}>
                            {a.user?.charAt(0)}
                          </Avatar>
                          <Typography variant="body2" sx={{ color: '#d1d5db', fontWeight: 500 }}>{a.user}</Typography>
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Chip label={a.action} size="small" sx={{
                          fontSize: '0.7rem', fontWeight: 600, height: 22,
                          bgcolor: 'rgba(99,102,241,0.1)', color: '#818cf8',
                        }} />
                      </TableCell>
                      <TableCell sx={{ color: '#9ca3af', fontSize: '0.82rem' }}>{a.target}</TableCell>
                      <TableCell sx={{ color: '#6b7280', fontSize: '0.78rem' }}>{a.time}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>
        </Grid>
      </Grid>

      {/* Quick Actions */}
      <Box sx={{ animation: 'fadeInUp 0.6s ease 0.6s both' }}>
        <Typography variant="h6" sx={{ fontWeight: 700, color: '#fff', fontFamily: "'Outfit', sans-serif", mb: 2 }}>
          Quick Actions
        </Typography>
        <Grid container spacing={2}>
          {[
            { label: 'Manage Users', path: '/users', gradient: '#6366f1, #8b5cf6', icon: <PeopleOutlined /> },
            { label: 'Manage Vendors', path: '/vendors', gradient: '#a855f7, #7c3aed', icon: <StoreOutlined /> },
            { label: 'View Reports', path: '/reports', gradient: '#06b6d4, #0891b2', icon: <TrendingUp /> },
          ].map((action, i) => (
            <Grid item xs={12} sm={4} key={i}>
              <Button
                fullWidth
                onClick={() => navigate(action.path)}
                endIcon={<ArrowForward />}
                sx={{
                  py: 2.5, borderRadius: '16px',
                  background: `linear-gradient(135deg, ${action.gradient})`,
                  color: '#fff', fontWeight: 700,
                  fontSize: '0.95rem',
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
