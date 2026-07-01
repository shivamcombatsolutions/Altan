import PropTypes from 'prop-types';
// @mui
import Box from '@mui/material/Box';
// ----------------------------------------------------------------------

export default function AuthModernCompactLayout({ children }: { children: React.ReactNode }) {
    return (
        <>
            <Box
                component="main"
                sx={{
                    py: 6,
                    display: 'flex',
                    minHeight: '100vh',
                    textAlign: 'center',
                    px: { xs: 2, md: 0 },
                    position: 'relative',
                    alignItems: 'center',
                    justifyContent: 'center',
                    '&:before': {
                        width: 1,
                        height: 1,
                        zIndex: -1,
                        content: "''",
                        opacity: 0.24,
                        position: 'absolute',
                    },
                }}
            >
                {children}
            </Box>
        </>
    );
}

AuthModernCompactLayout.propTypes = {
    children: PropTypes.node,
};
