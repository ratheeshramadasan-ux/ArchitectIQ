import {
  FlaskConical,
  AlertTriangle,
  RotateCcw,
  BarChart2,
  FileCheck,
} from 'lucide-react'
import type { StudioAdapter } from '../StudioAdapter'

export const TestStudioAdapter: StudioAdapter = {
  id: 'test',
  displayName: 'Test Studio',
  tagline: 'End-to-end test suites, golden fixtures, fault injection, and hallucination evaluations',
  icon: FlaskConical,
  category: 'Quality & Verification',
  runtimeType: 'TestHarness',
  supportedArtifactTypes: ['test_suite', 'golden_dataset', 'evaluation_run', 'sla_benchmark'],

  paletteCategories: [
    {
      id: 'assertions',
      title: '1. Assertions & Expectations',
      items: [
        { type: 'CONTRACT_ASSERTION', label: 'Schema Contract Assertion', category: 'ASSERT', icon: FileCheck, description: 'Asserts output payload conforms to strict JSON/Zod schema' },
        { type: 'HALLUCINATION_CHECK', label: 'Hallucination & Grounding Check', category: 'ASSERT', icon: AlertTriangle, description: 'Verifies LLM statements are grounded strictly in retrieval context' },
      ],
    },
    {
      id: 'chaos',
      title: '2. Fault & Chaos Injection',
      items: [
        { type: 'FAULT_INJECTION', label: 'API Fault / Delay Injection', category: 'CHAOS', icon: RotateCcw, description: 'Simulates timeout, 503 gateway, or network disconnect' },
        { type: 'SLA_TIMER_ASSERT', label: 'Latency & SLA Timer Gate', category: 'ASSERT', icon: BarChart2, description: 'Fails if pipeline p99 latency exceeds benchmark threshold' },
      ],
    },
  ],

  propertySchemas: {
    CONTRACT_ASSERTION: {
      type: 'CONTRACT_ASSERTION',
      title: 'Contract Assertion Settings',
      fields: [
        { name: 'name', label: 'Assertion Name', type: 'string', required: true },
        { name: 'target_step_id', label: 'Target Step / Node ID', type: 'string', required: true },
        { name: 'expected_status', label: 'Expected Status', type: 'select', options: [{ label: 'COMPLETED', value: 'COMPLETED' }, { label: 'SUSPENDED', value: 'SUSPENDED' }, { label: 'FAILED', value: 'FAILED' }] },
      ],
    },
    HALLUCINATION_CHECK: {
      type: 'HALLUCINATION_CHECK',
      title: 'Hallucination Metric Bounds',
      fields: [
        { name: 'max_hallucination_rate_pct', label: 'Max Allowable Hallucination (%)', type: 'number', defaultValue: 1.0 },
        { name: 'strict_grounding_eval', label: 'Strict Source Sentence Attribution', type: 'boolean', defaultValue: true },
      ],
    },
  },

  supportedVariableScopes: ['environment', 'project'],

  defaultGovernance: {
    classification: 'INTERNAL',
    executionIdentity: 'service-account-test-runner',
    policyInheritance: true,
  },

  defaultReliability: {
    timeoutSeconds: 600,
    retryCount: 0,
    backoffStrategy: 'fixed',
  },

  defaultTestCases: [
    {
      id: 'tc-test-01',
      name: 'Full Adjudication Regression Suite (150 Cases)',
      description: 'End-to-end regression testing across 150 historical claims.',
      input: { dataset: 'golden-claims-2026.json', concurrency: 10 },
      expectedOutput: { pass_rate_pct: 100.0, max_p99_latency_ms: 650 },
    },
  ],

  executeArtifact: async (artifact) => {
    return {
      id: `run-test-${Date.now()}`,
      status: 'COMPLETED',
      startTime: new Date().toISOString(),
      durationMs: 380,
      runtime: 'Universal Test Harness',
      logs: [
        { timestamp: new Date().toISOString(), level: 'INFO', message: `Executing test suite '${artifact.name}'` },
        { timestamp: new Date().toISOString(), level: 'INFO', message: 'Executed 120 test cases. Passed: 118, Failed: 2' },
        { timestamp: new Date().toISOString(), level: 'INFO', message: 'Calculated Hallucination Rate: 0.8% (Target < 1.0% - PASSED)' },
      ],
      trace: [
        { stepId: 'step-fixtures', name: 'Load Golden Datasets', durationMs: 40, status: 'COMPLETED' },
        { stepId: 'step-eval', name: 'Execute Contract Assertions', durationMs: 260, status: 'COMPLETED' },
        { stepId: 'step-report', name: 'Generate Accuracy Matrix', durationMs: 80, status: 'COMPLETED' },
      ],
      diagnostics: [
        'Accuracy score: 98.3%',
        'Zero regressions against baseline v1',
      ],
    }
  },

  renderEditor: () => {
    return (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'var(--background)',
          color: 'var(--foreground)',
        }}
      >
        <div style={{ textAlign: 'center', maxWidth: 480, padding: 20 }}>
          <FlaskConical size={48} style={{ color: '#8b5cf6', margin: '0 auto 12px' }} />
          <h3 style={{ margin: '0 0 6px', fontSize: '1.1rem', fontWeight: 800 }}>Test Studio Workbench</h3>
          <p style={{ margin: 0, fontSize: '0.76rem', color: 'var(--muted-foreground)' }}>
            Configure golden test fixtures, schema contract assertions, chaos fault injection gates, and automated hallucination evaluations.
          </p>
        </div>
      </div>
    )
  },
}
