import { createTheme } from '@mui/material/styles';

export const muiTheme = createTheme({
  palette: {
    mode: 'dark',
    primary: { main: '#2C3E50' },
    secondary: { main: '#E74C3C' },
    error: { main: '#E74C3C' },
    warning: { main: '#F39C12' },
    info: { main: '#16A085' },
    success: { main: '#27AE60' },
    background: { default: '#1B1B1F', paper: '#26262D' },
    text: { primary: '#E6E6EA', secondary: '#9A9AA8' },
  },
  typography: {
    fontFamily: '"PingFang SC", "Source Han Sans CN", system-ui, sans-serif',
    h1: { fontFamily: '"STKaiti", "KaiTi", serif', color: '#F1C40F' },
    h2: { fontFamily: '"STKaiti", "KaiTi", serif', color: '#F1C40F' },
    h3: { fontFamily: '"STKaiti", "KaiTi", serif', color: '#F1C40F' },
    h4: { fontFamily: '"STKaiti", "KaiTi", serif', color: '#F1C40F' },
    h5: { fontFamily: '"STKaiti", "KaiTi", serif', color: '#F1C40F' },
    h6: { fontFamily: '"STKaiti", "KaiTi", serif', color: '#F1C40F' },
  },
  components: {
    MuiPaper: { styleOverrides: { root: { backgroundImage: 'none' } } },
    MuiButton: { defaultProps: { variant: 'contained' } },
    MuiTooltip: {
      styleOverrides: { tooltip: { backgroundColor: '#1B1B1F', border: '1px solid #3A3A45' } },
    },
  },
});
