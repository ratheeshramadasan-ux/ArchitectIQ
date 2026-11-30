import { describe, it, expect } from 'vitest'
import {
  CANONICAL_NAVIGATION_GROUPS,
  CANONICAL_FOOTER_DESTINATIONS,
  ALL_CANONICAL_DESTINATIONS,
  TOTAL_CANONICAL_DESTINATIONS_COUNT,
  resolveCanonicalDestination,
  searchCanonicalDestinations,
} from './navigationRegistry'

describe('ArchitectIQ Global Navigation Registry V5.0', () => {
  it('defines exactly 8 primary groups', () => {
    expect(CANONICAL_NAVIGATION_GROUPS).toHaveLength(8)
    const titles = CANONICAL_NAVIGATION_GROUPS.map(g => g.title)
    expect(titles).toEqual([
      'HOME & WORKSPACE',
      'DESIGN & DEVELOPMENT',
      'DEPLOYMENT & RELEASES',
      'OPERATIONS & ORCHESTRATION',
      'MONITORING & ANALYTICS',
      'ADMINISTRATION',
      'GOVERNANCE & SECURITY',
      'PLATFORM MANAGEMENT',
    ])
  })

  it('contains exactly 50 grouped destinations + 1 footer appearance destination = 51 total destinations', () => {
    const groupedItemsCount = CANONICAL_NAVIGATION_GROUPS.reduce((acc, g) => acc + g.items.length, 0)
    expect(groupedItemsCount).toBe(50)
    expect(CANONICAL_FOOTER_DESTINATIONS).toHaveLength(1)
    expect(TOTAL_CANONICAL_DESTINATIONS_COUNT).toBe(51)
    expect(ALL_CANONICAL_DESTINATIONS).toHaveLength(51)
  })

  it('has correct item counts per group matching the enterprise navigation architecture', () => {
    const counts = CANONICAL_NAVIGATION_GROUPS.map(g => ({ title: g.title, count: g.items.length }))
    expect(counts).toEqual([
      { title: 'HOME & WORKSPACE', count: 4 },
      { title: 'DESIGN & DEVELOPMENT', count: 11 },
      { title: 'DEPLOYMENT & RELEASES', count: 3 },
      { title: 'OPERATIONS & ORCHESTRATION', count: 6 },
      { title: 'MONITORING & ANALYTICS', count: 5 },
      { title: 'ADMINISTRATION', count: 10 },
      { title: 'GOVERNANCE & SECURITY', count: 6 },
      { title: 'PLATFORM MANAGEMENT', count: 5 },
    ])
  })

  it('correctly maps and resolves legacy aliases to canonical destinations', () => {
    // Data Service -> Data Manager
    const dataService = resolveCanonicalDestination('Data Service')
    expect(dataService).toBeDefined()
    expect(dataService?.name).toBe('Data Manager')

    // Mail Management -> Mail Manager
    const mailMgmt = resolveCanonicalDestination('Mail Management')
    expect(mailMgmt).toBeDefined()
    expect(mailMgmt?.name).toBe('Mail Manager')

    // Folders & Hierarchy -> Workspaces & Folders
    const folders = resolveCanonicalDestination('Folders & Hierarchy')
    expect(folders).toBeDefined()
    expect(folders?.name).toBe('Workspaces & Folders')

    // Universal Designer -> Flow Studio
    const flowStudio = resolveCanonicalDestination('Universal Designer')
    expect(flowStudio).toBeDefined()
    expect(flowStudio?.name).toBe('Flow Studio')

    // Audit Logs -> Activity Audit Logs
    const auditLogs = resolveCanonicalDestination('Audit Logs')
    expect(auditLogs).toBeDefined()
    expect(auditLogs?.name).toBe('Activity Audit Logs')
  })

  it('searches destinations across name, group, and keywords', () => {
    const rpaResults = searchCanonicalDestinations('capture')
    expect(rpaResults.some(d => d.name === 'Process Capture Studio')).toBe(true)

    const studioResults = searchCanonicalDestinations('studio')
    expect(studioResults.length).toBeGreaterThanOrEqual(8)

    const temporalResults = searchCanonicalDestinations('temporal')
    expect(temporalResults.some(d => d.name === 'Execution Center')).toBe(true)
  })
})
