# Mechanical Engineering Portfolio

A modern, full-stack portfolio website built with Next.js 14, Prisma, and PostgreSQL. Features a powerful admin dashboard for easy content management with live design customization.

## ✨ Features

### Public Portfolio
- **Hero Section** - Customizable title, subtitle, and background image
- **Dynamic Sections** - Projects, Experience, Education, Skills, Research, Certifications
- **Portfolio Items** - Rich content with images, tags, links, dates, and metadata
- **Featured Items** - Highlight important work on homepage
- **Contact Form** - Functional contact form with validation
- **Responsive Design** - Mobile-first, works on all devices
- **Dark/Light Mode** - System preference with manual toggle
- **QUT Brand Colors** - Pre-configured Queensland University of Technology color palette
- **SEO Optimized** - Meta tags, Open Graph, Twitter Cards

### Admin Dashboard
- **Content Management** - CRUD for sections and portfolio items
- **Rich Editor** - Markdown support, image URLs, tags, links
- **Live Design Customization** - Colors, fonts, spacing, border radius
- **Real-time Preview** - See changes instantly in light/dark mode
- **QUT Color Presets** - One-click brand color application
- **Custom CSS** - Advanced styling capabilities
- **Drag-and-Drop Ready** - Extensible for reordering
- **Authentication** - Secure JWT-based auth with HTTP-only cookies

### Technical Stack
- **Framework**: Next.js 14 (App Router)
- **Database**: PostgreSQL with Prisma ORM
- **Styling**: Tailwind CSS with CSS Variables
- **UI Components**: Radix UI + Tailwind
- **Animations**: Framer Motion
- **Forms**: React Hook Form + Zod
- **Auth**: JWT with bcrypt
- **Deployment**: Vercel + Neon PostgreSQL

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- PostgreSQL database (local or cloud like Neon)
- npm or yarn

### Installation

1. **Clone and install dependencies**
   ```bash
   cd portfolio
   npm install
   ```

2. **Set up environment variables**
   ```bash
   cp .env.example .env
   ```
   Edit `.env` with your database URL and JWT secret:
   ```env
   DATABASE_URL="postgresql://user:password@localhost:5432/portfolio"
   JWT_SECRET="your-super-secret-jwt-key-min-32-chars"
   NEXT_PUBLIC_APP_URL="http://localhost:3000"
   ```

3. **Set up the database**
   ```bash
   npx prisma generate
   npx prisma db push
   npm run db:seed
   ```

4. **Start development server**
   ```bash
   npm run dev
   ```

5. **Open your browser**
   - Portfolio: http://localhost:3000
   - Admin: http://localhost:3000/admin
   - Login: admin@portfolio.com / admin123

## 📁 Project Structure

```
portfolio/
├── prisma/
│   ├── schema.prisma      # Database schema
│   └── seed.ts            # Sample data
├── src/
│   ├── app/
│   │   ├── admin/         # Admin dashboard pages
│   │   │   ├── appearance/    # Design customization
│   │   │   ├── content/       # Content management
│   │   │   ├── settings/      # User settings
│   │   │   └── login/         # Admin login
│   │   ├── api/           # API routes
│   │   │   ├── auth/          # Authentication
│   │   │   ├── portfolio/     # Portfolio CRUD
│   │   │   ├── settings/      # Site settings
│   │   │   └── contact/       # Contact form
│   │   ├── layout.tsx     # Root layout
│   │   ├── page.tsx       # Homepage
│   │   └── globals.css    # Global styles
│   ├── components/
│   │   ├── ui/            # Reusable UI components
│   │   ├── header.tsx     # Navigation header
│   │   ├── footer.tsx     # Site footer
│   │   ├── hero.tsx       # Hero section
│   │   ├── portfolio-section.tsx  # Section renderer
│   │   └── contact.tsx    # Contact form
│   └── lib/
│       ├── auth.ts        # Authentication utilities
│       ├── prisma.ts      # Prisma client
│       ├── settings.ts    # Site settings
│       ├── data.ts        # Data fetching
│       └── utils.ts       # Helper functions
├── vercel.json            # Vercel deployment config
└── package.json
```

## 🎨 Customization

### Colors
The admin panel provides a live color picker for:
- **Primary** - Main brand color (buttons, links, accents)
- **Secondary** - Supporting color (secondary buttons, highlights)
- **Accent** - Tertiary color (tags, badges, accents)

QUT presets are available:
- **QUT Blue** - `#0033A0` / `#FFB81C` / `#0056D2`
- **QUT Dark** - `#00267A` / `#E6A400` / `#0040B0`
- **QUT Light** - `#0056D2` / `#FFCC4D` / `#0078FF`

### Typography
Choose from 8 Google Fonts for:
- Primary (body text)
- Display (headings)
- Monospace (code)

### Layout
- Border radius: None → Extra Large
- Spacing scale: Compact → Spacious
- Animations: On/Off

### Custom CSS
Add arbitrary CSS in the Appearance tab for advanced customization.

## 📝 Content Management

### Sections
Create and organize portfolio sections (Projects, Experience, etc.) with:
- Display name and description
- Icon identifier
- Display order
- Active/inactive toggle

### Portfolio Items
Each item supports:
- **Title & Subtitle** - Main heading and role/context
- **Description** - Full Markdown content
- **Short Description** - Card preview text
- **Images** - Main image + additional gallery
- **Tags** - Technology/skill tags
- **Links** - GitHub, Demo, Paper, Website URLs
- **Dates** - Start/end dates with "Present" option
- **Location** - Physical or remote location
- **Status** - Published/Draft, Featured toggle

## 🔐 Authentication

- JWT tokens in HTTP-only cookies
- Bcrypt password hashing (12 rounds)
- 7-day token expiry
- Protected admin routes via middleware
- Secure password change with current password verification

## 🚀 Deployment

### Vercel + Neon (Recommended)

1. **Push to GitHub**
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git remote add origin <your-repo-url>
   git push -u origin main
   ```

2. **Create Neon Database**
   - Go to [neon.tech](https://neon.tech)
   - Create project → Copy connection string

3. **Deploy to Vercel**
   - Import repository in Vercel
   - Add environment variables:
     - `DATABASE_URL` - Neon connection string
     - `JWT_SECRET` - Generate with `openssl rand -base64 32`
     - `NEXT_PUBLIC_APP_URL` - Your Vercel URL
   - Deploy!

### Docker (Alternative)

```dockerfile
# Build
docker build -t portfolio .

# Run
docker run -p 3000:3000 \
  -e DATABASE_URL="postgresql://..." \
  -e JWT_SECRET="..." \
  -e NEXT_PUBLIC_APP_URL="http://localhost:3000" \
  portfolio
```

## 🛠 Development

### Available Scripts
```bash
npm run dev          # Start dev server
npm run build        # Production build
npm run start        # Start production server
npm run lint         # Run ESLint
npm run db:generate  # Generate Prisma client
npm run db:push      # Push schema to database
npm run db:studio    # Open Prisma Studio
npm run db:seed      # Seed sample data
```

### Adding New Sections
1. Go to Admin → Content
2. Click "Manage Sections" or use the API
3. Add section with name, display name, icon
4. Items will automatically appear in new section

### Extending Portfolio Items
The `metadata` JSON field in the schema allows section-specific data:
```typescript
// Example: Project-specific fields
metadata: {
  client: "Company Name",
  budget: 50000,
  teamSize: 4,
  technologies: ["React", "Node.js"]
}
```

## 📄 License

MIT License - feel free to use for your own portfolio!

## 🤝 Contributing

1. Fork the repository
2. Create feature branch
3. Commit changes
4. Push to branch
5. Open Pull Request

## 📞 Support

For questions or issues, please open a GitHub issue or contact via the portfolio contact form.

---

Built with ❤️ for Mechanical Engineering students at QUT