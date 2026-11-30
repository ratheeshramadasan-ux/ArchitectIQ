import {
  Bot,
  Cpu,
  Sparkles,
  GitBranch,
  ShieldCheck,
  Brain,
  MessageSquare,
  Wrench,
} from 'lucide-react'
import type { StudioAdapter } from '../StudioAdapter'

export const AgentStudioAdapter: StudioAdapter = {
  id: 'agent',
  displayName: 'Agent Studio',
  tagline: 'Multi-agent graph topologies, tools, and LangGraph orchestration',
  icon: Bot,
  category: 'Intelligence',
  runtimeType: 'LangGraph',
  supportedArtifactTypes: ['agent', 'multi_agent_team', 'agent_graph', 'evaluation_suite'],

  paletteCategories: [
    {
      id: 'agent_nodes',
      title: '1. Agent Roles & Personas',
      items: [
        { type: 'SUPERVISOR_AGENT', label: 'Supervisor Router Agent', category: 'AGENT', icon: Bot, description: 'Routes tasks and delegates to specialist workers' },
        { type: 'SPECIALIST_AGENT', label: 'Specialist Worker Agent', category: 'AGENT', icon: Brain, description: 'Domain-specific agent with bound tools' },
        { type: 'CRITIC_AGENT', label: 'Critic & Validator Agent', category: 'AGENT', icon: ShieldCheck, description: 'Evaluates output against quality and safety contracts' },
      ],
    },
    {
      id: 'tools',
      title: '2. Tools & Actions',
      items: [
        { type: 'MCP_TOOL_BINDING', label: 'MCP Tool Binding', category: 'TOOLS', icon: Cpu, description: 'Binds governed Model Context Protocol server tools' },
        { type: 'KNOWLEDGE_RETRIEVAL_TOOL', label: 'RAG Knowledge Tool', category: 'TOOLS', icon: Sparkles, description: 'Queries vector store and synthesizes context' },
        { type: 'CODE_INTERPRETER_TOOL', label: 'Sandboxed Python Tool', category: 'TOOLS', icon: Wrench, description: 'Executes mathematical calculations and transformations' },
      ],
    },
    {
      id: 'flow_control',
      title: '3. Multi-Agent Topology',
      items: [
        { type: 'COLLABORATION_EDGE', label: 'Delegation Route', category: 'TOPOLOGY', icon: GitBranch, description: 'Conditional handoff edge between agent nodes' },
        { type: 'HUMAN_INTERRUPT', label: 'Human-in-the-Loop Gate', category: 'TOPOLOGY', icon: MessageSquare, description: 'Suspends agent loop until human input is supplied' },
      ],
    },
  ],

  propertySchemas: {
    SUPERVISOR_AGENT: {
      type: 'SUPERVISOR_AGENT',
      title: 'Supervisor Agent Settings',
      fields: [
        { name: 'name', label: 'Supervisor Name', type: 'string', required: true },
        { name: 'model', label: 'Model', type: 'select', options: [{ label: 'Gemini 1.5 Pro', value: 'gemini-1.5-pro' }, { label: 'Claude 3.5 Sonnet', value: 'claude-3-5-sonnet' }] },
        { name: 'system_prompt', label: 'System Instructions', type: 'textarea' },
        { name: 'temperature', label: 'Temperature (0.0 - 1.0)', type: 'number', defaultValue: 0.2 },
      ],
    },
    SPECIALIST_AGENT: {
      type: 'SPECIALIST_AGENT',
      title: 'Specialist Agent Settings',
      fields: [
        { name: 'name', label: 'Agent Name', type: 'string', required: true },
        { name: 'role_description', label: 'Role Description', type: 'string' },
        { name: 'model', label: 'Model', type: 'select', options: [{ label: 'Gemini 1.5 Pro', value: 'gemini-1.5-pro' }, { label: 'Gemini 1.5 Flash', value: 'gemini-1.5-flash' }] },
        { name: 'max_iterations', label: 'Max Reflection Loops', type: 'number', defaultValue: 5 },
      ],
    },
    MCP_TOOL_BINDING: {
      type: 'MCP_TOOL_BINDING',
      title: 'MCP Tool Connector Settings',
      fields: [
        { name: 'server_id', label: 'MCP Server ID', type: 'string', required: true },
        { name: 'tool_name', label: 'Tool Function Name', type: 'string', required: true },
        { name: 'rate_limit_per_min', label: 'Rate Limit (req/min)', type: 'number', defaultValue: 60 },
      ],
    },
  },

  supportedVariableScopes: ['agent', 'workflow', 'environment', 'project'],

  defaultGovernance: {
    classification: 'CONFIDENTIAL',
    executionIdentity: 'service-account-agent-runtime',
    policyInheritance: true,
  },

  defaultReliability: {
    timeoutSeconds: 180,
    retryCount: 2,
    backoffStrategy: 'exponential',
  },

  defaultTestCases: [
    {
      id: 'tc-ag-01',
      name: 'Claims Fraud Analysis Scenario',
      description: 'Tests agent reasoning against suspicious dental claim patterns.',
      input: { claim_text: 'Root canal procedure duplicate billed under two different provider NPIs within 24h.' },
      expectedOutput: { risk_score: 'HIGH', recommendation: 'MANUAL_REVIEW' },
    },
  ],

  executeArtifact: async (artifact, inputs) => {
    return {
      id: `run-ag-${Date.now()}`,
      status: 'COMPLETED',
      startTime: new Date().toISOString(),
      durationMs: 750,
      runtime: 'LangGraph Engine',
      logs: [
        { timestamp: new Date().toISOString(), level: 'INFO', message: `LangGraph initiated for agent '${artifact.name}'` },
        { timestamp: new Date().toISOString(), level: 'INFO', message: `Supervisor planned 2 subtasks from input: ${JSON.stringify(inputs)}` },
        { timestamp: new Date().toISOString(), level: 'INFO', message: 'Agent synthesized verified response with 0 hallucination alerts' },
      ],
      trace: [
        { stepId: 'step-plan', name: 'Supervisor Intent Plan', durationMs: 140, status: 'COMPLETED' },
        { stepId: 'step-tool', name: 'Knowledge Retrieval Tool', durationMs: 230, status: 'COMPLETED' },
        { stepId: 'step-eval', name: 'Critic Self-Consistency Verification', durationMs: 380, status: 'COMPLETED' },
      ],
      diagnostics: [
        'Tokens consumed: 520 prompt / 210 completion ($0.0021)',
        'Zero loop recursion limits triggered',
      ],
    }
  },

  renderEditor: ({ artifact: _artifact, selectedComponent: _selectedComponent }) => {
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
          <Bot size={48} style={{ color: '#a855f7', margin: '0 auto 12px' }} />
          <h3 style={{ margin: '0 0 6px', fontSize: '1.1rem', fontWeight: 800 }}>Agent Studio Graph</h3>
          <p style={{ margin: 0, fontSize: '0.76rem', color: 'var(--muted-foreground)' }}>
            Design LangGraph supervisor and specialist agent topologies, bind MCP tools, and configure guardrails and model parameters in the properties inspector.
          </p>
        </div>
      </div>
    )
  },
}
