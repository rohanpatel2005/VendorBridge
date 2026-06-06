import React, { useState, useEffect } from 'react';
import { Box, Typography, Paper, Grid, Skeleton } from '@mui/material';
import {
  TrendingUp, AccessTime, StoreOutlined, CheckCircleOutlined
} from '@mui/icons-material';
import {
  AreaChart, Area, PieChart, Pie, Cell, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip,
  ResponsiveContainer, Legend
} from 'recharts';
import dashboardService from '../../services/dashboardService';

const fmt = (v) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(v);

const fallback = {
  totalSpend: 4850000,
  avgProcessingTime: '4.2 days',
  activeVendors: 18,
  completionRate: '87%',
  monthlySpend: [
    { month: 'Jan', amount: 420000 },
    { month: 'Feb', amount: 580000 },
    { month: 'Mar', amount: 510000 },
    { month: 'Apr', amount: 720000 },
    { month: 'May', amount: 650000 },
    { month: 'Jun', amount: 800000 },
  ],
  topVendors: [
    { name: 'TechSupply Co', value: 1200000 },
    { name: 'BuildRight Ltd', value: 980000 },
    { name: 'RawMat India', value: 750000 },
    { name: 'LogiPro', value: 620000 },
    { name: 'ElectroVend', value: 480000 },
  ],
  rfqStatus: [
    { name: 'Draft', value: 5, color: '#6b7280' },
    { name: 'Open', value: 12, color: '#06b6d4' },
    { name: 'Closed', value: 22, color: '#10b981' },
    { name: 'Cancelled', value: 3, color: '#f43f5e' },
  ],
  pipeline: [
    { stage: 'RFQ Created', count: 42 },
    { stage: 'Vendor Assigned', count: 38 },
    { stage: 'Quotations In', count: 30 },
    { stage: 'PO Generated', count: 24 },
    { stage: 'Completed', count: 18 },
  ],
};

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

export default function Reports() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const data = await dashboardService.getStats();
        setStats(data);
      } catch {
        setStats(fallback);
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  const s = stats || fallback;

  const kpis = [
    { icon: <TrendingUp />, label: 'Total Spend', value: fmt(s.totalSpend || fallback.totalSpend), gradient: '#6366f1 0%, #8b5cf6 100%' },
    { icon: <AccessTime />, label: 'Avg Processing Time', value: s.avgProcessingTime || fallback.avgProcessingTime, gradient: '#06b6d4 0%, #0891b2 100%' },
    { icon: <StoreOutlined />, label: 'Active Vendors', value: s.activeVendors || fallback.activeVendors, gradient: '#a855f7 0%, #7c3aed 100%' },
    { icon: <CheckCircleOutlined />, label: 'Completion Rate', value: s.completionRate || fallback.completionRate, gradient: '#10b981 0%, #059669 100%' },
  ];

  const monthlyData = s.monthlySpend || fallback.monthlySpend;
  const topVendorsData = s.topVendors || fallback.topVendors;
  const rfqStatusData = s.rfqStatus || fallback.rfqStatus;
  const pipelineData = s.pipeline || fallback.pipeline;

  return (
    <Box sx={{ '@keyframes fadeInUp': { from: { opacity: 0, transform: 'translateY(20px)' }, to: { opacity: 1, transform: 'translateY(0)' } } }}>
      {/* Header */}
      <Box sx={{ mb: 4, animation: 'fadeInUp 0.5s ease' }}>
        <Typography variant="h5" sx={{ fontWeight: 700, color: '#fff', fontFamily: "'Outfit', sans-serif" }}>
          Reports & Analytics
        </Typography>
        <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>
          Procurement analytics and performance insights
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

      {/* Charts Row 1 */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} md={7}>
          <Paper sx={{
            p: 3, borderRadius: '20px',
            background: 'rgba(17,24,39,0.6)',
            border: '1px solid rgba(255,255,255,0.06)',
            animation: 'fadeInUp 0.6s ease 0.3s both',
          }}>
            <Typography variant="h6" sx={{ fontWeight: 700, color: '#fff', fontFamily: "'Outfit', sans-serif", mb: 3 }}>
              Monthly Spend Trend
            </Typography>
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={monthlyData}>
                <defs>
                  <linearGradient id="reportSpendGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#a855f7" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#a855f7" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="month" stroke="#6b7280" fontSize={12} />
                <YAxis stroke="#6b7280" fontSize={12} tickFormatter={(v) => `₹${v / 1000}K`} />
                <RechartsTooltip
                  contentStyle={{ background: '#1f2937', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12, color: '#fff' }}
                  formatter={(value) => [fmt(value), 'Spend']}
                />
                <Area type="monotone" dataKey="amount" stroke="#a855f7" strokeWidth={2.5} fill="url(#reportSpendGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </Paper>
        </Grid>

        <Grid item xs={12} md={5}>
          <Paper sx={{
            p: 3, borderRadius: '20px',
            background: 'rgba(17,24,39,0.6)',
            border: '1px solid rgba(255,255,255,0.06)',
            animation: 'fadeInUp 0.6s ease 0.4s both',
          }}>
            <Typography variant="h6" sx={{ fontWeight: 700, color: '#fff', fontFamily: "'Outfit', sans-serif", mb: 3 }}>
              RFQ Status Distribution
            </Typography>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie data={rfqStatusData} cx="50%" cy="50%" innerRadius={65} outerRadius={100} paddingAngle={3} dataKey="value">
                  {rfqStatusData.map((entry, index) => (
                    <Cell key={index} fill={entry.color} />
                  ))}
                </Pie>
                <Legend verticalAlign="bottom" formatter={(value) => <span style={{ color: '#9ca3af', fontSize: '0.82rem' }}>{value}</span>} />
                <RechartsTooltip contentStyle={{ background: '#1f2937', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12, color: '#fff' }} />
              </PieChart>
            </ResponsiveContainer>
          </Paper>
        </Grid>
      </Grid>

      {/* Charts Row 2 */}
      <Grid container spacing={3}>
        <Grid item xs={12} md={6}>
          <Paper sx={{
            p: 3, borderRadius: '20px',
            background: 'rgba(17,24,39,0.6)',
            border: '1px solid rgba(255,255,255,0.06)',
            animation: 'fadeInUp 0.6s ease 0.5s both',
          }}>
            <Typography variant="h6" sx={{ fontWeight: 700, color: '#fff', fontFamily: "'Outfit', sans-serif", mb: 3 }}>
              Top Vendors by Value
            </Typography>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={topVendorsData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="name" stroke="#6b7280" fontSize={11} angle={-25} textAnchor="end" height={60} />
                <YAxis stroke="#6b7280" fontSize={12} tickFormatter={(v) => `₹${v / 1000}K`} />
                <RechartsTooltip
                  contentStyle={{ background: '#1f2937', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12, color: '#fff' }}
                  formatter={(value) => [fmt(value), 'Value']}
                />
                <Bar dataKey="value" fill="#6366f1" radius={[6, 6, 0, 0]} barSize={36} />
              </BarChart>
            </ResponsiveContainer>
          </Paper>
        </Grid>

        <Grid item xs={12} md={6}>
          <Paper sx={{
            p: 3, borderRadius: '20px',
            background: 'rgba(17,24,39,0.6)',
            border: '1px solid rgba(255,255,255,0.06)',
            animation: 'fadeInUp 0.6s ease 0.55s both',
          }}>
            <Typography variant="h6" sx={{ fontWeight: 700, color: '#fff', fontFamily: "'Outfit', sans-serif", mb: 3 }}>
              Procurement Pipeline
            </Typography>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={pipelineData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis type="number" stroke="#6b7280" fontSize={12} />
                <YAxis dataKey="stage" type="category" width={120} stroke="#9ca3af" fontSize={11} />
                <RechartsTooltip contentStyle={{ background: '#1f2937', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12, color: '#fff' }} />
                <Bar dataKey="count" fill="#10b981" radius={[0, 6, 6, 0]} barSize={22} />
              </BarChart>
            </ResponsiveContainer>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
}
