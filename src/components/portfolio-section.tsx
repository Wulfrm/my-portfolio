'use client'

import { motion } from 'framer-motion'
import { ExternalLink, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { cn, formatDateRange } from '@/lib/utils'
import { PortfolioItem } from '@/lib/data'

interface PortfolioCardProps {
  item: PortfolioItem
  index: number
  primaryColor: string
}

function PortfolioCard({ item, index, primaryColor }: PortfolioCardProps) {
  const hasLinks = item.links && Object.keys(item.links).length > 0

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: index * 0.1 }}
    >
      <Card className="h-full overflow-hidden transition-all hover:shadow-lg">
        {item.imageUrl && (
          <div className="relative h-48 overflow-hidden">
            <img
              src={item.imageUrl}
              alt={item.title}
              className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
              loading="lazy"
            />
            {item.isFeatured && (
              <div className="absolute top-3 left-3">
                <Badge variant="success" className="text-xs">Featured</Badge>
              </div>
            )}
          </div>
        )}
        <CardContent className="p-6">
          <div className="flex items-start justify-between gap-4 mb-3">
            <div className="flex-1 min-w-0">
              <h3 className="font-display text-xl font-semibold text-foreground truncate">{item.title}</h3>
              {item.subtitle && (
                <p className="text-sm text-primary mt-1 font-medium">{item.subtitle}</p>
              )}
            </div>
            {item.startDate && (
              <div className="text-xs text-muted-foreground whitespace-nowrap">
                {formatDateRange(item.startDate, item.endDate, !item.endDate)}
              </div>
            )}
          </div>

          {item.shortDesc && (
            <p className="text-sm text-muted-foreground mb-4 line-clamp-3">{item.shortDesc}</p>
          )}

          {(item.tags?.length ?? 0) > 0 && (
            <div className="flex flex-wrap gap-2 mb-4">
              {item.tags.slice(0, 5).map((tag) => (
                <Badge key={tag} variant="outline" className="text-xs">
                  {tag}
                </Badge>
              ))}
              {item.tags.length > 5 && (
                <Badge variant="outline" className="text-xs">+{item.tags.length - 5} more</Badge>
              )}
            </div>
          )}

          {hasLinks && (
            <div className="flex flex-wrap gap-2 pt-4 border-t border-border">
              {Object.entries(item.links!).map(([key, url]) => (
                <Button
                  key={key}
                  variant="ghost"
                  size="sm"
                  className="gap-1 h-8 px-3"
                  asChild
                >
                  <a href={url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1">
                    {key.charAt(0).toUpperCase() + key.slice(1)}
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </Button>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  )
}

interface PortfolioSectionProps {
  section: {
    id: string
    name: string
    displayName: string
    description: string | null
    icon: string | null
    items: PortfolioItem[]
  }
  primaryColor: string
  secondaryColor: string
}

export function PortfolioSection({ section, primaryColor, secondaryColor }: PortfolioSectionProps) {
  const publishedItems = section.items.filter((item) => item.isPublished)

  if (publishedItems.length === 0) return null

  const featuredItems = publishedItems.filter((item) => item.isFeatured)
  const regularItems = publishedItems.filter((item) => !item.isFeatured)
  const displayItems = [...featuredItems, ...regularItems]

  return (
    <section
      id={section.name.toLowerCase()}
      className="py-20 sm:py-24 lg:py-28"
      aria-labelledby={`${section.name}-heading`}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <h2
            id={`${section.name}-heading`}
            className="font-display text-3xl sm:text-4xl font-bold text-foreground mb-4"
          >
            {section.displayName}
          </h2>
          {section.description && (
            <p className="text-muted-foreground text-lg">{section.description}</p>
          )}
        </div>

        {featuredItems.length > 0 && (
          <div className="mb-12">
            <h3 className="sr-only">Featured Projects</h3>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {featuredItems.map((item, index) => (
                <PortfolioCard key={item.id} item={item} index={index} primaryColor={primaryColor} />
              ))}
            </div>
          </div>
        )}

        {regularItems.length > 0 && (
          <div>
            <h3 className="sr-only">All {section.displayName}</h3>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {regularItems.map((item, index) => (
                <PortfolioCard
                  key={item.id}
                  item={item}
                  index={index + featuredItems.length}
                  primaryColor={primaryColor}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  )
}