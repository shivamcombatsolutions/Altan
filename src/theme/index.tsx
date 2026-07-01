import { useMemo } from 'react';
import CssBaseline from '@mui/material/CssBaseline';
import { createTheme, ThemeProvider as MUIThemeProvider, ThemeOptions, Theme } from '@mui/material/styles';

// system
import { palette } from './palette';
import { shadows } from './shadows';
import { typography } from './typography';
import { customShadows, CustomShadows } from './custom-shadows';

// ----------------------------------------------------------------------

// Module augmentation for MUI
declare module '@mui/material/styles' {
  interface Theme {
    customShadows: CustomShadows;
  }
  interface ThemeOptions {
    customShadows?: CustomShadows;
  }
}

type Props = {
  children: React.ReactNode;
};

export default function ThemeProvider({ children }: Props) {

  // For now using light mode by default, can be connected to context later
  const currentMode = 'light'; 

  const memoizedValue = useMemo(
    () => ({
      palette: palette(currentMode),
      typography,
      shadows: shadows(currentMode),
      customShadows: customShadows(currentMode),
      shape: { borderRadius: 8 },
      components: {
        MuiCssBaseline: {
          styleOverrides: {
            'input[type=number]': {
              MozAppearance: 'textfield',
            },
            'input[type=number]::-webkit-outer-spin-button, input[type=number]::-webkit-inner-spin-button':
              {
                WebkitAppearance: 'none',
                margin: 0,
              },
          },
        },
        MuiTextField: {
          defaultProps: { size: 'small' },
        },
        MuiFormControl: {
          defaultProps: { size: 'small' },
        },
        MuiSelect: {
          defaultProps: { size: 'small' },
        },
        MuiOutlinedInput: {
          defaultProps: { size: 'small' },
        },
        MuiInputBase: {
          styleOverrides: {
            root: {
              fontSize: '0.875rem',
            },
          },
        },
        MuiInputLabel: {
          styleOverrides: {
            root: {
              fontSize: '0.8125rem',
            },
          },
        },
        MuiMenuItem: {
          styleOverrides: {
            root: {
              fontSize: '0.875rem',
            },
          },
        },
      },
    }),
    [currentMode]
  );

  const theme = createTheme(memoizedValue as ThemeOptions);

  return (
    <MUIThemeProvider theme={theme}>
      <CssBaseline />
      {children}
    </MUIThemeProvider>
  );
}
