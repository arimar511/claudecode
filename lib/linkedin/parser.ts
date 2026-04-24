import type { LinkedInData } from '@/types'

export function parseLinkedInUserMetadata(metadata: Record<string, unknown>): LinkedInData {
  return {
    name: (metadata.full_name as string) || (metadata.name as string) || '',
    headline: (metadata.headline as string) || '',
    industry: (metadata.industry as string) || '',
    company: extractCurrentCompany(metadata),
    summary: (metadata.summary as string) || '',
    skills: extractSkills(metadata),
    positions: extractPositions(metadata),
    education: extractEducation(metadata),
  }
}

function extractCurrentCompany(metadata: Record<string, unknown>): string {
  const positions = metadata.positions as any
  if (positions?.values?.length) {
    const current = positions.values.find((p: any) => !p.endDate)
    if (current?.company?.name) return current.company.name
    if (positions.values[0]?.company?.name) return positions.values[0].company.name
  }
  return (metadata.company as string) || ''
}

function extractSkills(metadata: Record<string, unknown>): string[] {
  const skills = metadata.skills as any
  if (Array.isArray(skills)) return skills.slice(0, 15)
  if (skills?.values) {
    return skills.values.slice(0, 15).map((s: any) => s.skill?.name || s.name || s).filter(Boolean)
  }
  return []
}

function extractPositions(metadata: Record<string, unknown>) {
  const positions = metadata.positions as any
  if (!positions?.values) return []

  return positions.values.slice(0, 5).map((p: any) => ({
    title: p.title || '',
    company: p.company?.name || '',
    startDate: p.startDate ? `${p.startDate.year}-${String(p.startDate.month || 1).padStart(2, '0')}` : undefined,
    endDate: p.endDate ? `${p.endDate.year}-${String(p.endDate.month || 1).padStart(2, '0')}` : undefined,
  }))
}

function extractEducation(metadata: Record<string, unknown>) {
  const education = metadata.educations as any
  if (!education?.values) return []

  return education.values.slice(0, 3).map((e: any) => ({
    school: e.schoolName || '',
    degree: e.degree || '',
    field: e.fieldOfStudy || '',
  }))
}

export function inferRoleFromLinkedIn(data: LinkedInData): {
  suggestedTitle: string
  suggestedIndustry: string
} {
  const headline = data.headline?.toLowerCase() || ''
  const positions = data.positions || []
  const currentTitle = positions[0]?.title || data.headline || ''

  const industryMap: Record<string, string> = {
    software: 'Technology',
    engineer: 'Technology',
    developer: 'Technology',
    marketing: 'Marketing',
    sales: 'Sales',
    finance: 'Finance',
    accounting: 'Finance',
    hr: 'Human Resources',
    design: 'Design',
    product: 'Product',
    operations: 'Operations',
    legal: 'Legal',
    healthcare: 'Healthcare',
    education: 'Education',
  }

  let suggestedIndustry = data.industry || ''
  if (!suggestedIndustry) {
    for (const [keyword, industry] of Object.entries(industryMap)) {
      if (headline.includes(keyword)) {
        suggestedIndustry = industry
        break
      }
    }
  }

  return {
    suggestedTitle: currentTitle,
    suggestedIndustry: suggestedIndustry || 'Technology',
  }
}
