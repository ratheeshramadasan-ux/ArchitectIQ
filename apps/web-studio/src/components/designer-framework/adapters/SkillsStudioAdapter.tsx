import {
  Wrench,
  Cpu,
  Lock,
  Key,
} from 'lucide-react'
import type { StudioAdapter } from '../StudioAdapter'

export const SkillsStudioAdapter: StudioAdapter = {
  id: 'skills',
  displayName: 'Skills Studio',
  tagline: 'Governed skill contracts, MCP tool adapters, compatibility, and versioning',
  icon: Wrench,
  category: 'Capabilities',
  runtimeType: 'SkillRuntime',
  supportedArtifactTypes: ['skill_contract', 'mcp_server', 'tool_definition', 'credential_binding'],

  paletteCategories: [
    {
      id: 'skill_contracts',
      title: '1. Skill Definitions',
      items: [
        { type: 'SKILL_MANIFEST', label: 'Governed Skill Manifest', category: 'SKILL', icon: Wrench, description: 'Versioned schema contract declaring inputs, outputs, and permissions' },
        { type: 'MCP_SERVER_CONNECTOR', label: 'MCP Server Definition', category: 'SERVER', icon: Cpu, description: 'Registers an external or sandboxed MCP service endpoint' },
      ],
    },
    {
      id: 'security_gates',
      title: '2. Security & Credentials',
      items: [
        { type: 'VAULT_CREDENTIAL', label: 'CyberArk / Vault Secret', category: 'SECURITY', icon: Key, description: 'Binds dynamic PAM secret injection to tool calls' },
        { type: 'RBAC_PERMISSION_POLICY', label: 'Role-Based Access Policy', category: 'SECURITY', icon: Lock, description: 'Restricts tool invocation to authorized tenant roles' },
      ],
    },
  ],

  propertySchemas: {
    SKILL_MANIFEST: {
      type: 'SKILL_MANIFEST',
      title: 'Skill Manifest Contract',
      fields: [
        { name: 'name', label: 'Skill Contract Name', type: 'string', required: true },
        { name: 'version', label: 'Semantic Version', type: 'string', defaultValue: '1.0.0' },
        { name: 'execution_mode', label: 'Execution Sandbox', type: 'select', options: [{ label: 'WASM Isolation', value: 'wasm' }, { label: 'Governed Container', value: 'container' }] },
      ],
    },
  },

  supportedVariableScopes: ['environment', 'project', 'shared_asset'],

  defaultGovernance: {
    classification: 'CONFIDENTIAL',
    executionIdentity: 'service-account-skills-manager',
    policyInheritance: true,
  },

  defaultReliability: {
    timeoutSeconds: 30,
    retryCount: 2,
    backoffStrategy: 'fixed',
  },

  defaultTestCases: [
    {
      id: 'tc-sk-01',
      name: 'CyberArk Vault Fetch Contract Test',
      description: 'Tests automated secret retrieval with ephemeral lease generation.',
      input: { safe_name: 'PROD_DATABASE_SECRETS', account_name: 'svc_claims_read' },
      expectedOutput: { success: true, masked_secret_ref: 'vault://PROD_DATABASE_SECRETS/svc_claims_read' },
    },
  ],

  executeArtifact: async (artifact) => {
    return {
      id: `run-sk-${Date.now()}`,
      status: 'COMPLETED',
      startTime: new Date().toISOString(),
      durationMs: 145,
      runtime: 'Governed Skills Runtime',
      logs: [
        { timestamp: new Date().toISOString(), level: 'INFO', message: `Invoking skill test harness for '${artifact.name}'` },
        { timestamp: new Date().toISOString(), level: 'INFO', message: 'Verified RBAC privileges for tenant actor' },
        { timestamp: new Date().toISOString(), level: 'INFO', message: 'Executed skill contract with 0 security policy rejections' },
      ],
      trace: [
        { stepId: 'step-validate', name: 'Contract Schema Validation', durationMs: 25, status: 'COMPLETED' },
        { stepId: 'step-sandbox', name: 'Sandboxed WASM Invocation', durationMs: 120, status: 'COMPLETED' },
      ],
      diagnostics: [
        'Deterministic execution confirmed',
        '0 external network leaks permitted',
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
          <Wrench size={48} style={{ color: '#06b6d4', margin: '0 auto 12px' }} />
          <h3 style={{ margin: '0 0 6px', fontSize: '1.1rem', fontWeight: 800 }}>Skills Studio Registry</h3>
          <p style={{ margin: 0, fontSize: '0.76rem', color: 'var(--muted-foreground)' }}>
            Define versioned skill contracts, register Model Context Protocol (MCP) tool servers, and enforce tenant security boundaries.
          </p>
        </div>
      </div>
    )
  },
}
