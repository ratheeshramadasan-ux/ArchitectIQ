import { describe, it, expect } from 'vitest'
import {
  STANDARD_TOOLSETS,
  getDefaultToolsetsForMode,
  isActivityVisibleInMode,
  getModePropertyProfile,
} from './activityClassification'

describe('Activity Classification and Toolsets V5.0', () => {
  it('should have 15 standard toolsets defined', () => {
    expect(STANDARD_TOOLSETS.length).toBe(15)
    const ids = STANDARD_TOOLSETS.map((t) => t.id)
    expect(ids).toContain('core-flow')
    expect(ids).toContain('business-rules')
    expect(ids).toContain('app-automation')
    expect(ids).toContain('api-integration')
    expect(ids).toContain('database')
    expect(ids).toContain('ai-agents')
    expect(ids).toContain('security-protection')
    expect(ids).toContain('reliability-recovery')
  })

  it('should resolve default toolsets by mode accurately', () => {
    const bizToolsets = getDefaultToolsetsForMode('BUSINESS')
    expect(bizToolsets).toContain('core-flow')
    expect(bizToolsets).toContain('business-rules')
    expect(bizToolsets).not.toContain('code-scripting')
    expect(bizToolsets).not.toContain('infrastructure')

    const devToolsets = getDefaultToolsetsForMode('DEVELOPER')
    expect(devToolsets.length).toBe(15)

    const archToolsets = getDefaultToolsetsForMode('ARCHITECT')
    expect(archToolsets).toContain('core-flow')
    expect(archToolsets).toContain('security-protection')
    expect(archToolsets).toContain('reliability-recovery')
    expect(archToolsets).not.toContain('app-automation')
  })

  it('should filter activities by mode visibility correctly', () => {
    // 1. Business mode: Start activity is PRIMARY
    const startActivity = {
      id: 'FLOW_START',
      name: 'Start',
      category: 'Triggers & Events',
      toolsets: ['core-flow'],
      supported_modes: {
        business: { visibility: 'PRIMARY', property_profile: 'guided' },
        developer: { visibility: 'PRIMARY', property_profile: 'technical' },
        architect: { visibility: 'PRIMARY', property_profile: 'architecture' },
      },
    }
    const bizStart = isActivityVisibleInMode(startActivity, 'BUSINESS', ['core-flow'], false)
    expect(bizStart.visible).toBe(true)
    expect(bizStart.isGuided).toBe(false)

    // 2. Business mode: HTTP Request is SIMPLIFIED (Guided)
    const httpActivity = {
      id: 'INT_HTTP_REQUEST',
      name: 'HTTP / REST Request',
      category: 'Integrations',
      toolsets: ['api-integration'],
      supported_modes: {
        business: { visibility: 'SIMPLIFIED', property_profile: 'guided' },
        developer: { visibility: 'PRIMARY', property_profile: 'technical' },
        architect: { visibility: 'PRIMARY', property_profile: 'architecture' },
      },
    }
    const bizHttp = isActivityVisibleInMode(httpActivity, 'BUSINESS', ['api-integration'], false)
    expect(bizHttp.visible).toBe(true)
    expect(bizHttp.isGuided).toBe(true)

    // 3. Business mode: Shell Command is HIDDEN
    const cmdActivity = {
      id: 'SYS_CMD_EXECUTE',
      name: 'Execute CMD Command',
      category: 'System & Shell',
      toolsets: ['infrastructure'],
      supported_modes: {
        business: { visibility: 'HIDDEN', property_profile: 'standard' },
        developer: { visibility: 'PRIMARY', property_profile: 'technical' },
        architect: { visibility: 'PRIMARY', property_profile: 'architecture' },
      },
    }
    const bizCmd = isActivityVisibleInMode(cmdActivity, 'BUSINESS', ['infrastructure'], false)
    expect(bizCmd.visible).toBe(false)

    // In Developer mode: Shell Command is visible
    const devCmd = isActivityVisibleInMode(cmdActivity, 'DEVELOPER', ['infrastructure'], false)
    expect(devCmd.visible).toBe(true)

    // 4. Advanced activity: While loop
    const whileActivity = {
      id: 'FLOW_WHILE_LOOP',
      name: 'While Loop',
      category: 'Control Flow',
      toolsets: ['core-flow'],
      supported_modes: {
        business: { visibility: 'ADVANCED', property_profile: 'standard' },
        developer: { visibility: 'PRIMARY', property_profile: 'technical' },
        architect: { visibility: 'ADVANCED', property_profile: 'architecture' },
      },
    }
    const bizWhileWithoutAdv = isActivityVisibleInMode(whileActivity, 'BUSINESS', ['core-flow'], false)
    expect(bizWhileWithoutAdv.visible).toBe(false)

    const bizWhileWithAdv = isActivityVisibleInMode(whileActivity, 'BUSINESS', ['core-flow'], true)
    expect(bizWhileWithAdv.visible).toBe(true)
    expect(bizWhileWithAdv.isAdvanced).toBe(true)
  })

  it('should resolve property profiles based on mode', () => {
    expect(getModePropertyProfile('INT_HTTP_REQUEST', 'BUSINESS')).toBe('guided')
    expect(getModePropertyProfile('INT_HTTP_REQUEST', 'DEVELOPER')).toBe('technical')
    expect(getModePropertyProfile('INT_HTTP_REQUEST', 'ARCHITECT')).toBe('architecture')
  })
})
