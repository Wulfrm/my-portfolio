import { prisma } from './prisma'

export interface SiteSettings {
  siteTitle: string
  siteDescription: string
  heroTitle: string
  heroSubtitle: string
  heroImage: string | null
  primaryColor: string
  secondaryColor: string
  accentColor: string
  fontPrimary: string
  fontDisplay: string
  fontMono: string
  borderRadius: string
  spacingScale: string
  animationEnabled: boolean
  darkModeDefault: boolean
  showThemeToggle: boolean
  customCss: string | null
  socialLinks: Record<string, string> | null
  seoTitle: string | null
  seoDescription: string | null
  seoImage: string | null
  faviconUrl: string | null
}

let cachedSettings: SiteSettings | null = null
let cacheTime = 0
const CACHE_DURATION = 60 * 1000 // 1 minute

export async function getSiteSettings(): Promise<SiteSettings> {
  const now = Date.now()
  if (cachedSettings && now - cacheTime < CACHE_DURATION) {
    return cachedSettings
  }

  const settings = await prisma.siteSettings.findFirst()
  if (!settings) {
    // Return defaults if no settings exist
    return getDefaultSettings()
  }

  cachedSettings = {
    siteTitle: settings.siteTitle,
    siteDescription: settings.siteDescription,
    heroTitle: settings.heroTitle,
    heroSubtitle: settings.heroSubtitle,
    heroImage: settings.heroImage,
    primaryColor: settings.primaryColor,
    secondaryColor: settings.secondaryColor,
    accentColor: settings.accentColor,
    fontPrimary: settings.fontPrimary,
    fontDisplay: settings.fontDisplay,
    fontMono: settings.fontMono,
    borderRadius: settings.borderRadius,
    spacingScale: settings.spacingScale,
    animationEnabled: settings.animationEnabled,
    darkModeDefault: settings.darkModeDefault,
    showThemeToggle: settings.showThemeToggle,
    customCss: settings.customCss,
    socialLinks: settings.socialLinks as Record<string, string> | null,
    seoTitle: settings.seoTitle,
    seoDescription: settings.seoDescription,
    seoImage: settings.seoImage,
    faviconUrl: settings.faviconUrl,
  }
  cacheTime = now
  return cachedSettings
}

export function getDefaultSettings(): SiteSettings {
  return {
    siteTitle: 'Portfolio',
    siteDescription: 'Mechanical Engineering Portfolio',
    heroTitle: 'Mechanical Engineer',
    heroSubtitle: 'Designing solutions through engineering excellence',
    heroImage: null,
    primaryColor: '#0033A0',
    secondaryColor: '#FFB81C',
    accentColor: '#0056D2',
    fontPrimary: 'Inter',
    fontDisplay: 'Inter',
    fontMono: 'JetBrains Mono',
    borderRadius: '0.5rem',
    spacingScale: '1',
    animationEnabled: true,
    darkModeDefault: false,
    showThemeToggle: true,
    customCss: null,
    socialLinks: null,
    seoTitle: null,
    seoDescription: null,
    seoImage: null,
    faviconUrl: null,
  }
}

export function clearSettingsCache() {
  cachedSettings = null
  cacheTime = 0
}

export function generateCSSVariables(settings: SiteSettings): string {
  const radiusMap: Record<string, string> = {
    '0': '0',
    '0.25rem': '0.25rem',
    '0.5rem': '0.5rem',
    '0.75rem': '0.75rem',
    '1rem': '1rem',
  }

  const spacingMap: Record<string, string> = {
    '0.5': '0.5',
    '1': '1',
    '1.25': '1.25',
    '1.5': '1.5',
  }

  return `
    :root {
      --primary: ${settings.primaryColor};
      --primary-foreground: #ffffff;
      --secondary: ${settings.secondaryColor};
      --secondary-foreground: #000000;
      --accent: ${settings.accentColor};
      --accent-foreground: #ffffff;
      --background: #ffffff;
      --foreground: #0f172a;
      --border: #e2e8f0;
      --input: #e2e8f0;
      --ring: ${settings.primaryColor};
      --radius: ${radiusMap[settings.borderRadius] || '0.5rem'};
      --spacing-scale: ${spacingMap[settings.spacingScale] || '1'};
      --font-primary: ${settings.fontPrimary}, system-ui, sans-serif;
      --font-display: ${settings.fontDisplay}, system-ui, sans-serif;
      --font-mono: ${settings.fontMono}, monospace;
    }
    .dark {
      --background: #0f172a;
      --foreground: #f8fafc;
      --border: #334155;
      --input: #334155;
    }
    ${settings.customCss || ''}
  `
}