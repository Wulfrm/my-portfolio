'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  FolderKanban,
  FileText,
  Star,
  Eye,
  Plus,
  TrendingUp,
  Palette,
  Settings,
  ArrowUpRight,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { formatDate, cn } from '@/lib/utils'

interface Stats {
  totalSections: number
  totalItems: number
  publishedItems: number
  featuredItems: number
  recentItems: Array<{
    id: string
    title: string
    section: { displayName: string }
    isPublished: boolean
    isFeatured: boolean
    createdAt: string
  }>
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<Stats | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/admin/stats')
      .then((res) => res.json())
      .then((data) => {
        setStats(data)
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }, [])

  const statCards = [
    {
      name: 'Sections',
      value: stats?.totalSections ?? 0,
      icon: FolderKanban,
      color: 'text-blue-500',
      bgColor: 'bg-blue-500/10',
      href: '/admin/content',
    },
    {
      name: 'Total Items',
      value: stats?.totalItems ?? 0,
      icon: FileText,
      color: 'text-green-500',
      bgColor: 'bg-green-500/10',
      href: '/admin/content',
    },
    {
      name: 'Published',
      value: stats?.publishedItems ?? 0,
      icon: Eye,
      color: 'text-purple-500',
      bgColor: 'bg-purple-500/10',
      href: '/admin/content?published=true',
    },
    {
      name: 'Featured',
      value: stats?.featuredItems ?? 0,
      icon: Star,
      color: 'text-yellow-500',
      bgColor: 'bg-yellow-500/10',
      href: '/admin/content?featured=true',
    },
  ]

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    )
  }

  return (
    <div className="space-y-8">
      {/* Page header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground mt-1">Overview of your portfolio content</p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline">
            <Link href="/admin/content">
              <Plus className="mr-2 h-4 w-4" /> Add Content
            </Link>
          </Button>
          <Button asChild>
            <Link href="/admin/appearance">
              <Palette className="mr-2 h-4 w-4" /> Customize
            </Link>
          </Button>
        </div>
      </div>

      {/* Stats grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((stat) => (
          <Card key={stat.name}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">{stat.name}</p>
                  <p className="text-3xl font-bold mt-1">{stat.value}</p>
                </div>
                <div className={cn('h-12 w-12 rounded-lg flex items-center justify-center', stat.bgColor)}>
                  <stat.icon className={cn('h-6 w-6', stat.color)} />
                </div>
              </div>
              <Button
                asChild
                variant="ghost"
                size="sm"
                className="mt-4 w-full justify-between"
              >
                <Link href={stat.href}>View all <ArrowUpRight className="ml-1 h-4 w-4" /></Link>
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Recent items */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Recent Items</CardTitle>
          <Button asChild variant="ghost" size="sm">
            <Link href="/admin/content">View all</Link>
          </Button>
        </CardHeader>
        <CardContent>
          {stats?.recentItems.length === 0 ? (
            <div className="text-center py-8">
              <FileText className="h-12 w-12 mx-auto text-muted-foreground/50" />
              <h3 className="mt-4 text-lg font-medium">No content yet</h3>
              <p className="text-muted-foreground mt-1">Get started by adding your first portfolio item</p>
              <Button asChild className="mt-4">
                <Link href="/admin/content/new">Add Item</Link>
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {stats?.recentItems.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between p-4 rounded-lg border border-border hover:bg-accent transition-colors"
                >
                  <div className="flex items-center gap-4">
                    <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                      <FileText className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <Link href={`/admin/content/${item.id}`} className="font-medium hover:text-primary">
                        {item.title}
                      </Link>
                      <p className="text-sm text-muted-foreground">{item.section.displayName}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    {item.isFeatured && <Badge variant="success">Featured</Badge>}
                    <Badge variant={item.isPublished ? 'default' : 'outline'}>
                      {item.isPublished ? 'Published' : 'Draft'}
                    </Badge>
                    <span className="text-sm text-muted-foreground">{formatDate(item.createdAt)}</span>
                    <Button
                      asChild
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                    >
                      <Link href={`/admin/content/${item.id}`}>
                        <ArrowUpRight className="h-4 w-4" />
                      </Link>
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Quick actions */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-lg bg-green-500/10 flex items-center justify-center">
                <Plus className="h-6 w-6 text-green-500" />
              </div>
              <div>
                <h3 className="font-semibold">Add New Item</h3>
                <p className="text-sm text-muted-foreground">Create a new portfolio entry</p>
              </div>
            </div>
            <Button asChild className="mt-4 w-full">
              <Link href="/admin/content/new">Create Item</Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-lg bg-blue-500/10 flex items-center justify-center">
                <FolderKanban className="h-6 w-6 text-blue-500" />
              </div>
              <div>
                <h3 className="font-semibold">Manage Sections</h3>
                <p className="text-sm text-muted-foreground">Organize your portfolio categories</p>
              </div>
            </div>
            <Button asChild variant="outline" className="mt-4 w-full">
              <Link href="/admin/content">Manage Sections</Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-lg bg-purple-500/10 flex items-center justify-center">
                <Palette className="h-6 w-6 text-purple-500" />
              </div>
              <div>
                <h3 className="font-semibold">Customize Design</h3>
                <p className="text-sm text-muted-foreground">Colors, fonts, and layout</p>
              </div>
            </div>
            <Button asChild variant="outline" className="mt-4 w-full">
              <Link href="/admin/appearance">Open Designer</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}