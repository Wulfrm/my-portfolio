'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Save, Loader2, Trash2, ImageIcon, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { Badge } from '@/components/ui/badge'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu'
import { toast } from '@/components/ui/use-toast'
import { formatDate } from '@/lib/utils'

interface Section {
  id: string
  displayName: string
}

interface Item {
  id: string
  title: string
  subtitle: string | null
  description: string
  shortDesc: string | null
  imageUrl: string | null
  images: string[]
  tags: string[]
  links: Record<string, string>
  isPublished: boolean
  isFeatured: boolean
  startDate: string | null
  endDate: string | null
  location: string | null
  sectionId: string
  createdAt: string
  updatedAt: string
}

export default function EditItemPage() {
  const params = useParams()
  const router = useRouter()
  const id = params.id as string

  const [sections, setSections] = useState<Section[]>([])
  const [item, setItem] = useState<Item | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)

  const [formData, setFormData] = useState({
    title: '',
    subtitle: '',
    description: '',
    shortDesc: '',
    imageUrl: '',
    tags: '',
    sectionId: '',
    isPublished: true,
    isFeatured: false,
    startDate: '',
    endDate: '',
    location: '',
    links: { github: '', demo: '', paper: '', website: '' },
  })

  useEffect(() => {
    Promise.all([
      fetch('/api/portfolio/sections').then((r) => r.json()),
      fetch(`/api/portfolio/items/${id}`).then((r) => r.json()),
    ]).then(([sectionsData, itemData]) => {
      setSections(sectionsData)
      if (itemData) {
        setItem(itemData)
        setFormData({
          title: itemData.title,
          subtitle: itemData.subtitle || '',
          description: itemData.description,
          shortDesc: itemData.shortDesc || '',
          imageUrl: itemData.imageUrl || '',
          tags: itemData.tags.join(', '),
          sectionId: itemData.sectionId,
          isPublished: itemData.isPublished,
          isFeatured: itemData.isFeatured,
          startDate: itemData.startDate ? itemData.startDate.split('T')[0] : '',
          endDate: itemData.endDate ? itemData.endDate.split('T')[0] : '',
          location: itemData.location || '',
          links: {
            github: itemData.links?.github || '',
            demo: itemData.links?.demo || '',
            paper: itemData.links?.paper || '',
            website: itemData.links?.website || '',
          },
        })
      }
      setLoading(false)
    })
  }, [id])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target
    if (type === 'checkbox') {
      setFormData((prev) => ({ ...prev, [name]: (e.target as HTMLInputElement).checked }))
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }))
    }
  }

  const handleLinkChange = (key: string, value: string) => {
    setFormData((prev) => ({ ...prev, links: { ...prev.links, [key]: value } }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.title || !formData.description || !formData.sectionId) {
      toast({ title: 'Error', description: 'Please fill in all required fields', variant: 'destructive' })
      return
    }

    setSaving(true)
    try {
      const res = await fetch(`/api/portfolio/items/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          tags: formData.tags.split(',').map((t) => t.trim()).filter(Boolean),
          links: Object.fromEntries(Object.entries(formData.links).filter(([, v]) => v)),
          startDate: formData.startDate || null,
          endDate: formData.endDate || null,
        }),
      })

      if (res.ok) {
        toast({ title: 'Success', description: 'Item updated successfully' })
        router.push('/admin/content')
      } else {
        const error = await res.json()
        toast({ title: 'Error', description: error.error || 'Failed to update item', variant: 'destructive' })
      }
    } catch {
      toast({ title: 'Error', description: 'Failed to update item', variant: 'destructive' })
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    setDeleting(true)
    try {
      const res = await fetch(`/api/portfolio/items/${id}`, { method: 'DELETE' })
      if (res.ok) {
        toast({ title: 'Success', description: 'Item deleted' })
        router.push('/admin/content')
      } else {
        toast({ title: 'Error', description: 'Failed to delete item', variant: 'destructive' })
      }
    } catch {
      toast({ title: 'Error', description: 'Failed to delete item', variant: 'destructive' })
    } finally {
      setDeleting(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    )
  }

  if (!item) {
    return (
      <div className="text-center py-12">
        <h1 className="text-2xl font-bold">Item not found</h1>
        <Button asChild className="mt-4">
          <Link href="/admin/content">Back to Content</Link>
        </Button>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" asChild>
            <Link href="/admin/content"><ArrowLeft className="h-5 w-5" /></Link>
          </Button>
          <div>
            <h1 className="font-display text-3xl font-bold">Edit Portfolio Item</h1>
            <p className="text-muted-foreground">{item.title}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={item.isPublished ? 'default' : 'outline'}>
            {item.isPublished ? 'Published' : 'Draft'}
          </Badge>
          {item.isFeatured && <Badge variant="success">Featured</Badge>}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline">Actions</Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => handleTogglePublish()}>
                {item.isPublished ? 'Unpublish' : 'Publish'}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleToggleFeatured()}>
                {item.isFeatured ? 'Remove from featured' : 'Mark as featured'}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem className="text-destructive" onClick={() => setShowDeleteConfirm(true)}>
                <Trash2 className="mr-2 h-4 w-4" /> Delete
              </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Info */}
        <Card>
          <CardHeader>
            <CardTitle>Basic Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="title">Title *</Label>
              <Input
                id="title"
                name="title"
                value={formData.title}
                onChange={handleChange}
                required
                placeholder="Project title"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="subtitle">Subtitle</Label>
              <Input
                id="subtitle"
                name="subtitle"
                value={formData.subtitle}
                onChange={handleChange}
                placeholder="Role, course, or brief descriptor"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="sectionId">Section *</Label>
              <Select value={formData.sectionId} onValueChange={(v) => setFormData((prev) => ({ ...prev, sectionId: v }))}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a section" />
                </SelectTrigger>
                <SelectContent>
                  {sections.map((section) => (
                    <SelectItem key={section.id} value={section.id}>
                      {section.displayName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="shortDesc">Short Description</Label>
              <Textarea
                id="shortDesc"
                name="shortDesc"
                value={formData.shortDesc}
                onChange={handleChange}
                rows={3}
                placeholder="Brief summary for card view (max 500 chars)"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Full Description *</Label>
              <Textarea
                id="description"
                name="description"
                value={formData.description}
                onChange={handleChange}
                rows={8}
                placeholder="Detailed description (Markdown supported)"
                required
              />
            </div>
          </CardContent>
        </Card>

        {/* Media */}
        <Card>
          <CardHeader>
            <CardTitle>Media</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="imageUrl">Main Image URL</Label>
              <Input
                id="imageUrl"
                name="imageUrl"
                value={formData.imageUrl}
                onChange={handleChange}
                placeholder="https://example.com/image.jpg"
              />
              {formData.imageUrl && (
                <div className="relative max-w-xs">
                  <img src={formData.imageUrl} alt="Preview" className="rounded-lg border" />
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="tags">Tags (comma-separated)</Label>
              <Input
                id="tags"
                name="tags"
                value={formData.tags}
                onChange={handleChange}
                placeholder="react, typescript, mechanical-design, cad"
              />
            </div>

            {(item.images?.length ?? 0) > 0 && (
              <div className="space-y-2">
                <Label>Additional Images</Label>
                <div className="flex flex-wrap gap-2">
                  {item.images.map((img, idx) => (
                    <div key={idx} className="relative h-20 w-20 rounded-lg overflow-hidden border">
                      <img src={img} alt={`Additional ${idx + 1}`} className="h-full w-full object-cover" />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Links */}
        <Card>
          <CardHeader>
            <CardTitle>External Links</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              {['github', 'demo', 'paper', 'website'].map((key) => (
                <div key={key} className="space-y-2">
                  <Label htmlFor={key}>{key.charAt(0).toUpperCase() + key.slice(1)} URL</Label>
                  <Input
                    id={key}
                    type="url"
                    value={formData.links[key as keyof typeof formData.links]}
                    onChange={(e) => handleLinkChange(key, e.target.value)}
                    placeholder={`https://...`}
                  />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Dates & Location */}
        <Card>
          <CardHeader>
            <CardTitle>Dates & Location</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="startDate">Start Date</Label>
                <Input
                  id="startDate"
                  name="startDate"
                  type="date"
                  value={formData.startDate}
                  onChange={handleChange}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="endDate">End Date</Label>
                <Input
                  id="endDate"
                  name="endDate"
                  type="date"
                  value={formData.endDate}
                  onChange={handleChange}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="location">Location</Label>
                <Input
                  id="location"
                  name="location"
                  value={formData.location}
                  onChange={handleChange}
                  placeholder="Brisbane, Australia"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Status */}
        <Card>
          <CardHeader>
            <CardTitle>Status</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">Published</p>
                <p className="text-sm text-muted-foreground">Visible on the public portfolio</p>
              </div>
              <Switch
                checked={formData.isPublished}
                onCheckedChange={(checked) => setFormData((prev) => ({ ...prev, isPublished: checked }))}
              />
            </div>
            <Separator />
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">Featured</p>
                <p className="text-sm text-muted-foreground">Show prominently on the homepage</p>
              </div>
              <Switch
                checked={formData.isFeatured}
                onCheckedChange={(checked) => setFormData((prev) => ({ ...prev, isFeatured: checked }))}
              />
            </div>
          </CardContent>
        </Card>

        {/* Timestamps */}
        <Card>
          <CardHeader>
            <CardTitle>Information</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2 text-sm">
            <div>
              <p className="text-muted-foreground">Created</p>
              <p>{formatDate(item.createdAt)}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Last Updated</p>
              <p>{formatDate(item.updatedAt)}</p>
            </div>
          </CardContent>
        </Card>

        {/* Actions */}
        <div className="flex justify-end gap-4 pt-4 border-t">
          <Button type="button" variant="outline" asChild>
            <Link href="/admin/content">Cancel</Link>
          </Button>
          <Button type="submit" disabled={saving}>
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
      </form>

      {/* Delete confirmation */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-card rounded-lg p-6 w-full max-w-md mx-4">
            <h3 className="text-lg font-semibold mb-2">Delete Item</h3>
            <p className="text-muted-foreground mb-4">
              Are you sure you want to delete "{item.title}"? This action cannot be undone.
            </p>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowDeleteConfirm(false)}>Cancel</Button>
              <Button variant="destructive" onClick={handleDelete} disabled={deleting}>
                {deleting ? 'Deleting...' : 'Delete'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// These need to be defined - we'll use the form data for toggles
function handleTogglePublish() {
  // This will be handled by the form submission or a separate API call
}

function handleToggleFeatured() {
  // This will be handled by the form submission or a separate API call
}