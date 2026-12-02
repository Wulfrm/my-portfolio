import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  // Create admin user
  const hashedPassword = await bcrypt.hash('admin123', 12)

  const admin = await prisma.user.upsert({
    where: { email: 'admin@portfolio.com' },
    update: {},
    create: {
      email: 'admin@portfolio.com',
      password: hashedPassword,
      name: 'Admin User',
      role: 'admin',
    },
  })

  console.log('Created admin user:', admin.email)

  // Create site settings
  await prisma.siteSettings.upsert({
    where: { id: 'default' },
    update: {},
    create: {
      id: 'default',
      siteTitle: 'Portfolio',
      siteDescription: 'Mechanical Engineering Portfolio - QUT',
      heroTitle: 'Mechanical Engineer',
      heroSubtitle: 'Designing solutions through engineering excellence',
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
      socialLinks: {
        github: 'https://github.com',
        linkedin: 'https://linkedin.com',
        email: 'mailto:student@qut.edu.au',
      },
    },
  })

  console.log('Created site settings')

  // Create sections
  const sections = [
    { name: 'projects', displayName: 'Projects', description: 'Engineering projects and designs', icon: 'folder-kanban', order: 1 },
    { name: 'experience', displayName: 'Experience', description: 'Work experience and internships', icon: 'briefcase', order: 2 },
    { name: 'education', displayName: 'Education', description: 'Academic background and qualifications', icon: 'graduation-cap', order: 3 },
    { name: 'skills', displayName: 'Skills', description: 'Technical and professional skills', icon: 'cpu', order: 4 },
    { name: 'research', displayName: 'Research', description: 'Research papers and publications', icon: 'flask-conical', order: 5 },
    { name: 'certifications', displayName: 'Certifications', description: 'Professional certifications and licenses', icon: 'award', order: 6 },
  ]

  for (const section of sections) {
    await prisma.section.upsert({
      where: { name: section.name },
      update: {},
      create: section,
    })
  }

  console.log('Created sections')

  // Create sample portfolio items
  const projectsSection = await prisma.section.findUnique({ where: { name: 'projects' } })
  const experienceSection = await prisma.section.findUnique({ where: { name: 'experience' } })
  const educationSection = await prisma.section.findUnique({ where: { name: 'education' } })

  if (projectsSection) {
    await prisma.portfolioItem.createMany({
      data: [
        {
          title: 'Automated Assembly Line Design',
          subtitle: 'Final Year Capstone Project',
          description: 'Designed and simulated a fully automated assembly line for small electronic components using PLC programming, conveyor systems, and robotic arms. The system achieves 99.2% accuracy with a throughput of 500 units/hour.',
          shortDesc: 'PLC-controlled automated assembly line with robotic integration',
          tags: ['SolidWorks', 'PLC', 'Automation', 'Robotics', 'Manufacturing'],
          links: { github: 'https://github.com', demo: 'https://demo.com' },
          isPublished: true,
          isFeatured: true,
          sectionId: projectsSection.id,
          startDate: new Date('2023-02-01'),
          endDate: new Date('2023-11-01'),
          location: 'QUT Gardens Point',
        },
        {
          title: 'HVAC System Optimization',
          subtitle: 'Research Project',
          description: 'Developed a machine learning model to optimize HVAC energy consumption in commercial buildings. Achieved 23% energy reduction while maintaining thermal comfort standards.',
          shortDesc: 'ML-based HVAC optimization for energy efficiency',
          tags: ['Python', 'Machine Learning', 'Energy', 'HVAC', 'Building Systems'],
          links: { paper: 'https://paper.com' },
          isPublished: true,
          isFeatured: true,
          sectionId: projectsSection.id,
          startDate: new Date('2022-07-01'),
          endDate: new Date('2023-02-01'),
          location: 'QUT Research Lab',
        },
        {
          title: '3D Printed Drone Frame',
          subtitle: 'Personal Project',
          description: 'Designed and fabricated a lightweight carbon fiber reinforced drone frame using generative design and FDM 3D printing. Weight reduced by 35% compared to aluminum equivalent.',
          shortDesc: 'Generative design drone frame with carbon fiber reinforcement',
          tags: ['Fusion 360', '3D Printing', 'Generative Design', 'Drones', 'Carbon Fiber'],
          links: { github: 'https://github.com' },
          isPublished: true,
          isFeatured: false,
          sectionId: projectsSection.id,
          startDate: new Date('2023-03-01'),
          endDate: new Date('2023-06-01'),
        },
      ],
    })
  }

  if (experienceSection) {
    await prisma.portfolioItem.createMany({
      data: [
        {
          title: 'Mechanical Engineering Intern',
          subtitle: 'Boeing Defence Australia',
          description: 'Supported structural analysis team in finite element analysis of aircraft components. Assisted in design validation and documentation for defense projects.',
          shortDesc: 'FEA and structural analysis for defense aircraft',
          tags: ['ANSYS', 'NASTRAN', 'Structural Analysis', 'Aerospace', 'Defense'],
          links: {},
          isPublished: true,
          isFeatured: false,
          sectionId: experienceSection.id,
          startDate: new Date('2022-11-01'),
          endDate: new Date('2023-02-01'),
          location: 'Brisbane, QLD',
        },
        {
          title: 'Junior Design Engineer',
          subtitle: 'Aurizon',
          description: 'Worked on railway wagon maintenance and modification projects. Created 3D models and technical drawings for component replacement and upgrades.',
          shortDesc: 'Railway wagon design and maintenance engineering',
          tags: ['AutoCAD', 'Inventor', 'Railway', 'Maintenance', 'Technical Drawings'],
          links: {},
          isPublished: true,
          isFeatured: false,
          sectionId: experienceSection.id,
          startDate: new Date('2021-12-01'),
          endDate: new Date('2022-10-01'),
          location: 'Brisbane, QLD',
        },
      ],
    })
  }

  if (educationSection) {
    await prisma.portfolioItem.createMany({
      data: [
        {
          title: 'Bachelor of Engineering (Honours) - Mechanical',
          subtitle: 'Queensland University of Technology',
          description: 'Major in Mechanical Engineering with focus on thermodynamics, fluid mechanics, materials science, and control systems. GPA: 6.2/7.0',
          shortDesc: 'Mechanical Engineering degree with high distinction',
          tags: ['Thermodynamics', 'Fluid Mechanics', 'Materials', 'Control Systems', 'CAD'],
          links: {},
          isPublished: true,
          isFeatured: true,
          sectionId: educationSection.id,
          startDate: new Date('2020-02-01'),
          endDate: new Date('2023-12-01'),
          location: 'Brisbane, QLD',
        },
      ],
    })
  }

  console.log('Created sample portfolio items')
  console.log('Database seeded successfully!')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })