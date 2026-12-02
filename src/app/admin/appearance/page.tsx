'use client'

import { useEffect, useState } from 'react'
import { Palette, Type, Layout, Eye, Save, Loader2, RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { toast } from '@/components/ui/use-toast'
import { cn } from '@/lib/utils'
import { getSiteSettingsPublic } from '@/lib/data'

interface Settings {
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

const defaultSettings: Settings = {
  siteTitle: 'Portfolio',
  siteDescription: '',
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
  socialLinks: { github: '', linkedin: '', email: '' },
  seoTitle: null,
  seoDescription: null,
  seoImage: null,
  faviconUrl: null,
}

const fontOptions = [
  { value: 'Inter', label: 'Inter' },
  { value: 'Roboto', label: 'Roboto' },
  { value: 'Open Sans', label: 'Open Sans' },
  { value: 'Poppins', label: 'Poppins' },
  { value: 'DM Sans', label: 'DM Sans' },
  { value: 'Plus Jakarta Sans', label: 'Plus Jakarta Sans' },
  { value: 'Space Grotesk', label: 'Space Grotesk' },
  { value: 'IBM Plex Sans', label: 'IBM Plex Sans' },
]

const radiusOptions = [
  { value: '0', label: 'None (0)' },
  { value: '0.25rem', label: 'Small (4px)' },
  { value: '0.5rem', label: 'Medium (8px)' },
  { value: '0.75rem', label: 'Large (12px)' },
  { value: '1rem', label: 'Extra Large (16px)' },
]

const spacingOptions = [
  { value: '0.5', label: 'Compact (0.5x)' },
  { value: '1', label: 'Normal (1x)' },
  { value: '1.25', label: 'Relaxed (1.25x)' },
  { value: '1.5', label: 'Spacious (1.5x)' },
]

export default function AppearancePage() {
  const [settings, setSettings] = useState<Settings>(defaultSettings)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [activeTab, setActiveTab] = useState('colors')
  const [previewMode, setPreviewMode] = useState<'light' | 'dark'>('light')

  useEffect(() => {
    getSiteSettingsPublic().then((data) => {
      setSettings((prev) => ({ ...prev, ...data }))
      setLoading(false)
    })
  }, [])

  const handleChange = (key: keyof Settings, value: unknown) => {
    setSettings((prev) => ({ ...prev, [key]: value }))
  }

  const handleColorChange = (key: 'primaryColor' | 'secondaryColor' | 'accentColor', value: string) => {
    handleChange(key, value)
    // Update CSS variables in real-time for preview
    document.documentElement.style.setProperty(
      `--${key.replace('Color', '').toLowerCase()}`,
      value
    )
  }

  const handleSocialChange = (key: string, value: string) => {
    handleChange('socialLinks', { ...settings.socialLinks, [key]: value })
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      const res = await fetch('/api/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      })
      if (res.ok) {
        toast({ title: 'Success', description: 'Appearance settings saved' })
      } else {
        toast({ title: 'Error', description: 'Failed to save settings', variant: 'destructive' })
      }
    } catch {
      toast({ title: 'Error', description: 'Failed to save settings', variant: 'destructive' })
    } finally {
      setSaving(false)
    }
  }

  const handleReset = () => {
    setSettings(defaultSettings)
    toast({ title: 'Reset', description: 'Settings reset to defaults' })
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold">Appearance</h1>
          <p className="text-muted-foreground">Customize the look and feel of your portfolio</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleReset}>
            <RotateCcw className="mr-2 h-4 w-4" /> Reset
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="mr-2 h-4 w-4" />
                Save Changes
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Live Preview */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Eye className="h-5 w-5" /> Live Preview
          </CardTitle>
          <div className="flex gap-2">
            <Button
              variant={previewMode === 'light' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setPreviewMode('light')}
            >
              ☀ Light
            </Button>
            <Button
              variant={previewMode === 'dark' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setPreviewMode('dark')}
            >
              🌙 Dark
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div
            className={cn('p-6 rounded-lg border transition-colors', previewMode === 'dark' ? 'dark' : '')}
            style={{
              '--primary': settings.primaryColor,
              '--secondary': settings.secondaryColor,
              '--accent': settings.accentColor,
              '--radius': settings.borderRadius,
            } as React.CSSProperties}
          >
            <div className="space-y-4 max-w-md">
              <div className="flex items-center gap-3">
                <div
                  className="h-10 w-10 rounded-lg flex items-center justify-center text-white font-bold"
                  style={{ backgroundColor: settings.primaryColor }}
                >
                  {settings.siteTitle.charAt(0)}
                </div>
                <div>
                  <p className="font-semibold">{settings.siteTitle}</p>
                  <p className="text-sm text-muted-foreground">{settings.heroSubtitle}</p>
                </div>
              </div>
              <Button style={{ backgroundColor: settings.primaryColor }}>Primary Button</Button>
              <Button variant="outline" style={{ borderColor: settings.primaryColor, color: settings.primaryColor }}>
                Outline Button
              </Button>
              <Button variant="secondary" style={{ backgroundColor: settings.secondaryColor }}>
                Secondary Button
              </Button>
              <div className="flex gap-2">
                <span className="px-2 py-1 rounded text-xs font-medium" style={{ backgroundColor: settings.primaryColor + '20', color: settings.primaryColor }}>Tag</span>
                <span className="px-2 py-1 rounded text-xs font-medium" style={{ backgroundColor: settings.secondaryColor + '20', color: settings.secondaryColor }}>Tag</span>
                <span className="px-2 py-1 rounded text-xs font-medium" style={{ backgroundColor: settings.accentColor + '20', color: settings.accentColor }}>Tag</span>
              </div>
              <div className="rounded border p-4" style={{ borderColor: 'hsl(var(--border))', backgroundColor: 'hsl(var(--card))' }}>
                <p className="text-sm text-muted-foreground">Card with radius: {settings.borderRadius}</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Settings Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="colors"><Palette className="mr-2 h-4 w-4" /> Colors</TabsTrigger>
          <TabsTrigger value="typography"><Type className="mr-2 h-4 w-4" /> Typography</TabsTrigger>
          <TabsTrigger value="layout"><Layout className="mr-2 h-4 w-4" /> Layout</TabsTrigger>
          <TabsTrigger value="content"><PenTool className="mr-2 h-4 w-4" /> Content</TabsTrigger>
        </TabsList>

        {/* Colors Tab */}
        <TabsContent value="colors" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Color Palette</CardTitle>
              <CardDescription>Primary, secondary, and accent colors used throughout the site</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Primary Color</Label>
                <div className="flex items-center gap-4">
                  <Input
                    type="color"
                    value={settings.primaryColor}
                    onChange={(e) => handleColorChange('primaryColor', e.target.value)}
                    className="h-10 w-16 rounded border"
                  />
                  <Input
                    value={settings.primaryColor}
                    onChange={(e) => handleColorChange('primaryColor', e.target.value)}
                    className="flex-1 max-w-xs"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Secondary Color</Label>
                <div className="flex items-center gap-4">
                  <Input
                    type="color"
                    value={settings.secondaryColor}
                    onChange={(e) => handleColorChange('secondaryColor', e.target.value)}
                    className="h-10 w-16 rounded border"
                  />
                  <Input
                    value={settings.secondaryColor}
                    onChange={(e) => handleColorChange('secondaryColor', e.target.value)}
                    className="flex-1 max-w-xs"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Accent Color</Label>
                <div className="flex items-center gap-4">
                  <Input
                    type="color"
                    value={settings.accentColor}
                    onChange={(e) => handleColorChange('accentColor', e.target.value)}
                    className="h-10 w-16 rounded border"
                  />
                  <Input
                    value={settings.accentColor}
                    onChange={(e) => handleColorChange('accentColor', e.target.value)}
                    className="flex-1 max-w-xs"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* QUT Color Presets */}
          <Card>
            <CardHeader>
              <CardTitle>QUT Color Presets</CardTitle>
              <CardDescription>Quick apply Queensland University of Technology brand colors</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {[
                  { name: 'QUT Blue', primary: '#0033A0', secondary: '#FFB81C', accent: '#0056D2' },
                  { name: 'QUT Dark', primary: '#00267A', secondary: '#E6A400', accent: '#0040B0' },
                  { name: 'QUT Light', primary: '#0056D2', secondary: '#FFCC4D', accent: '#0078FF' },
                ].map((preset) => (
                  <Button
                    key={preset.name}
                    variant="outline"
                    onClick={() => {
                      handleColorChange('primaryColor', preset.primary)
                      handleColorChange('secondaryColor', preset.secondary)
                      handleColorChange('accentColor', preset.accent)
                    }}
                  >
                    {preset.name}
                  </Button>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Typography Tab */}
        <TabsContent value="typography" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Font Families</CardTitle>
              <CardDescription>Choose fonts for different text elements</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Primary Font (Body Text)</Label>
                <Select
                  value={settings.fontPrimary}
                  onValueChange={(v) => handleChange('fontPrimary', v)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select font" />
                  </SelectTrigger>
                  <SelectContent>
                    {fontOptions.map((f) => (
                      <SelectItem key={f.value} value={f.value}>
                        {f.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Display Font (Headings)</Label>
                <Select
                  value={settings.fontDisplay}
                  onValueChange={(v) => handleChange('fontDisplay', v)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select font" />
                  </SelectTrigger>
                  <SelectContent>
                    {fontOptions.map((f) => (
                      <SelectItem key={f.value} value={f.value}>
                        {f.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Monospace Font (Code)</Label>
                <Select
                  value={settings.fontMono}
                  onValueChange={(v) => handleChange('fontMono', v)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select font" />
                  </SelectTrigger>
                  <SelectContent>
                    {[
                      { value: 'JetBrains Mono', label: 'JetBrains Mono' },
                      { value: 'Fira Code', label: 'Fira Code' },
                      { value: 'Source Code Pro', label: 'Source Code Pro' },
                      { value: 'IBM Plex Mono', label: 'IBM Plex Mono' },
                    ].map((f) => (
                      <SelectItem key={f.value} value={f.value}>
                        {f.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Typography Preview</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4" style={{ fontFamily: settings.fontPrimary }}>
                <h1 style={{ fontFamily: settings.fontDisplay, fontSize: '2.5rem', fontWeight: 700 }}>
                  Display Font - Heading 1
                </h1>
                <h2 style={{ fontFamily: settings.fontDisplay, fontSize: '1.5rem', fontWeight: 600 }}>
                  Display Font - Heading 2
                </h2>
                <p>Primary font for body text. This is how regular paragraphs will look on your portfolio.</p>
                <code style={{ fontFamily: settings.fontMono, background: 'hsl(var(--muted))', padding: '0.125rem 0.25rem', borderRadius: '0.25rem' }}>
                  Monospace font for code snippets
                </code>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Layout Tab */}
        <TabsContent value="layout" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Border Radius</CardTitle>
              <CardDescription>Controls the roundness of buttons, cards, and inputs</CardDescription>
            </CardHeader>
            <CardContent>
              <Select value={settings.borderRadius} onValueChange={(v) => handleChange('borderRadius', v)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select radius" />
                </SelectTrigger>
                <SelectContent>
                  {radiusOptions.map((r) => (
                    <SelectItem key={r.value} value={r.value}>
                      {r.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Spacing Scale</CardTitle>
              <CardDescription>Adjust overall spacing density</CardDescription>
            </CardHeader>
            <CardContent>
              <Select value={settings.spacingScale} onValueChange={(v) => handleChange('spacingScale', v)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select scale" />
                </SelectTrigger>
                <SelectContent>
                  {spacingOptions.map((s) => (
                    <SelectItem key={s.value} value={s.value}>
                      {s.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Animations & Behavior</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Enable Animations</p>
                  <p className="text-sm text-muted-foreground">Enable transitions and animations throughout the site</p>
                </div>
                <Switch
                  checked={settings.animationEnabled}
                  onCheckedChange={(v) => handleChange('animationEnabled', v)}
                />
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Dark Mode Default</p>
                  <p className="text-sm text-muted-foreground">Use dark mode as default (respects system preference if off)</p>
                </div>
                <Switch
                  checked={settings.darkModeDefault}
                  onCheckedChange={(v) => handleChange('darkModeDefault', v)}
                />
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Show Theme Toggle</p>
                  <p className="text-sm text-muted-foreground">Allow visitors to switch between light/dark mode</p>
                </div>
                <Switch
                  checked={settings.showThemeToggle}
                  onCheckedChange={(v) => handleChange('showThemeToggle', v)}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Custom CSS</CardTitle>
              <CardDescription>Add custom CSS for advanced styling</CardDescription>
            </CardHeader>
            <CardContent>
              <Textarea
                value={settings.customCss || ''}
                onChange={(e) => handleChange('customCss', e.target.value)}
                rows={10}
                placeholder="/* Custom CSS */\n:root {\n  --custom-color: #ff6b6b;\n}"
                className="font-mono text-sm"
              />
            </CardContent>
          </Card>
        </TabsContent>

        {/* Content Tab */}
        <TabsContent value="content" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Site Identity</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="siteTitle">Site Title</Label>
                <Input
                  id="siteTitle"
                  value={settings.siteTitle}
                  onChange={(e) => handleChange('siteTitle', e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="siteDescription">Site Description</Label>
                <Textarea
                  id="siteDescription"
                  value={settings.siteDescription}
                  onChange={(e) => handleChange('siteDescription', e.target.value)}
                  rows={3}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Hero Section</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="heroTitle">Hero Title</Label>
                <Input
                  id="heroTitle"
                  value={settings.heroTitle}
                  onChange={(e) => handleChange('heroTitle', e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="heroSubtitle">Hero Subtitle</Label>
                <Textarea
                  id="heroSubtitle"
                  value={settings.heroSubtitle}
                  onChange={(e) => handleChange('heroSubtitle', e.target.value)}
                  rows={3}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="heroImage">Hero Background Image URL</Label>
                <Input
                  id="heroImage"
                  type="url"
                  value={settings.heroImage || ''}
                  onChange={(e) => handleChange('heroImage', e.target.value || null)}
                  placeholder="https://example.com/hero.jpg"
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Social Links</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {[
                { key: 'github', label: 'GitHub', icon: 'github' },
                { key: 'linkedin', label: 'LinkedIn', icon: 'linkedin' },
                { key: 'email', label: 'Email', icon: 'mail' },
                { key: 'researchgate', label: 'ResearchGate', icon: 'file-text' },
                { key: 'orcid', label: 'ORCID', icon: 'graduation-cap' },
              ].map((social) => (
                <div key={social.key} className="space-y-2">
                  <Label htmlFor={social.key}>{social.label}</Label>
                  <Input
                    id={social.key}
                    type="url"
                    value={settings.socialLinks?.[social.key] || ''}
                    onChange={(e) => handleSocialChange(social.key, e.target.value)}
                    placeholder={`https://${social.key}.com/username`}
                  />
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>SEO Settings</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="seoTitle">SEO Title</Label>
                <Input
                  id="seoTitle"
                  value={settings.seoTitle || ''}
                  onChange={(e) => handleChange('seoTitle', e.target.value || null)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="seoDescription">SEO Description</Label>
                <Textarea
                  id="seoDescription"
                  value={settings.seoDescription || ''}
                  onChange={(e) => handleChange('seoDescription', e.target.value || null)}
                  rows={3}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="seoImage">SEO Image URL</Label>
                <Input
                  id="seoImage"
                  type="url"
                  value={settings.seoImage || ''}
                  onChange={(e) => handleChange('seoImage', e.target.value || null)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="faviconUrl">Favicon URL</Label>
                <Input
                  id="faviconUrl"
                  type="url"
                  value={settings.faviconUrl || ''}
                  onChange={(e) => handleChange('faviconUrl', e.target.value || null)}
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}

// Need to import PenTool
import { PenTool } from 'lucide-react'