import { ThemeConfig } from '../types';

export const DEFAULT_THEME: ThemeConfig = {
  mode: 'monochrome', // Black and White Default Theme
  primaryColor: '#000000', // Pure Black
  accentColor: '#171717', // Neutral Dark Charcoal
  borderColor: '#000000', // Sharp Black Line
  bgOpacity: 0.98,
  blurStrength: 8,
  borderRadius: 12,
  fontFamily: 'sans',
  baseFontSize: 14,
  headingScale: 1.25,
  buttonPadding: 'normal',
  borderWidth: 1,
  glowIntensity: 0.1,
  shadowStyle: 'crisp-2d',
  motionSpeed: 'smooth',

  // Background Image Default Configuration
  backgroundImage: null,
  bgImageOpacity: 0.3,
  bgImageBlur: 0,
  bgImageOverlay: 'none',
  bgImageSize: 'cover',
};

export const COLOR_PRESETS = [
  { name: 'Monochrome Stark (Default)', primary: '#000000', accent: '#171717', border: '#000000' },
  { name: 'Inverted White Pure', primary: '#ffffff', accent: '#f5f5f5', border: '#e5e5e5' },
  { name: 'Obsidian Steel', primary: '#09090b', accent: '#27272a', border: '#3f3f46' },
  { name: 'Brutalist Contrast', primary: '#000000', accent: '#262626', border: '#000000' },
  { name: 'Titanium Minimal', primary: '#18181b', accent: '#3f3f46', border: '#52525b' },
  { name: 'Midnight Graphite', primary: '#0f172a', accent: '#1e293b', border: '#334155' },
];

export const BACKGROUND_PRESETS = [
  {
    id: 'wireframe-grid',
    name: '2026 Wireframe Mesh',
    url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=1200&auto=format&fit=crop',
    thumb: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=300&auto=format&fit=crop',
  },
  {
    id: 'studio-grain',
    name: 'Minimalist Studio Grain',
    url: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?q=80&w=1200&auto=format&fit=crop',
    thumb: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?q=80&w=300&auto=format&fit=crop',
  },
  {
    id: 'black-quartz',
    name: 'Black Quartz Monolith',
    url: 'https://images.unsplash.com/photo-1550684848-fac1c5b4e853?q=80&w=1200&auto=format&fit=crop',
    thumb: 'https://images.unsplash.com/photo-1550684848-fac1c5b4e853?q=80&w=300&auto=format&fit=crop',
  },
  {
    id: 'cyber-grid',
    name: 'Monochrome Cyber Grid',
    url: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?q=80&w=1200&auto=format&fit=crop',
    thumb: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?q=80&w=300&auto=format&fit=crop',
  },
  {
    id: 'fluid-ink',
    name: 'Abstract Monochrome Ink',
    url: 'https://images.unsplash.com/photo-1541701494587-cb58502866ab?q=80&w=1200&auto=format&fit=crop',
    thumb: 'https://images.unsplash.com/photo-1541701494587-cb58502866ab?q=80&w=300&auto=format&fit=crop',
  },
  {
    id: 'architectural',
    name: 'Brutalist Geometry',
    url: 'https://images.unsplash.com/photo-1513694203232-719a280e022f?q=80&w=1200&auto=format&fit=crop',
    thumb: 'https://images.unsplash.com/photo-1513694203232-719a280e022f?q=80&w=300&auto=format&fit=crop',
  },
];

export function applyThemeToDOM(config: ThemeConfig) {
  const root = document.documentElement;

  // Primary colors & border custom properties
  root.style.setProperty('--primary-color', config.primaryColor || '#000000');
  root.style.setProperty('--accent-color', config.accentColor || '#171717');
  root.style.setProperty('--theme-border-color', config.borderColor || '#000000');
  root.style.setProperty('--border-radius', `${config.borderRadius ?? 12}px`);
  root.style.setProperty('--blur-strength', `${config.blurStrength ?? 8}px`);
  root.style.setProperty('--base-font-size', `${config.baseFontSize ?? 14}px`);
  root.style.setProperty('--border-width', `${config.borderWidth ?? 1}px`);

  // Font family
  let fontStack = 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  if (config.fontFamily === 'display') {
    fontStack = '"Plus Jakarta Sans", "Outfit", "SF Pro Display", system-ui, sans-serif';
  } else if (config.fontFamily === 'mono') {
    fontStack = '"JetBrains Mono", "Fira Code", "Courier New", monospace';
  } else if (config.fontFamily === 'serif') {
    fontStack = '"Playfair Display", Georgia, serif';
  } else if (config.fontFamily === 'syne') {
    fontStack = '"Syne", "Space Grotesk", sans-serif';
  }
  root.style.setProperty('--font-family', fontStack);

  // Button sizes
  let buttonPx = '1rem';
  let buttonPy = '0.5rem';
  if (config.buttonPadding === 'compact') {
    buttonPx = '0.75rem';
    buttonPy = '0.375rem';
  } else if (config.buttonPadding === 'spacious') {
    buttonPx = '1.25rem';
    buttonPy = '0.75rem';
  } else if (config.buttonPadding === 'touch') {
    buttonPx = '1.5rem';
    buttonPy = '1rem';
  }
  root.style.setProperty('--button-px', buttonPx);
  root.style.setProperty('--button-py', buttonPy);

  // Theme mode body background classes
  document.body.classList.remove('monochrome-mode', 'light', 'dark', 'oled-mode', 'cyber-mode');
  if (config.mode === 'monochrome') {
    document.body.classList.add('monochrome-mode');
  } else if (config.mode === 'light') {
    document.body.classList.add('light');
  } else if (config.mode === 'oled') {
    document.body.classList.add('dark', 'oled-mode');
  } else if (config.mode === 'cyber') {
    document.body.classList.add('dark', 'cyber-mode');
  } else {
    document.body.classList.add('dark');
  }
}
