import { FlowStudioAdapter } from './FlowStudioAdapter'
import { AgentStudioAdapter } from './AgentStudioAdapter'
import { DocumentStudioAdapter } from './DocumentStudioAdapter'
import { KnowledgeStudioAdapter } from './KnowledgeStudioAdapter'
import { AppStudioAdapter } from './AppStudioAdapter'
import { ProcessCaptureStudioAdapter } from './ProcessCaptureStudioAdapter'
import { SkillsStudioAdapter } from './SkillsStudioAdapter'
import { TestStudioAdapter } from './TestStudioAdapter'
import type { StudioAdapter, StudioId } from '../StudioAdapter'

export {
  FlowStudioAdapter,
  AgentStudioAdapter,
  DocumentStudioAdapter,
  KnowledgeStudioAdapter,
  AppStudioAdapter,
  ProcessCaptureStudioAdapter,
  SkillsStudioAdapter,
  TestStudioAdapter,
}

export const ALL_STUDIO_ADAPTERS: Record<StudioId, StudioAdapter> = {
  flow: FlowStudioAdapter,
  agent: AgentStudioAdapter,
  document: DocumentStudioAdapter,
  knowledge: KnowledgeStudioAdapter,
  app: AppStudioAdapter,
  capture: ProcessCaptureStudioAdapter,
  skills: SkillsStudioAdapter,
  test: TestStudioAdapter,
}

export function getStudioAdapter(studioId: string): StudioAdapter {
  const norm = studioId.toLowerCase() as StudioId
  return ALL_STUDIO_ADAPTERS[norm] || FlowStudioAdapter
}
