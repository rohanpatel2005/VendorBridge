import React from 'react';
import { Box, Grid, Typography, useTheme, Fade } from '@mui/material';
import HandshakeIcon from '@mui/icons-material/Handshake';

const AuthLayout = ({ children, title, subtitle }) => {
  const theme = useTheme();

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
        overflow: 'hidden',
        background: '#070a13',
        // Ambient radial glowing effect
        '&::before': {
          content: '""',
          position: 'absolute',
          width: '600px',
          height: '600px',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(99, 102, 241, 0.15) 0%, rgba(99, 102, 241, 0) 70%)',
          top: '-150px',
          left: '-150px',
          zIndex: 0,
        },
        '&::after': {
          content: '""',
          position: 'absolute',
          width: '600px',
          height: '600px',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(168, 85, 247, 0.12) 0%, rgba(168, 85, 247, 0) 70%)',
          bottom: '-150px',
          right: '-150px',
          zIndex: 0,
        },
      }}
    >
      <Grid container sx={{ minHeight: '100vh', zIndex: 1 }}>
        {/* Left column: Branding (Hidden on mobile) */}
        <Grid
          item
          xs={false}
          md={6}
          sx={{
            display: { xs: 'none', md: 'flex' },
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'flex-start',
            px: 8,
            position: 'relative',
            background: 'linear-gradient(135deg, rgba(17, 24, 39, 0.8) 0%, rgba(11, 15, 25, 0.95) 100%)',
            borderRight: '1px solid rgba(255, 255, 255, 0.05)',
            '&::after': {
              content: '""',
              position: 'absolute',
              width: '100%',
              height: '100%',
              top: 0,
              left: 0,
              background: 'radial-gradient(circle at 20% 50%, rgba(99, 102, 241, 0.08) 0%, transparent 50%)',
              pointerEvents: 'none',
            }
          }}
        >
          <Fade in={true} timeout={1000}>
            <Box>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
                <Box
                  sx={{
                    mr: 2,
                    p: 1.5,
                    borderRadius: '16px',
                    background: 'linear-gradient(135deg, #6366f1 0%, #a855f7 100%)',
                    boxShadow: '0 8px 24px rgba(99, 102, 241, 0.3)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <HandshakeIcon sx={{ fontSize: 32, color: '#fff' }} />
                </Box>
                <Typography
                  variant="h3"
                  sx={{
                    fontFamily: "'Outfit', sans-serif",
                    fontWeight: 900,
                    letterSpacing: '-0.5px',
                    background: 'linear-gradient(135deg, #fff 30%, #a855f7 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                  }}
                >
                  VendorBridge
                </Typography>
              </Box>

              <Typography variant="h4" sx={{ fontWeight: 700, mb: 2, color: '#fff', lineHeight: 1.25 }}>
                Secure, Smart & Seamless Procurement
              </Typography>
              
              <Typography variant="body1" sx={{ color: 'text.secondary', mb: 4, maxWidth: '480px', fontSize: '1.1rem', lineHeight: 1.6 }}>
                An enterprise-level platform empowering admins, procurement officers, managers, and vendors to collaborate on RFQs, quotation comparisons, invoices, and purchase orders.
              </Typography>

              {/* Decorative list/features */}
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                {[
                  { title: 'Automated RFQ & Bid Management', desc: 'Direct sourcing between procurement and vendors.' },
                  { title: 'Interactive Bid Comparison', desc: 'Side-by-side pricing evaluation and status reports.' },
                  { title: 'MUI Modern Dashboard', desc: 'Premium responsive views configured for all user roles.' }
                ].map((feat, index) => (
                  <Box key={index} sx={{ display: 'flex', gap: 2 }}>
                    <Box 
                      sx={{ 
                        width: '6px', 
                        height: '6px', 
                        borderRadius: '50%', 
                        bgcolor: 'primary.main',
                        mt: '10px'
                      }} 
                    />
                    <Box>
                      <Typography variant="subtitle2" sx={{ color: '#fff', fontWeight: 600 }}>
                        {feat.title}
                      </Typography>
                      <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                        {feat.desc}
                      </Typography>
                    </Box>
                  </Box>
                ))}
              </Box>
            </Box>
          </Fade>
        </Grid>

        {/* Right column: Form Container */}
        <Grid
          item
          xs={12}
          md={6}
          sx={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center',
            p: { xs: 3, sm: 6, md: 8 },
            position: 'relative',
          }}
        >
          {/* Glassmorphic form card */}
          <Fade in={true} timeout={800}>
            <Box
              sx={{
                width: '100%',
                maxWidth: '460px',
                p: { xs: 4, sm: 5 },
                borderRadius: '24px',
                background: 'rgba(17, 24, 39, 0.45)',
                backdropFilter: 'blur(20px)',
                WebkitBackdropFilter: 'blur(20px)',
                border: '1px solid rgba(255, 255, 255, 0.06)',
                boxShadow: '0 20px 40px rgba(0, 0, 0, 0.3)',
                position: 'relative',
                '&::before': {
                  content: '""',
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  right: 0,
                  height: '4px',
                  borderRadius: '24px 24px 0 0',
                  background: 'linear-gradient(90deg, #6366f1, #a855f7)',
                }
              }}
            >
              {/* Responsive logo on mobile */}
              <Box sx={{ display: { xs: 'flex', md: 'none' }, alignItems: 'center', mb: 4, justifyContent: 'center' }}>
                <HandshakeIcon sx={{ mr: 1.5, fontSize: 28, color: 'primary.main' }} />
                <Typography
                  variant="h5"
                  sx={{
                    fontFamily: "'Outfit', sans-serif",
                    fontWeight: 900,
                    background: 'linear-gradient(135deg, #fff 30%, #a855f7 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                  }}
                >
                  VendorBridge
                </Typography>
              </Box>

              <Box sx={{ mb: 4 }}>
                <Typography variant="h4" sx={{ fontWeight: 700, mb: 1, fontFamily: "'Outfit', sans-serif" }}>
                  {title}
                </Typography>
                {subtitle && (
                  <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                    {subtitle}
                  </Typography>
                )}
              </Box>

              {children}
            </Box>
          </Fade>
        </Grid>
      </Grid>
    </Box>
  );
};

export default AuthLayout;
