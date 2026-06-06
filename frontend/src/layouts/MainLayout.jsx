import React, { useState, useEffect, useCallback } from 'react';
import { Outlet, useNavigate, useLocation, Link as RouterLink } from 'react-router-dom';
import {
  Box, Drawer, AppBar, Toolbar, List, ListItem, ListItemButton,
  ListItemIcon, ListItemText, Typography, Avatar, Chip, IconButton,
  Divider, Badge, Tooltip, useMediaQuery, useTheme as useMuiTheme,
  Popover, Button, CircularProgress
} from '@mui/material';
import DashboardOutlinedIcon from '@mui/icons-material/DashboardOutlined';
import PeopleOutlinedIcon from '@mui/icons-material/PeopleOutlined';
import StoreOutlinedIcon from '@mui/icons-material/StoreOutlined';
import BarChartOutlinedIcon from '@mui/icons-material/BarChartOutlined';
import HistoryOutlinedIcon from '@mui/icons-material/HistoryOutlined';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import AssignmentOutlinedIcon from '@mui/icons-material/AssignmentOutlined';
import CompareArrowsOutlinedIcon from '@mui/icons-material/CompareArrowsOutlined';
import ShoppingCartOutlinedIcon from '@mui/icons-material/ShoppingCartOutlined';
import ReceiptOutlinedIcon from '@mui/icons-material/ReceiptOutlined';
import CheckCircleOutlinedIcon from '@mui/icons-material/CheckCircleOutlined';
import TimelineOutlinedIcon from '@mui/icons-material/TimelineOutlined';
import EditNoteOutlinedIcon from '@mui/icons-material/EditNoteOutlined';
import FormatQuoteOutlinedIcon from '@mui/icons-material/FormatQuoteOutlined';
import NotificationsIcon from '@mui/icons-material/Notifications';
import MenuIcon from '@mui/icons-material/Menu';
import LogoutIcon from '@mui/icons-material/Logout';
import HandshakeIcon from '@mui/icons-material/Handshake';
import DoneAllIcon from '@mui/icons-material/DoneAll';
import CircleIcon from '@mui/icons-material/Circle';
import useAuth from '../hooks/useAuth';
import notificationService from '../services/notificationService';

const DRAWER_WIDTH = 260;

// ─── Role-based sidebar navigation configs ───
const sidebarConfigs = {
  Admin: [
    { label: 'Dashboard', icon: <DashboardOutlinedIcon fontSize="small" />, path: '/' },
    { label: 'User Management', icon: <PeopleOutlinedIcon fontSize="small" />, path: '/users' },
    { label: 'Vendor Management', icon: <StoreOutlinedIcon fontSize="small" />, path: '/vendors' },
    { label: 'Reports & Analytics', icon: <BarChartOutlinedIcon fontSize="small" />, path: '/reports' },
    { label: 'Activity Logs', icon: <HistoryOutlinedIcon fontSize="small" />, path: '/activity-logs' },
    { label: 'Settings', icon: <SettingsOutlinedIcon fontSize="small" />, path: '/settings' },
  ],
  'Procurement Officer': [
    { label: 'Dashboard', icon: <DashboardOutlinedIcon fontSize="small" />, path: '/' },
    { label: 'RFQ Management', icon: <DescriptionOutlinedIcon fontSize="small" />, path: '/rfqs' },
    { label: 'Vendor Assignment', icon: <AssignmentOutlinedIcon fontSize="small" />, path: '/vendor-assignment' },
    { label: 'Quotation Comparison', icon: <CompareArrowsOutlinedIcon fontSize="small" />, path: '/quotation-comparison' },
    { label: 'Purchase Orders', icon: <ShoppingCartOutlinedIcon fontSize="small" />, path: '/purchase-orders' },
    { label: 'Invoices', icon: <ReceiptOutlinedIcon fontSize="small" />, path: '/invoices' },
    { label: 'Vendors', icon: <StoreOutlinedIcon fontSize="small" />, path: '/vendors' },
    { label: 'Activity Logs', icon: <HistoryOutlinedIcon fontSize="small" />, path: '/activity-logs' },
  ],
  Manager: [
    { label: 'Dashboard', icon: <DashboardOutlinedIcon fontSize="small" />, path: '/' },
    { label: 'Approvals', icon: <CheckCircleOutlinedIcon fontSize="small" />, path: '/approvals' },
    { label: 'Workflow Monitoring', icon: <TimelineOutlinedIcon fontSize="small" />, path: '/workflow' },
    { label: 'Reports', icon: <BarChartOutlinedIcon fontSize="small" />, path: '/reports' },
    { label: 'Activity Logs', icon: <HistoryOutlinedIcon fontSize="small" />, path: '/activity-logs' },
  ],
  Vendor: [
    { label: 'Dashboard', icon: <DashboardOutlinedIcon fontSize="small" />, path: '/' },
    { label: 'My RFQs', icon: <DescriptionOutlinedIcon fontSize="small" />, path: '/my-rfqs' },
    { label: 'Submit Quotation', icon: <EditNoteOutlinedIcon fontSize="small" />, path: '/submit-quotation' },
    { label: 'My Quotations', icon: <FormatQuoteOutlinedIcon fontSize="small" />, path: '/my-quotations' },
    { label: 'My Purchase Orders', icon: <ShoppingCartOutlinedIcon fontSize="small" />, path: '/my-purchase-orders' },
    { label: 'My Invoices', icon: <ReceiptOutlinedIcon fontSize="small" />, path: '/my-invoices' },
  ],
};

const SidebarContent = ({ location, onNavigate }) => {
  const { user, logout } = useAuth();
  const navItems = sidebarConfigs[user?.role] || sidebarConfigs.Admin;

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Logo */}
      <Box sx={{ px: 3, py: 3, display: 'flex', alignItems: 'center', gap: 1.5 }}>
        <Box sx={{
          p: 1, borderRadius: '12px',
          background: 'linear-gradient(135deg, #6366f1, #a855f7)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          boxShadow: '0 4px 14px rgba(99,102,241,0.4)',
        }}>
          <HandshakeIcon sx={{ color: '#fff', fontSize: 20 }} />
        </Box>
        <Box>
          <Typography sx={{
            fontFamily: "'Outfit', sans-serif", fontWeight: 800, fontSize: '1.1rem',
            background: 'linear-gradient(135deg, #fff, #a855f7)',
            WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
          }}>
            VendorBridge
          </Typography>
          <Typography variant="caption" sx={{ color: 'text.secondary', lineHeight: 1 }}>
            ERP v2.0
          </Typography>
        </Box>
      </Box>

      <Divider sx={{ borderColor: 'rgba(255,255,255,0.06)', mx: 2, mb: 2 }} />

      {/* Role Badge */}
      <Box sx={{ px: 2, mb: 2 }}>
        <Chip
          label={user?.role}
          size="small"
          sx={{
            width: '100%',
            height: 26,
            fontSize: '0.7rem',
            fontWeight: 700,
            letterSpacing: '0.04em',
            background: 'linear-gradient(135deg, rgba(99,102,241,0.15), rgba(168,85,247,0.1))',
            color: '#a78bfa',
            border: '1px solid rgba(99,102,241,0.2)',
          }}
        />
      </Box>

      {/* Navigation */}
      <List sx={{ px: 1.5, flexGrow: 1 }}>
        {navItems.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <ListItem key={item.path} disablePadding sx={{ mb: 0.5 }}>
              <ListItemButton
                component={RouterLink}
                to={item.path}
                onClick={onNavigate}
                sx={{
                  borderRadius: '12px',
                  py: 1.2,
                  px: 2,
                  background: isActive
                    ? 'linear-gradient(135deg, rgba(99,102,241,0.18), rgba(168,85,247,0.1))'
                    : 'transparent',
                  border: isActive ? '1px solid rgba(99,102,241,0.25)' : '1px solid transparent',
                  transition: 'all 0.2s ease',
                  '&:hover': {
                    background: 'rgba(255,255,255,0.04)',
                    border: '1px solid rgba(255,255,255,0.06)',
                  },
                }}
              >
                <ListItemIcon sx={{
                  minWidth: 36,
                  color: isActive ? '#818cf8' : '#6b7280',
                }}>
                  {item.icon}
                </ListItemIcon>
                <ListItemText
                  primary={item.label}
                  primaryTypographyProps={{
                    fontSize: '0.875rem',
                    fontWeight: isActive ? 600 : 400,
                    color: isActive ? '#f3f4f6' : '#9ca3af',
                    fontFamily: "'Inter', sans-serif",
                  }}
                />
                {isActive && (
                  <Box sx={{
                    width: 6, height: 6, borderRadius: '50%',
                    bgcolor: 'primary.main', flexShrink: 0,
                  }} />
                )}
              </ListItemButton>
            </ListItem>
          );
        })}
      </List>

      <Divider sx={{ borderColor: 'rgba(255,255,255,0.06)', mx: 2, mb: 2 }} />

      {/* User Profile Footer */}
      <Box sx={{ px: 2, pb: 3 }}>
        <Box sx={{
          p: 2, borderRadius: '14px',
          background: 'rgba(255,255,255,0.03)',
          border: '1px solid rgba(255,255,255,0.06)',
          display: 'flex', alignItems: 'center', gap: 1.5,
        }}>
          <Avatar sx={{
            bgcolor: 'primary.main', width: 36, height: 36,
            fontSize: '0.875rem', fontWeight: 700, flexShrink: 0,
          }}>
            {user?.name?.charAt(0).toUpperCase()}
          </Avatar>
          <Box sx={{ flexGrow: 1, overflow: 'hidden' }}>
            <Typography variant="subtitle2" noWrap sx={{ color: '#fff', fontWeight: 600, lineHeight: 1.2 }}>
              {user?.name}
            </Typography>
            <Typography variant="caption" noWrap sx={{ color: '#6b7280', display: 'block' }}>
              {user?.email}
            </Typography>
          </Box>
          <Tooltip title="Log Out">
            <IconButton size="small" onClick={logout} sx={{
              color: '#6b7280', flexShrink: 0,
              '&:hover': { color: '#f43f5e', bgcolor: 'rgba(244,63,94,0.08)' },
            }}>
              <LogoutIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Box>
      </Box>
    </Box>
  );
};

const MainLayout = () => {
  const muiTheme = useMuiTheme();
  const isMobile = useMediaQuery(muiTheme.breakpoints.down('md'));
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const { user } = useAuth();

  // ─── Notification state ───
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState([]);
  const [notifAnchor, setNotifAnchor] = useState(null);
  const [notifLoading, setNotifLoading] = useState(false);

  // Fetch unread count
  const fetchUnreadCount = useCallback(async () => {
    try {
      const res = await notificationService.getUnreadCount();
      setUnreadCount(res.data?.count ?? res.data?.unreadCount ?? 0);
    } catch {
      // Silently fail — notifications are non-critical
    }
  }, []);

  // Poll unread count on mount and every 30 seconds
  useEffect(() => {
    fetchUnreadCount();
    const interval = setInterval(fetchUnreadCount, 30000);
    return () => clearInterval(interval);
  }, [fetchUnreadCount]);

  // Fetch full notifications list when popover opens
  const handleOpenNotifications = async (event) => {
    setNotifAnchor(event.currentTarget);
    setNotifLoading(true);
    try {
      const res = await notificationService.getNotifications();
      setNotifications(res.data?.notifications ?? res.data ?? []);
    } catch {
      setNotifications([]);
    } finally {
      setNotifLoading(false);
    }
  };

  const handleCloseNotifications = () => {
    setNotifAnchor(null);
  };

  const handleMarkAsRead = async (id) => {
    try {
      await notificationService.markAsRead(id);
      setNotifications(prev => prev.map(n => n._id === id ? { ...n, read: true } : n));
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch { /* ignore */ }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await notificationService.markAllAsRead();
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
      setUnreadCount(0);
    } catch { /* ignore */ }
  };

  const handleDrawerToggle = () => setMobileOpen(!mobileOpen);
  const handleNavigate = () => { if (isMobile) setMobileOpen(false); };

  const navItems = sidebarConfigs[user?.role] || sidebarConfigs.Admin;
  const currentPage = navItems.find(n => n.path === location.pathname)?.label || 'Dashboard';

  const notifOpen = Boolean(notifAnchor);

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: '#0b0f19' }}>
      {/* Sidebar Navigation Container */}
      <Box component="nav" sx={{ width: { md: DRAWER_WIDTH }, flexShrink: { md: 0 } }}>
        {/* Mobile Drawer */}
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={handleDrawerToggle}
          ModalProps={{ keepMounted: true }}
          sx={{
            display: { xs: 'block', md: 'none' },
            '& .MuiDrawer-paper': {
              width: DRAWER_WIDTH,
              background: '#111827',
              border: 'none',
              borderRight: '1px solid rgba(255,255,255,0.05)',
            },
          }}
        >
          <SidebarContent location={location} onNavigate={handleNavigate} />
        </Drawer>

        {/* Permanent Sidebar (Desktop) */}
        <Drawer
          variant="permanent"
          sx={{
            display: { xs: 'none', md: 'block' },
            '& .MuiDrawer-paper': {
              width: DRAWER_WIDTH,
              background: '#111827',
              border: 'none',
              borderRight: '1px solid rgba(255,255,255,0.05)',
              boxSizing: 'border-box',
            },
          }}
          open
        >
          <SidebarContent location={location} onNavigate={handleNavigate} />
        </Drawer>
      </Box>

      {/* Main Content Area */}
      <Box sx={{
        flexGrow: 1,
        display: 'flex',
        flexDirection: 'column',
        minHeight: '100vh',
        overflow: 'hidden',
        width: { xs: '100%', md: `calc(100% - ${DRAWER_WIDTH}px)` },
      }}>
        {/* Top AppBar */}
        <AppBar
          position="sticky"
          elevation={0}
          sx={{
            background: 'rgba(11,15,25,0.8)',
            backdropFilter: 'blur(12px)',
            borderBottom: '1px solid rgba(255,255,255,0.05)',
            width: '100%',
            ml: 0,
          }}
        >
          <Toolbar sx={{ gap: 2, minHeight: '64px !important' }}>
            <IconButton
              onClick={handleDrawerToggle}
              sx={{ display: { md: 'none' }, color: '#9ca3af' }}
            >
              <MenuIcon />
            </IconButton>
            <Box sx={{ flexGrow: 1 }}>
              <Typography variant="h6" sx={{
                fontFamily: "'Outfit', sans-serif", fontWeight: 700, color: '#fff',
              }}>
                {currentPage}
              </Typography>
              <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                VendorBridge ERP — {new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
              </Typography>
            </Box>
            <Tooltip title="Notifications">
              <IconButton
                onClick={handleOpenNotifications}
                sx={{
                  color: '#9ca3af',
                  '&:hover': { color: '#fff', bgcolor: 'rgba(255,255,255,0.05)' },
                }}
              >
                <Badge
                  badgeContent={unreadCount}
                  color="primary"
                  max={99}
                  sx={{
                    '& .MuiBadge-badge': {
                      background: 'linear-gradient(135deg, #6366f1, #a855f7)',
                      fontWeight: 700,
                      fontSize: '0.7rem',
                    },
                  }}
                >
                  <NotificationsIcon />
                </Badge>
              </IconButton>
            </Tooltip>
          </Toolbar>
        </AppBar>

        {/* Notification Popover */}
        <Popover
          open={notifOpen}
          anchorEl={notifAnchor}
          onClose={handleCloseNotifications}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
          transformOrigin={{ vertical: 'top', horizontal: 'right' }}
          PaperProps={{
            sx: {
              width: 380,
              maxHeight: 480,
              bgcolor: '#111827',
              border: '1px solid rgba(255,255,255,0.08)',
              borderRadius: '16px',
              mt: 1,
              boxShadow: '0 20px 60px rgba(0,0,0,0.5)',
            },
          }}
        >
          <Box sx={{ p: 2.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
            <Typography sx={{ fontWeight: 700, color: '#fff', fontFamily: "'Outfit', sans-serif" }}>
              Notifications
            </Typography>
            {unreadCount > 0 && (
              <Button
                size="small"
                startIcon={<DoneAllIcon sx={{ fontSize: 16 }} />}
                onClick={handleMarkAllAsRead}
                sx={{
                  fontSize: '0.75rem',
                  color: '#818cf8',
                  textTransform: 'none',
                  '&:hover': { bgcolor: 'rgba(99,102,241,0.08)' },
                }}
              >
                Mark all read
              </Button>
            )}
          </Box>
          <Box sx={{ maxHeight: 380, overflowY: 'auto' }}>
            {notifLoading ? (
              <Box sx={{ p: 4, display: 'flex', justifyContent: 'center' }}>
                <CircularProgress size={28} sx={{ color: '#6366f1' }} />
              </Box>
            ) : notifications.length === 0 ? (
              <Box sx={{ p: 4, textAlign: 'center' }}>
                <Typography variant="body2" sx={{ color: '#6b7280' }}>No notifications</Typography>
              </Box>
            ) : (
              notifications.slice(0, 20).map((notif) => (
                <Box
                  key={notif._id}
                  onClick={() => !notif.read && handleMarkAsRead(notif._id)}
                  sx={{
                    px: 2.5, py: 2,
                    cursor: notif.read ? 'default' : 'pointer',
                    borderBottom: '1px solid rgba(255,255,255,0.04)',
                    background: notif.read ? 'transparent' : 'rgba(99,102,241,0.04)',
                    transition: 'background 0.2s',
                    '&:hover': { background: 'rgba(255,255,255,0.03)' },
                    display: 'flex', gap: 1.5, alignItems: 'flex-start',
                  }}
                >
                  {!notif.read && (
                    <CircleIcon sx={{ fontSize: 8, color: '#6366f1', mt: 0.8, flexShrink: 0 }} />
                  )}
                  <Box sx={{ flexGrow: 1 }}>
                    <Typography variant="body2" sx={{ color: '#f3f4f6', fontWeight: notif.read ? 400 : 600, fontSize: '0.85rem' }}>
                      {notif.message || notif.title}
                    </Typography>
                    <Typography variant="caption" sx={{ color: '#6b7280' }}>
                      {notif.createdAt ? new Date(notif.createdAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : ''}
                    </Typography>
                  </Box>
                </Box>
              ))
            )}
          </Box>
        </Popover>

        {/* Page Content */}
        <Box sx={{ flexGrow: 1, overflowY: 'auto', p: { xs: 2, sm: 3, md: 4 } }}>
          <Outlet />
        </Box>
      </Box>
    </Box>
  );
};

export default MainLayout;
