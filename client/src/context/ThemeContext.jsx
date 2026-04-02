import React, { createContext, useContext, useState, useEffect } from 'react';

const ThemeContext = createContext();

export const themes = {
  blue: {
    primary: '#3b82f6',
    hover: '#2563eb',
    light: 'rgba(59,130,246,0.1)',
    sidebar: '#0f172a'
  },
  indigo: {
    primary: '#6366f1',
    hover: '#4f46e5',
    light: 'rgba(99,102,241,0.1)',
    sidebar: '#1e1b4b'
  },
  purple: {
    primary: '#8b5cf6',
    hover: '#7c3aed',
    light: 'rgba(139,92,246,0.1)',
    sidebar: '#2e1065'
  },
  pink: {
    primary: '#ec4899',
    hover: '#db2777',
    light: 'rgba(236,72,153,0.1)',
    sidebar: '#500724'
  },
  red: {
    primary: '#ef4444',
    hover: '#dc2626',
    light: 'rgba(239,68,68,0.1)',
    sidebar: '#450a0a'
  },
  orange: {
    primary: '#f97316',
    hover: '#ea580c',
    light: 'rgba(249,115,22,0.1)',
    sidebar: '#431407'
  },
  amber: {
    primary: '#f59e0b',
    hover: '#d97706',
    light: 'rgba(245,158,11,0.1)',
    sidebar: '#451a03'
  },
  emerald: {
    primary: '#10b981',
    hover: '#059669',
    light: 'rgba(16,185,129,0.1)',
    sidebar: '#064e3b'
  },
  teal: {
    primary: '#14b8a6',
    hover: '#0d9488',
    light: 'rgba(20,184,166,0.1)',
    sidebar: '#134e4a'
  },
  cyan: {
    primary: '#06b6d4',
    hover: '#0891b2',
    light: 'rgba(6,182,212,0.1)',
    sidebar: '#164e63'
  },
  rose: {
    primary: '#f43f5e',
    hover: '#e11d48',
    light: 'rgba(244,63,94,0.1)',
    sidebar: '#4c0519'
  },
  violet: {
    primary: '#7c3aed',
    hover: '#6d28d9',
    light: 'rgba(124,58,237,0.1)',
    sidebar: '#2e1065'
  }
};

export const ThemeProvider = ({ children }) => {
  const [currentTheme, setCurrentTheme] = useState(localStorage.getItem('crm-theme') || 'blue');

  useEffect(() => {
    const theme = themes[currentTheme] || themes.blue;
    const root = document.documentElement;
    
    root.style.setProperty('--accent', theme.primary);
    root.style.setProperty('--accent-hover', theme.hover);
    root.style.setProperty('--accent-light', theme.light);
    root.style.setProperty('--sidebar-bg', theme.sidebar);
    
    localStorage.setItem('crm-theme', currentTheme);
  }, [currentTheme]);

  return (
    <ThemeContext.Provider value={{ currentTheme, setCurrentTheme, themes }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);
