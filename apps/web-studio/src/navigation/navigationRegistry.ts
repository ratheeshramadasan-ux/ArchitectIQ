import {
  Activity,
  AlertTriangle,
  AppWindow,
  BarChart3,
  BookOpen,
  Bot,
  Boxes,
  Building2,
  CalendarClock,
  CheckSquare,
  ClipboardCheck,
  Cpu,
  CreditCard,
  Database,
  FileText,
  FlaskConical,
  FolderTree,
  Gauge,
  GitBranch,
  GitMerge,
  HardDrive,
  HeartPulse,
  KeyRound,
  Layers3,
  LayoutDashboard,
  ListTodo,
  LockKeyhole,
  Mail,
  Network,
  PackageCheck,
  Palette,
  Play,
  RefreshCw,
  Rocket,
  Server,
  Settings2,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Terminal,
  Users,
  Video as VideoIcon,
  Workflow,
  Wrench,
  type LucideIcon,
} from 'lucide-react'

export interface NavDestination {
  id: string
  name: string
  icon: LucideIcon
  route: string
  group: string
  badge?: string
  aliases?: string[]
  keywords?: string[]
  description?: string
}

export interface NavGroupDefinition {
  id: string
  title: string
  icon?: LucideIcon
  items: NavDestination[]
}

/**
 * ArchitectIQ Canonical Global Navigation Registry V5.0
 * 8 Primary Groups + 50 Grouped Destinations + 1 Fixed Appearance Destination = 51 Canonical Destinations
 */
export const CANONICAL_NAVIGATION_GROUPS: NavGroupDefinition[] = [
  {
    id: 'home-workspace',
    title: 'HOME & WORKSPACE',
    items: [
      {
        id: 'dashboard',
        name: 'Dashboard',
        icon: LayoutDashboard,
        route: 'Dashboard',
        group: 'HOME & WORKSPACE',
        keywords: ['home', 'overview', 'summary', 'metrics', 'kpi'],
        description: 'Operational overview, high-level throughput, and automation health metrics.',
      },
      {
        id: 'workspaces-folders',
        name: 'Workspaces & Folders',
        icon: FolderTree,
        route: 'Workspaces & Folders',
        group: 'HOME & WORKSPACE',
        aliases: ['Folders & Hierarchy', 'Workspace Management', 'Explorer', 'Projects'],
        keywords: ['folders', 'projects', 'hierarchy', 'tree', 'organization', 'files'],
        description: 'Hierarchical workspace and project folder governance.',
      },
      {
        id: 'artifacts-registry',
        name: 'Artifacts Registry',
        icon: Boxes,
        route: 'Artifacts Registry',
        group: 'HOME & WORKSPACE',
        keywords: ['artifacts', 'packages', 'templates', 'reusable', 'catalog'],
        description: 'Centralized registry for reusable components, templates, and libraries.',
      },
      {
        id: 'my-tasks',
        name: 'My Tasks',
        icon: ListTodo,
        route: 'My Tasks',
        group: 'HOME & WORKSPACE',
        aliases: ['Approvals', 'Pending Approvals'],
        keywords: ['tasks', 'approvals', 'inbox', 'assigned', 'review'],
        description: 'Human-in-the-loop work queue and pending approvals inbox.',
      },
    ],
  },
  {
    id: 'design-development',
    title: 'DESIGN & DEVELOPMENT',
    items: [
      {
        id: 'flow-studio',
        name: 'Flow Studio',
        icon: Workflow,
        route: 'Flow Studio',
        group: 'DESIGN & DEVELOPMENT',
        aliases: ['Universal Designer'],
        keywords: ['canvas', 'flow', 'workflow', 'visual', 'designer', 'bpm', 'process'],
        description: 'Next-generation visual orchestration and workflow designer.',
      },
      {
        id: 'capture-studio',
        name: 'Process Capture Studio',
        icon: VideoIcon,
        route: 'Process Capture Studio',
        group: 'DESIGN & DEVELOPMENT',
        aliases: ['Capture Studio'],
        keywords: ['capture', 'recorder', 'windows', 'agent', 'events', 'recording'],
        description: 'Desktop process recorder and visual activity capture studio.',
      },
      {
        id: 'agent-studio',
        name: 'Agent Studio',
        icon: Bot,
        route: 'Agent Studio',
        group: 'DESIGN & DEVELOPMENT',
        aliases: ['Agent Builder'],
        keywords: ['ai', 'agent', 'copilot', 'llm', 'autonomous', 'agents'],
        description: 'Autonomous AI agent authoring and multi-agent coordination.',
      },
      {
        id: 'app-studio',
        name: 'App Studio',
        icon: AppWindow,
        route: 'App Studio',
        group: 'DESIGN & DEVELOPMENT',
        keywords: ['apps', 'ui', 'forms', 'screens', 'portals'],
        description: 'Enterprise low-code app builder and operator portal designer.',
      },
      {
        id: 'document-studio',
        name: 'Document Studio',
        icon: FileText,
        route: 'Document Studio',
        group: 'DESIGN & DEVELOPMENT',
        keywords: ['idp', 'ocr', 'documents', 'extraction', 'pdf', 'forms'],
        description: 'Intelligent document processing and structured extraction.',
      },
      {
        id: 'knowledge-studio',
        name: 'Knowledge Studio',
        icon: Database,
        route: 'Knowledge Studio',
        group: 'DESIGN & DEVELOPMENT',
        keywords: ['rag', 'vector', 'knowledge', 'embeddings', 'corpora'],
        description: 'Enterprise vector index, knowledge grounding, and RAG builder.',
      },
      {
        id: 'skills-studio',
        name: 'Skills Studio',
        icon: Wrench,
        route: 'Skills Studio',
        group: 'DESIGN & DEVELOPMENT',
        keywords: ['skills', 'tools', 'plugins', 'functions', 'extensions'],
        description: 'Reusable skills, agent capabilities, and function libraries.',
      },
      {
        id: 'test-studio',
        name: 'Test Studio',
        icon: FlaskConical,
        route: 'Test Studio',
        group: 'DESIGN & DEVELOPMENT',
        keywords: ['test', 'qa', 'testing', 'suites', 'assertions', 'benchmarks'],
        description: 'Automated test suite creation and regression benchmarking.',
      },
      {
        id: 'data-manager',
        name: 'Data Manager',
        icon: Database,
        route: 'Data Manager',
        group: 'DESIGN & DEVELOPMENT',
        aliases: ['Data Service'],
        keywords: ['data', 'tables', 'entities', 'schema', 'records', 'database'],
        description: 'Built-in relational data entities and schema management.',
      },
      {
        id: 'mail-manager',
        name: 'Mail Manager',
        icon: Mail,
        route: 'Mail Manager',
        group: 'DESIGN & DEVELOPMENT',
        aliases: ['Mail Management'],
        keywords: ['mail', 'email', 'inbox', 'smtp', 'imap', 'exchange', 'outlook'],
        description: 'Integrated corporate mail connectors and inbox processing.',
      },
      {
        id: 'application-registry',
        name: 'Application Registry',
        icon: AppWindow,
        route: 'Application Registry',
        group: 'DESIGN & DEVELOPMENT',
        keywords: ['applications', 'catalog', 'systems', 'desktop', 'web-apps'],
        description: 'Registered system targets and UI selector libraries.',
      },
    ],
  },
  {
    id: 'deployment-releases',
    title: 'DEPLOYMENT & RELEASES',
    items: [
      {
        id: 'release-manager',
        name: 'Release Manager',
        icon: Rocket,
        route: 'Release Manager',
        group: 'DEPLOYMENT & RELEASES',
        keywords: ['release', 'deploy', 'versions', 'promote', 'production'],
        description: 'Release orchestration and multi-tenant environment promotions.',
      },
      {
        id: 'deployment-pipelines',
        name: 'Deployment Pipelines',
        icon: GitBranch,
        route: 'Deployment Pipelines',
        group: 'DEPLOYMENT & RELEASES',
        keywords: ['cicd', 'pipelines', 'git', 'stages', 'gates'],
        description: 'Automated CI/CD build, verification, and deployment pipelines.',
      },
      {
        id: 'packages-versions',
        name: 'Packages & Versions',
        icon: PackageCheck,
        route: 'Packages & Versions',
        group: 'DEPLOYMENT & RELEASES',
        keywords: ['packages', 'nuget', 'npm', 'builds', 'semver'],
        description: 'Immutable versioned automation package repository.',
      },
    ],
  },
  {
    id: 'operations-orchestration',
    title: 'OPERATIONS & ORCHESTRATION',
    items: [
      {
        id: 'execution-center',
        name: 'Execution Center',
        icon: Play,
        route: 'Execution Center',
        group: 'OPERATIONS & ORCHESTRATION',
        aliases: ['Jobs & Executions', 'Run & Operate'],
        keywords: ['jobs', 'executions', 'runs', 'live', 'temporal', 'orchestration'],
        description: 'Real-time job execution control and Temporal workflow tracing.',
      },
      {
        id: 'queues-transactions',
        name: 'Queues & Transactions',
        icon: Layers3,
        route: 'Queues & Transactions',
        group: 'OPERATIONS & ORCHESTRATION',
        keywords: ['queues', 'transactions', 'fifo', 'work-items', 'dispatch'],
        description: 'High-throughput transactional work queues and item dispatcher.',
      },
      {
        id: 'schedules-triggers',
        name: 'Schedules & Triggers',
        icon: CalendarClock,
        route: 'Schedules & Triggers',
        group: 'OPERATIONS & ORCHESTRATION',
        aliases: ['Schedules'],
        keywords: ['schedules', 'cron', 'triggers', 'timers', 'webhooks'],
        description: 'Time-based cron scheduling and event-driven trigger registry.',
      },
      {
        id: 'human-tasks-approvals',
        name: 'Human Tasks & Approvals',
        icon: CheckSquare,
        route: 'Human Tasks & Approvals',
        group: 'OPERATIONS & ORCHESTRATION',
        aliases: ['Queues & Approvals'],
        keywords: ['human', 'tasks', 'approvals', 'signatures', 'escalations'],
        description: 'Operations task distribution and approval governance.',
      },
      {
        id: 'runners-workers',
        name: 'Runners & Workers',
        icon: Cpu,
        route: 'Runners & Workers',
        group: 'OPERATIONS & ORCHESTRATION',
        keywords: ['runners', 'workers', 'hosts', 'vms', 'capacity', 'daemons'],
        description: 'Execution runner fleet, bot worker hosts, and capacity balancing.',
      },
      {
        id: 'asset-management',
        name: 'Asset Management',
        icon: KeyRound,
        route: 'Asset Management',
        group: 'OPERATIONS & ORCHESTRATION',
        aliases: ['Assets & Credentials', 'Assets'],
        keywords: ['assets', 'credentials', 'vault', 'secrets', 'passwords'],
        description: 'Encrypted asset repository and enterprise credential vaults.',
      },
    ],
  },
  {
    id: 'monitoring-analytics',
    title: 'MONITORING & ANALYTICS',
    items: [
      {
        id: 'observability-dashboard',
        name: 'Observability Dashboard',
        icon: Activity,
        route: 'Observability Dashboard',
        group: 'MONITORING & ANALYTICS',
        aliases: ['Observability Console', 'Monitoring', 'Monitor & Analyse'],
        keywords: ['observability', 'telemetry', 'traces', 'metrics', 'health'],
        description: 'Live platform telemetry, distributed tracing, and health metrics.',
      },
      {
        id: 'sla-performance',
        name: 'SLA & Performance',
        icon: Gauge,
        route: 'SLA & Performance',
        group: 'MONITORING & ANALYTICS',
        keywords: ['sla', 'slo', 'latency', 'performance', 'throughput'],
        description: 'Service level agreements, latency monitoring, and SLA attainment.',
      },
      {
        id: 'incidents-alerts',
        name: 'Incidents & Alerts',
        icon: AlertTriangle,
        route: 'Incidents & Alerts',
        group: 'MONITORING & ANALYTICS',
        keywords: ['incidents', 'alerts', 'alarms', 'pager', 'failures'],
        description: 'Automated alert routing, anomaly detection, and incident triaging.',
      },
      {
        id: 'support-runbooks',
        name: 'Support & Runbooks',
        icon: BookOpen,
        route: 'Support & Runbooks',
        group: 'MONITORING & ANALYTICS',
        keywords: ['runbooks', 'sop', 'support', 'docs', 'procedures'],
        description: 'Standard operating procedures and operational runbook guides.',
      },
      {
        id: 'analytics-reports',
        name: 'Analytics & Reports',
        icon: BarChart3,
        route: 'Analytics & Reports',
        group: 'MONITORING & ANALYTICS',
        keywords: ['analytics', 'reports', 'roi', 'savings', 'trends'],
        description: 'Automation ROI metrics, capacity forecasts, and executive reports.',
      },
    ],
  },
  {
    id: 'administration',
    title: 'ADMINISTRATION',
    items: [
      {
        id: 'org-tenants',
        name: 'Organization & Tenants',
        icon: Building2,
        route: 'Organization & Tenants',
        group: 'ADMINISTRATION',
        aliases: [
          'Manage Organizations & Tenants',
          'Manage Organization and Tenant',
          'Manage Organization & Tenant',
          'Manage Organizations',
          'Tenants',
          'Manage Tenants',
        ],
        keywords: ['organization', 'tenants', 'multitenancy', 'enterprises'],
        description: 'Enterprise organization governance and multi-tenant partitioning.',
      },
      {
        id: 'capture-admin',
        name: 'Process Capture Administration',
        icon: ShieldCheck,
        route: 'Process Capture Administration',
        group: 'ADMINISTRATION',
        keywords: ['agent', 'installer', 'msi', 'tokens', 'capture-admin'],
        description: 'Desktop capture agent enrollment, certificates, and token distribution.',
      },
      {
        id: 'environments',
        name: 'Environments',
        icon: GitMerge,
        route: 'Environments',
        group: 'ADMINISTRATION',
        aliases: ['Environment Settings', 'Tenant Environments'],
        keywords: ['environments', 'dev', 'stage', 'prod', 'staging'],
        description: 'Lifecycle stages, isolated environments, and environment parameters.',
      },
      {
        id: 'users-groups-teams',
        name: 'Users, Groups & Teams',
        icon: Users,
        route: 'Users, Groups & Teams',
        group: 'ADMINISTRATION',
        aliases: ['Groups & Teams', 'Users & Access', 'User Directory'],
        keywords: ['users', 'groups', 'teams', 'directory', 'members'],
        description: 'User access directory, departmental groups, and team permissions.',
      },
      {
        id: 'roles-permissions',
        name: 'Roles & Permissions',
        icon: LockKeyhole,
        route: 'Roles & Permissions',
        group: 'ADMINISTRATION',
        aliases: ['Role Catalog', 'Build Custom Role', 'Permission Matrix'],
        keywords: ['rbac', 'roles', 'permissions', 'privileges', 'policies'],
        description: 'Granular Role-Based Access Control (RBAC) and security catalogs.',
      },
      {
        id: 'identity-sso',
        name: 'Identity & SSO',
        icon: Network,
        route: 'Identity & SSO',
        group: 'ADMINISTRATION',
        aliases: ['Identity Providers', 'Map IdP Groups', 'SSO & Mapping'],
        keywords: ['sso', 'saml', 'oidc', 'okta', 'azure', 'idp'],
        description: 'Single Sign-On (SSO), Identity Providers, and directory sync.',
      },
      {
        id: 'integrations-mcp',
        name: 'Integrations & MCP',
        icon: Database,
        route: 'Integrations & MCP',
        group: 'ADMINISTRATION',
        aliases: [
          'Connected Systems & MCP',
          'Connected Systems',
          'Bot Agents',
          '6. Integrations',
        ],
        keywords: ['mcp', 'integrations', 'connectors', 'rest', 'sap', 'salesforce'],
        description: 'Model Context Protocol (MCP) servers and third-party integrations.',
      },
      {
        id: 'repositories-apis',
        name: 'Repositories & APIs',
        icon: Terminal,
        route: 'Repositories & APIs',
        group: 'ADMINISTRATION',
        aliases: ['Repositories & Artifacts', 'Code Repositories', 'API & Webhooks'],
        keywords: ['api', 'repositories', 'git', 'swagger', 'webhooks', 'endpoints'],
        description: 'Source code repositories, OpenAPI schemas, and platform APIs.',
      },
      {
        id: 'compute-capacity',
        name: 'Compute & Capacity',
        icon: Server,
        route: 'Compute & Capacity',
        group: 'ADMINISTRATION',
        keywords: ['compute', 'capacity', 'clusters', 'kubernetes', 'nodes'],
        description: 'Compute allocation, execution clusters, and auto-scaling rules.',
      },
      {
        id: 'licensing-usage',
        name: 'Licensing & Usage',
        icon: CreditCard,
        route: 'Licensing & Usage',
        group: 'ADMINISTRATION',
        keywords: ['licensing', 'usage', 'seats', 'billing', 'quota'],
        description: 'Platform subscription tiers, seat licensing, and resource quotas.',
      },
    ],
  },
  {
    id: 'governance-security',
    title: 'GOVERNANCE & SECURITY',
    items: [
      {
        id: 'governance-console',
        name: 'Governance Console',
        icon: ShieldCheck,
        route: 'Governance Console',
        group: 'GOVERNANCE & SECURITY',
        aliases: ['Governance'],
        keywords: ['governance', 'compliance', 'guardrails', 'standards'],
        description: 'Platform automation policies, rule enforcement, and posture review.',
      },
      {
        id: 'audit-logs',
        name: 'Activity Audit Logs',
        icon: FileText,
        route: 'Activity Audit Logs',
        group: 'GOVERNANCE & SECURITY',
        aliases: ['Audit Logs', 'Audit & Logs', 'Audit & Log'],
        keywords: ['audit', 'logs', 'forensics', 'tamper-evident', 'history'],
        description: 'Immutable, tamper-evident audit logging for every platform action.',
      },
      {
        id: 'security-policies-mfa',
        name: 'Security Policies & MFA',
        icon: KeyRound,
        route: 'Security Policies & MFA',
        group: 'GOVERNANCE & SECURITY',
        keywords: ['security', 'mfa', 'ip', 'allowlist', 'zero-trust'],
        description: 'Zero-trust network access, MFA enforcement, and authentication rules.',
      },
      {
        id: 'data-protection-pii',
        name: 'Data Protection & PII',
        icon: ShieldAlert,
        route: 'Data Protection & PII',
        group: 'GOVERNANCE & SECURITY',
        keywords: ['pii', 'gdpr', 'privacy', 'masking', 'redaction'],
        description: 'PII detection, automated variable masking, and data loss prevention.',
      },
      {
        id: 'ai-governance',
        name: 'AI Model Governance',
        icon: Sparkles,
        route: 'AI Model Governance',
        group: 'GOVERNANCE & SECURITY',
        keywords: ['ai-governance', 'llm', 'guardrails', 'moderation', 'safety'],
        description: 'Model risk management, safety guardrails, and hallucination filters.',
      },
      {
        id: 'compliance-attestation',
        name: 'Compliance & Attestation',
        icon: ClipboardCheck,
        route: 'Compliance & Attestation',
        group: 'GOVERNANCE & SECURITY',
        keywords: ['compliance', 'soc2', 'iso', 'attestation', 'evidence'],
        description: 'SOC 2 Type II, ISO 27001, and automated compliance attestation.',
      },
    ],
  },
  {
    id: 'platform-management',
    title: 'PLATFORM MANAGEMENT',
    items: [
      {
        id: 'platform-control-center',
        name: 'Platform Control Center',
        icon: HeartPulse,
        route: 'Platform Control Center',
        group: 'PLATFORM MANAGEMENT',
        aliases: ['Platform Administration'],
        keywords: ['control-plane', 'fleet', 'super-admin', 'nodes'],
        description: 'Global control plane for multi-cluster operations and system nodes.',
      },
      {
        id: 'platform-overview-health',
        name: 'Platform Overview & Health',
        icon: Activity,
        route: 'Platform Overview & Health',
        group: 'PLATFORM MANAGEMENT',
        keywords: ['health', 'uptime', 'status', 'services', 'dependencies'],
        description: 'Real-time microservice status, dependency matrix, and heartbeat monitor.',
      },
      {
        id: 'infrastructure-inventory',
        name: 'Infrastructure Inventory',
        icon: HardDrive,
        route: 'Infrastructure Inventory',
        group: 'PLATFORM MANAGEMENT',
        aliases: ['Tenant Fleet'],
        keywords: ['inventory', 'servers', 'databases', 'storage', 'hosts'],
        description: 'Physical and virtual resource inventory across cloud regions.',
      },
      {
        id: 'background-jobs',
        name: 'Background Jobs & Maintenance',
        icon: RefreshCw,
        route: 'Background Jobs & Maintenance',
        group: 'PLATFORM MANAGEMENT',
        keywords: ['jobs', 'maintenance', 'cleanup', 'tasks', 'backups'],
        description: 'Platform maintenance windows, garbage collection, and backup sync.',
      },
      {
        id: 'platform-config-flags',
        name: 'Platform Configuration & Flags',
        icon: Settings2,
        route: 'Platform Configuration & Flags',
        group: 'PLATFORM MANAGEMENT',
        keywords: ['flags', 'toggles', 'config', 'settings', 'features'],
        description: 'Central dynamic feature flags and global system configurations.',
      },
    ],
  },
]

/**
 * Canonical Appearance & Footer Destination (Total: 50 grouped + 1 footer = 51)
 */
export const CANONICAL_FOOTER_DESTINATIONS: NavDestination[] = [
  {
    id: 'theme-icons',
    name: 'Theme / Icons',
    icon: Palette,
    route: 'Theme / Icons',
    group: 'APPEARANCE & SYSTEM',
    keywords: ['theme', 'icons', 'appearance', 'dark', 'light', 'glass', 'colors', 'density'],
    description: 'Universal theme engine, colorways, iconography styles, and workspace density.',
  },
]

/**
 * Flattened list of all 51 canonical destinations
 */
export const ALL_CANONICAL_DESTINATIONS: NavDestination[] = [
  ...CANONICAL_NAVIGATION_GROUPS.flatMap(group => group.items),
  ...CANONICAL_FOOTER_DESTINATIONS,
]

/**
 * Destination count assertion: Exactly 51 destinations
 */
export const TOTAL_CANONICAL_DESTINATIONS_COUNT = ALL_CANONICAL_DESTINATIONS.length

/**
 * Resolves any route name or alias back to the canonical destination
 */
export function resolveCanonicalDestination(target: string): NavDestination | undefined {
  if (!target) return undefined
  const cleaned = target.trim().toLowerCase()
  return ALL_CANONICAL_DESTINATIONS.find(
    dest =>
      dest.name.toLowerCase() === cleaned ||
      dest.route.toLowerCase() === cleaned ||
      dest.id.toLowerCase() === cleaned ||
      dest.aliases?.some(alias => alias.toLowerCase() === cleaned)
  )
}

/**
 * Filters destinations by search term across title, group, aliases, and keywords
 */
export function searchCanonicalDestinations(query: string): NavDestination[] {
  if (!query || !query.trim()) return ALL_CANONICAL_DESTINATIONS
  const term = query.trim().toLowerCase()
  return ALL_CANONICAL_DESTINATIONS.filter(dest => {
    if (dest.name.toLowerCase().includes(term)) return true
    if (dest.group.toLowerCase().includes(term)) return true
    if (dest.description?.toLowerCase().includes(term)) return true
    if (dest.keywords?.some(kw => kw.toLowerCase().includes(term))) return true
    if (dest.aliases?.some(alias => alias.toLowerCase().includes(term))) return true
    return false
  })
}
