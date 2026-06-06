import React from 'react';
import { Box, Typography, Button, Paper } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import HomeOutlinedIcon from '@mui/icons-material/HomeOutlined';
import SecurityOutlinedIcon from '@mui/icons-material/SecurityOutlined';

const Unauthorized = () => {
  const navigate = useNavigate();

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        bgcolor: '#0b0f19',
        p: 3,
        position: 'relative',
        overflow: 'hidden',
        '&::before': {
          content: '""',
          position: 'absolute',
          top: '-30%',
          left: '-10%',
          width: '500px',
          height: '500px',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(244,63,94,0.06), transparent 70%)',
          pointerEvents: 'none',
        },
        '&::after': {
          content: '""',
          position: 'absolute',
          bottom: '-20%',
          right: '-10%',
          width: '400px',
          height: '400px',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(99,102,241,0.05), transparent 70%)',
          pointerEvents: 'none',
        },
      }}
    >
      <Paper
        elevation={0}
        sx={{
          p: 6,
          maxWidth: 480,
          textAlign: 'center',
          bgcolor: 'rgba(17,24,39,0.8)',
          backdropFilter: 'blur(24px)',
          border: '1px solid rgba(244,63,94,0.12)',
          borderRadius: '24px',
          position: 'relative',
          overflow: 'hidden',
          '&::before': {
            content: '""',
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: '2px',
            background: 'linear-gradient(90deg, transparent, #f43f5e, transparent)',
          },
        }}
      >
        {/* Shield Icon with animated glow */}
        <Box
          sx={{
            width: 100,
            height: 100,
            borderRadius: '50%',
            background: 'linear-gradient(135deg, rgba(244,63,94,0.12), rgba(244,63,94,0.04))',
            border: '1px solid rgba(244,63,94,0.2)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            mx: 'auto',
            mb: 3.5,
            position: 'relative',
            animation: 'pulse 2s ease-in-out infinite',
            '@keyframes pulse': {
              '0%, 100%': { boxShadow: '0 0 0 0 rgba(244,63,94,0.15)' },
              '50%': { boxShadow: '0 0 0 12px rgba(244,63,94,0)' },
            },
          }}
        >
          <LockOutlinedIcon sx={{ fontSize: 44, color: '#f43f5e' }} />
        </Box>

        {/* Error Code */}
        <Typography
          variant="overline"
          sx={{
            color: '#f43f5e',
            fontWeight: 700,
            letterSpacing: '0.15em',
            fontSize: '0.8rem',
            mb: 1,
            display: 'block',
          }}
        >
          403 — FORBIDDEN
        </Typography>

        <Typography
          variant="h4"
          sx={{
            fontWeight: 800,
            color: '#fff',
            mb: 2,
            fontFamily: "'Outfit', sans-serif",
            lineHeight: 1.2,
          }}
        >
          Access Denied
        </Typography>

        <Typography
          variant="body1"
          sx={{
            color: '#9ca3af',
            mb: 1.5,
            lineHeight: 1.7,
            px: 2,
          }}
        >
          You don't have the required permissions to view this page.
        </Typography>

        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1,
            justifyContent: 'center',
            mb: 4,
            p: 1.5,
            borderRadius: '12px',
            bgcolor: 'rgba(255,255,255,0.02)',
            border: '1px solid rgba(255,255,255,0.04)',
          }}
        >
          <SecurityOutlinedIcon sx={{ fontSize: 16, color: '#6b7280' }} />
          <Typography variant="caption" sx={{ color: '#6b7280' }}>
            If you believe this is an error, contact your administrator.
          </Typography>
        </Box>

        <Button
          variant="contained"
          startIcon={<HomeOutlinedIcon />}
          onClick={() => navigate('/')}
          sx={{
            px: 4,
            py: 1.5,
            borderRadius: '14px',
            textTransform: 'none',
            fontWeight: 600,
            fontSize: '0.95rem',
            background: 'linear-gradient(135deg, #6366f1, #a855f7)',
            boxShadow: '0 4px 20px rgba(99,102,241,0.35)',
            transition: 'all 0.3s ease',
            '&:hover': {
              background: 'linear-gradient(135deg, #4f46e5, #9333ea)',
              transform: 'translateY(-2px)',
              boxShadow: '0 8px 30px rgba(99,102,241,0.4)',
            },
          }}
        >
          Go to Dashboard
        </Button>
      </Paper>
    </Box>
  );
};

export default Unauthorized;
