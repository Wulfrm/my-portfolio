'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  Plus,
  Search,
  Filter,
  ChevronDown,
  MoreVertical,
  Edit,
  Trash2,
  Eye,
  Star,
  EyeOff,
  Copy,
  FileText,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { formatDate, formatDateRange } from '@/lib/utils'
import { cn } from '@/lib/utils'

interface Section {
  id: string
  name: string
  displayName: string
  isActive: boolean
  _count: { items: number }
}

interface Item {
  id: string
  title: string
  subtitle: string | null
  description: string
  shortDesc: string | null
  imageUrl: string | null
  tags: string[]
  isPublished: boolean
  isFeatured: boolean
  startDate: string | null
  endDate: string | null
  sectionId: string
  section: { displayName: string }
  createdAt: string
  updatedAt: string
}

interface Filters {
  search: string
  section: string
  status: string
  featured: string
}

export default function AdminContent() {
  const [sections, setSections] = useState<Section[]>([])
  const [items, setItems] = useState<Item[]>([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState<Filters>({
    search: '',
    section: '',
    status: '',
    featured: '',
  })
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null)

  useEffect(() => {
    fetchSections()
    fetchItems()
  }, [filters])

  const fetchSections = async () => {
    const res = await fetch('/api/portfolio/sections')
    if (res.ok) {
      const data = await res.json()
      setSections(data)
    }
  }

  const fetchItems = async () => {
    setLoading(true)
    const params = new URLSearchParams()
    if (filters.search) params.set('search', filters.search)
    if (filters.section) params.set('sectionId', filters.section)
    if (filters.status) params.set('published', filters.status)
    if (filters.featured) params.set('featured', filters.featured)

    const res = await fetch(`/api/portfolio/items?${params}`)
    if (res.ok) {
      const data = await res.json()
      setItems(data)
    }
    setLoading(false)
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this item?')) return

    const res = await fetch(`/api/portfolio/items/${id}`, { method: 'DELETE' })
    if (res.ok) {
      setItems((prev) => prev.filter((item) => item.id !== id))
      setDeleteConfirm(null)
    } else {
      alert('Failed to delete item')
    }
  }

  const handleTogglePublish = async (item: Item) => {
    const res = await fetch(`/api/portfolio/items/${item.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isPublished: !item.isPublished }),
    })
    if (res.ok) {
      setItems((prev) =>
        prev.map((i) => (i.id === item.id ? { ...i, isPublished: !item.isPublished } : i))
      )
    }
  }

  const handleToggleFeatured = async (item: Item) => {
    const res = await fetch(`/api/portfolio/items/${item.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isFeatured: !item.isFeatured }),
    })
    if (res.ok) {
      setItems((prev) =>
        prev.map((i) => (i.id === item.id ? { ...i, isFeatured: !item.isFeatured } : i))
      )
    }
  }

  const filteredItems = items

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold">Content Management</h1>
          <p className="text-muted-foreground mt-1">Manage portfolio sections and items</p>
        </div>
        <Button asChild>
          <Link href="/admin/content/new">
            <Plus className="mr-2 h-4 w-4" /> Add Item
          </Link>
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search items..."
                value={filters.search}
                onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value }))}
                className="pl-10"
              />
            </div>
            <Select value={filters.section} onValueChange={(v) => setFilters((prev) => ({ ...prev, section: v }))}>
              <SelectTrigger className="w-full sm:w-[180px]">
                <SelectValue placeholder="All Sections" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">All Sections</SelectItem>
                {sections.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.displayName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={filters.status} onValueChange={(v) => setFilters((prev) => ({ ...prev, status: v }))}>
              <SelectTrigger className="w-full sm:w-[160px]">
                <SelectValue placeholder="All Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">All Status</SelectItem>
                <SelectItem value="true">Published</SelectItem>
                <SelectItem value="false">Draft</SelectItem>
              </SelectContent>
            </Select>
            <Select value={filters.featured} onValueChange={(v) => setFilters((prev) => ({ ...prev, featured: v }))}>
              <SelectTrigger className="w-full sm:w-[160px]">
                <SelectValue placeholder="Featured" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">All</SelectItem>
                <SelectItem value="true">Featured</SelectItem>
                <SelectItem value="false">Not Featured</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Sections overview */}
      <Card>
        <CardHeader>
          <CardTitle>Sections</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {sections.map((section) => (
              <Link
                key={section.id}
                href={`/admin/content?section=${section.id}`}
                className={cn(
                  'px-3 py-1.5 rounded-full text-sm font-medium transition-colors',
                  filters.section === section.id
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-secondary text-secondary-foreground hover:bg-secondary/80'
                )}
              >
                {section.displayName} <span className="ml-1 opacity-70">({section._count.items})</span>
              </Link>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Items table */}
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-8 text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto" />
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="p-8 text-center">
              <FileText className="h-12 w-12 mx-auto text-muted-foreground/50" />
              <h3 className="mt-4 text-lg font-medium">No items found</h3>
              <p className="text-muted-foreground mt-1">
                {filters.search || filters.section || filters.status || filters.featured
                  ? 'Try adjusting your filters'
                  : 'Get started by adding your first portfolio item'}
              </p>
              <Button asChild className="mt-4">
                <Link href="/admin/content/new">Add Item</Link>
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-80">Title</TableHead>
                    <TableHead>Section</TableHead>
                    <TableHead className="w-40">Status</TableHead>
                    <TableHead className="w-40">Featured</TableHead>
                    <TableHead className="w-40">Date</TableHead>
                    <TableHead className="w-60 text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredItems.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell>
                        <Link href={`/admin/content/${item.id}`} className="font-medium hover:text-primary">
                          {item.title}
                        </Link>
                        {item.subtitle && <p className="text-sm text-muted-foreground">{item.subtitle}</p>}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-xs">{item.section.displayName}</Badge>
                      </TableCell>
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => handleTogglePublish(item)}
                          aria-label={item.isPublished ? 'Unpublish' : 'Publish'}
                        >
                          {item.isPublished ? (
                            <Eye className="h-4 w-4 text-green-500" />
                          ) : (
                            <EyeOff className="h-4 w-4 text-muted-foreground" />
                          )}
                        </Button>
                        <span className="ml-2 text-sm capitalize">{item.isPublished ? 'Published' : 'Draft'}</span>
                      </TableCell>
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => handleToggleFeatured(item)}
                          aria-label={item.isFeatured ? 'Remove from featured' : 'Mark as featured'}
                        >
                          {item.isFeatured ? (
                            <Star className="h-4 w-4 fill-yellow-500 text-yellow-500" />
                          ) : (
                            <Star className="h-4 w-4 text-muted-foreground" />
                          )}
                        </Button>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {formatDate(item.createdAt)}
                      </TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8">
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem asChild>
                              <Link href={`/admin/content/${item.id}`}>
                                <Edit className="mr-2 h-4 w-4" /> Edit
                              </Link>
                            </DropdownMenuItem>
                            <DropdownMenuItem asChild>
                              <Link href={`/admin/content/${item.id}/duplicate`}>
                                <Copy className="mr-2 h-4 w-4" /> Duplicate
                              </Link>
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() => setDeleteConfirm(item.id)}
                              className="text-destructive focus:text-destructive"
                            >
                              <Trash2 className="mr-2 h-4 w-4" /> Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Delete confirmation modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-card rounded-lg p-6 w-full max-w-md mx-4">
            <h3 className="text-lg font-semibold mb-2">Delete Item</h3>
            <p className="text-muted-foreground mb-4">
              Are you sure you want to delete this item? This action cannot be undone.
            </p>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setDeleteConfirm(null)}>Cancel</Button>
              <Button variant="destructive" onClick={() => handleDelete(deleteConfirm)}>
                Delete
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}