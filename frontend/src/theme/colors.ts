export const colors = {
  // Primary brand colors from palette
  primary: {
    light: '#7785DA',    // Light purple
    main: '#5767D0',     // Medium blue-purple
    dark: '#4F0DCE',     // Deep purple
  },

  // Neutral colors from palette
  neutral: {
    lightest: '#F2F2F2', // Almost white
    light: '#6E6E6E',    // Light gray
    dark: '#373737',     // Dark gray
  },

  // Semantic colors (derived from palette)
  success: '#5767D0',    // Using medium blue-purple for success
  warning: '#7785DA',    // Using light purple for warning
  error: '#4F0DCE',      // Using deep purple for errors
  info: '#5767D0',       // Using medium blue-purple for info

  // Background colors
  background: {
    primary: '#F2F2F2',  // Light gray background
    secondary: '#6E6E6E', // Medium gray background
    dark: '#373737',      // Dark background
  },

  // Text colors
  text: {
    primary: '#373737',   // Dark gray text
    secondary: '#6E6E6E', // Medium gray text
    inverse: '#F2F2F2',   // Light text on dark backgrounds
  },

  // Button states
  button: {
    primary: '#5767D0',
    primaryHover: '#4F0DCE',
    secondary: '#7785DA',
    secondaryHover: '#5767D0',
    disabled: '#6E6E6E',
  },

  // Border colors
  border: {
    light: '#F2F2F2',
    medium: '#6E6E6E',
    dark: '#373737',
  }
} as const;

export type ColorTheme = typeof colors;
