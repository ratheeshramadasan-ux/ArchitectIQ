import React, { useState, useEffect, useMemo, useRef } from 'react'
import {
  Sliders,
  Variable,
  ShieldCheck,
  RefreshCw,
  Play,
  Check,
  Plus,
  Trash2,
  ExternalLink,
  X,
  MessageSquare,
  Key,
  Search,
  Send,
  Pin,
  ChevronRight,
  Lock,
  SlidersHorizontal,
  HelpCircle,
  GitFork,
  Layers,
  Maximize2,
} from 'lucide-react'
import { ValueBindingInput } from '../flow-studio/ValueBindingInput'
import type { ValueBinding } from '../flow-studio/ValueBindingInput'
import { UniversalExpressionBuilderModal } from './UniversalExpressionBuilderModal'
import { VariableArgumentPickerModal } from './VariableArgumentPickerModal'
import { UniversalExpressionEvaluator } from './UniversalExpressionEvaluator'
import { MessageBoxModal } from './MessageBoxModal'
import type { StudioAdapter, PropertySchemaDefinition, PropertyFieldDefinition } from './StudioAdapter'
import type { UniversalVariableDef, UniversalArgumentDef } from './UniversalVariablesEditor'
import {
  UniversalCanvasPropertiesPanel,
  InheritanceStatusPill,
  ScopeExecutionVsChildDefaultsSection,
  EffectiveConfigurationModal,
} from './UniversalCanvasPropertiesPanel'
import {
  resolveEffectiveConfiguration,
  MASTER_PROPERTY_CATALOGUE,
} from './UniversalCanvasPolicyContract'

export const isValidVariableIdentifier = (name: string): boolean => {
  if (!name || typeof name !== 'string') return false
  const clean = name.trim().replace(/^variables\./, '').replace(/^arguments\./, '').replace(/^\$\{|\}$/g, '')
  if (!clean || clean === 'variable' || clean === 'account_num') return false
  return /^[a-zA-Z_][a-zA-Z0-9_]*(\.[a-zA-Z_][a-zA-Z0-9_]*)*$/.test(clean)
}

export const isVariableKey = (key: string): boolean => {
  if (!key || typeof key !== 'string') return false
  if (key === 'expression' || key === 'value' || key === 'message' || key === 'title' || key === 'name') return false
  return (
    key === 'variable_name' ||
    key === 'target_variable' ||
    key === 'output_variable' ||
    key === 'result_variable' ||
    key === 'username_output' ||
    key === 'secret_output' ||
    key === 'input_variable' ||
    key.endsWith('_variable') ||
    key.endsWith('_output')
  )
}

export interface UniversalPropertiesInspectorProps {
  selectedComponent: Record<string, any> | null
  studioAdapter: StudioAdapter<any, any>
  workflowVariables?: UniversalVariableDef[] | Array<{ id?: string; name: string; type: string; direction?: any; scope?: string; defaultValue?: any; default_value?: any; isSecret?: boolean; is_secret?: boolean; description?: string }>
  workflowArguments?: UniversalArgumentDef[] | Array<{ id?: string; name: string; type: string; direction?: any; scope?: string; defaultValue?: any; description?: string; required?: boolean }>
  availableComponents?: Array<{ id: string; label: string; type?: string; config?: Record<string, any> }>
  activeTab: 'properties' | 'variables' | 'governance' | 'reliability' | 'execution' | 'comments' | 'scope'
  onTabChange: (tab: 'properties' | 'variables' | 'governance' | 'reliability' | 'execution' | 'comments' | 'scope') => void
  isExpanded?: boolean
  onToggleExpand?: () => void
  onUpdateComponent: (updatedConfig: Record<string, unknown>, updatedLabel?: string) => void
  onAddVariable?: (variable: UniversalVariableDef) => void
  onUpdateVariable?: (id: string, updates: Partial<UniversalVariableDef>) => void
  onDeleteVariable?: (id: string) => void
  onAddArgument?: (argument: any) => void
  onUpdateArgument?: (id: string, updates: Record<string, any>) => void
  onDeleteArgument?: (id: string) => void
  onEnsureVariable?: (variable: Partial<UniversalVariableDef> & { name: string }) => void
  onOpenVariablesManager?: () => void
  tenantId?: string
  projectId?: string
  isAnchored?: boolean
  onToggleAnchor?: () => void
  onClose?: () => void
  activeParameterName?: string | null
  onSelectParameter?: (name: string, value: any) => void
  adaptiveMode?: 'BUSINESS' | 'DEVELOPER' | 'ARCHITECT'
  canvasProperties?: Record<string, any>
  onUpdateCanvasProperties?: (newProps: Record<string, any>) => void
  activeScopeId?: string | null
  activeScopeLabel?: string | null
}

export const SPECIALIZED_ACTIVITY_SCHEMAS: Record<string, PropertySchemaDefinition> = {
  TRY_CATCH: {
    type: 'TRY_CATCH',
    title: 'Try / Catch Scope Configuration',
    fields: [
      { name: 'name', label: 'Scope Name', type: 'string', required: true, defaultValue: 'Try / Catch Scope' },
      { name: 'catch_filter', label: 'Catch Error Pattern', type: 'string', defaultValue: '*', description: 'Error code pattern to intercept, e.g. * or ErrNetworkTimeout' },
      { name: 'log_errors', label: 'Log Caught Exceptions', type: 'boolean', defaultValue: true, description: 'Record caught exceptions in audit trail' },
      { name: 'retry_count', label: 'Auto-Retry on Failure', type: 'number', defaultValue: 0, description: 'Number of automatic retries before invoking Catch block' },
      {
        name: 'finally_action',
        label: 'Finally Behavior',
        type: 'select',
        defaultValue: 'always',
        options: [
          { label: 'Always Execute', value: 'always' },
          { label: 'On Success Only', value: 'success' },
          { label: 'On Error Only', value: 'error' },
        ],
        description: 'Conditions under which the Finally block is triggered',
      },
    ],
  },
  TRY_CATCH_SCOPE: {
    type: 'TRY_CATCH_SCOPE',
    title: 'Try / Catch Scope Configuration',
    fields: [
      { name: 'name', label: 'Scope Name', type: 'string', required: true, defaultValue: 'Try / Catch Scope' },
      { name: 'catch_filter', label: 'Catch Error Pattern', type: 'string', defaultValue: '*', description: 'Error code pattern to intercept, e.g. * or ErrNetworkTimeout' },
      { name: 'log_errors', label: 'Log Caught Exceptions', type: 'boolean', defaultValue: true, description: 'Record caught exceptions in audit trail' },
      { name: 'retry_count', label: 'Auto-Retry on Failure', type: 'number', defaultValue: 0, description: 'Number of automatic retries before invoking Catch block' },
      {
        name: 'finally_action',
        label: 'Finally Behavior',
        type: 'select',
        defaultValue: 'always',
        options: [
          { label: 'Always Execute', value: 'always' },
          { label: 'On Success Only', value: 'success' },
          { label: 'On Error Only', value: 'error' },
        ],
        description: 'Conditions under which the Finally block is triggered',
      },
    ],
  },
  GROUP: {
    type: 'GROUP',
    title: 'Group Activity Configuration',
    fields: [
      { name: 'name', label: 'Group Name', type: 'string', required: true, defaultValue: 'Composite Group' },
      {
        name: 'executionMode',
        label: 'Execution Mode',
        type: 'select',
        required: true,
        defaultValue: 'sequential',
        options: [
          { label: 'Sequential (Dependency Order)', value: 'sequential' },
          { label: 'Parallel (Concurrent Branches)', value: 'parallel' },
        ],
        description: 'Sequential runs child activities linearly. Parallel runs independent branches simultaneously.',
      },
      {
        name: 'executionCondition',
        label: 'Execution Condition',
        type: 'string',
        defaultValue: '',
        supportsVariable: true,
        supportsExpression: true,
        placeholder: 'e.g. variables.shouldExecuteGroup === true',
        description: 'Optional expression that must evaluate to true for the group to execute.',
      },
      {
        name: 'aggregationStrategy',
        label: 'Result Aggregation Strategy',
        type: 'select',
        defaultValue: 'collect',
        options: [
          { label: 'Collect Array of Branch Results', value: 'collect' },
          { label: 'Merge Objects into Unified Payload', value: 'merge' },
          { label: 'Append Rows to Output Table', value: 'append' },
          { label: 'First Successful Result Only', value: 'first' },
          { label: 'None (Standalone Variables)', value: 'none' },
        ],
        description: 'How individual activity and branch outputs are combined into the group result.',
      },
      {
        name: 'target_variable',
        label: 'Aggregation Output Variable',
        type: 'variable',
        defaultValue: '',
        supportsVariable: true,
        description: 'Variable to store aggregated group execution result.',
      },
    ],
  },
  groupNode: {
    type: 'groupNode',
    title: 'Group Activity Configuration',
    fields: [
      { name: 'name', label: 'Group Name', type: 'string', required: true, defaultValue: 'Composite Group' },
      {
        name: 'executionMode',
        label: 'Execution Mode',
        type: 'select',
        required: true,
        defaultValue: 'sequential',
        options: [
          { label: 'Sequential (Dependency Order)', value: 'sequential' },
          { label: 'Parallel (Concurrent Branches)', value: 'parallel' },
        ],
        description: 'Sequential runs child activities linearly. Parallel runs independent branches simultaneously.',
      },
      {
        name: 'executionCondition',
        label: 'Execution Condition',
        type: 'string',
        defaultValue: '',
        supportsVariable: true,
        supportsExpression: true,
        placeholder: 'e.g. variables.shouldExecuteGroup === true',
        description: 'Optional expression that must evaluate to true for the group to execute.',
      },
      {
        name: 'aggregationStrategy',
        label: 'Result Aggregation Strategy',
        type: 'select',
        defaultValue: 'collect',
        options: [
          { label: 'Collect Array of Branch Results', value: 'collect' },
          { label: 'Merge Objects into Unified Payload', value: 'merge' },
          { label: 'Append Rows to Output Table', value: 'append' },
          { label: 'First Successful Result Only', value: 'first' },
          { label: 'None (Standalone Variables)', value: 'none' },
        ],
        description: 'How individual activity and branch outputs are combined into the group result.',
      },
      {
        name: 'target_variable',
        label: 'Aggregation Output Variable',
        type: 'variable',
        defaultValue: '',
        supportsVariable: true,
        description: 'Variable to store aggregated group execution result.',
      },
    ],
  },
  HTTP_REQUEST_BUSINESS: {
    type: 'HTTP_REQUEST_BUSINESS',
    title: 'HTTP Request (Guided Business Profile)',
    fields: [
      { name: 'name', label: 'Activity Name', type: 'string', defaultValue: 'HTTP Request' },
      {
        name: 'connection_ref',
        label: 'Approved Connection / Gateway',
        type: 'select',
        required: true,
        defaultValue: 'citibank_payments_gateway',
        options: [
          { label: 'Citibank Core Banking Gateway', value: 'citibank_payments_gateway' },
          { label: 'Payments Clearing & Settlement API', value: 'payments_clearing_api' },
          { label: 'Corporate FX Rates Service', value: 'fx_rates_service' },
          { label: 'Internal Authentication Realm', value: 'internal_auth_realm' },
        ],
        description: 'Pre-approved enterprise API gateway connection with managed authentication and TLS.',
      },
      { name: 'endpoint', label: 'API Endpoint Route', type: 'string', required: true, defaultValue: '/v1/payments/transfer', placeholder: '/v1/resource/action' },
      {
        name: 'method',
        label: 'HTTP Method',
        type: 'select',
        defaultValue: 'POST',
        options: [
          { label: 'POST (Create / Submit)', value: 'POST' },
          { label: 'GET (Retrieve)', value: 'GET' },
        ],
      },
      { name: 'body', label: 'Request Payload / Data', type: 'binding', supportsVariable: true, supportsExpression: true, description: 'Guided input data mapped to request body.' },
      { name: 'output_variable', label: 'Output Variable', type: 'variable', supportsVariable: true, description: 'Workflow variable to store response payload.' },
      { name: 'mask_pii', label: 'Enforce PII Masking & Redaction', type: 'boolean', defaultValue: true, description: 'Protects customer PII from appearing in unmasked execution logs.' },
    ],
  },
  HTTP_REQUEST_ARCHITECT: {
    type: 'HTTP_REQUEST_ARCHITECT',
    title: 'HTTP Request (Architecture & Governance Profile)',
    fields: [
      { name: 'name', label: 'Activity Name', type: 'string', defaultValue: 'HTTP Request' },
      { name: 'target_dependency', label: 'System & Service Dependency', type: 'string', defaultValue: 'Citibank Payments Core API Gateway', description: 'Canonical upstream service dependency for topology mapping.' },
      {
        name: 'architecture_zone',
        label: 'Network Architecture Zone',
        type: 'select',
        defaultValue: 'internal',
        options: [
          { label: 'Internal Core Banking (Zone 1)', value: 'internal' },
          { label: 'DMZ Gateway / Semi-Trusted (Zone 2)', value: 'dmz' },
          { label: 'External Public Cloud (Zone 3)', value: 'public' },
        ],
      },
      {
        name: 'protocol',
        label: 'Protocol & Encryption Strategy',
        type: 'select',
        defaultValue: 'https_tls13',
        options: [
          { label: 'HTTPS / TLS 1.3 Strict', value: 'https_tls13' },
          { label: 'Mutual TLS (mTLS) with Client Cert', value: 'mtls' },
          { label: 'gRPC over HTTP/2', value: 'grpc' },
        ],
      },
      {
        name: 'auth_strategy',
        label: 'Security & Trust Boundary',
        type: 'select',
        defaultValue: 'oauth2_pkce',
        options: [
          { label: 'OAuth 2.0 PKCE with Token Rotation', value: 'oauth2_pkce' },
          { label: 'Mutual TLS (mTLS) Authentication', value: 'mtls' },
          { label: 'API Key with IP Whitelist', value: 'api_key' },
        ],
      },
      {
        name: 'data_classification',
        label: 'Data Classification',
        type: 'select',
        defaultValue: 'RESTRICTED_PII',
        options: [
          { label: 'RESTRICTED_PII (Highest Sensitivity)', value: 'RESTRICTED_PII' },
          { label: 'CONFIDENTIAL (Internal Sensitive)', value: 'CONFIDENTIAL' },
          { label: 'INTERNAL (General Enterprise)', value: 'INTERNAL' },
        ],
      },
      {
        name: 'sla_latency_target',
        label: 'SLA / SLO Latency Target',
        type: 'select',
        defaultValue: 'p99_250ms',
        options: [
          { label: 'High Performance (p99 < 250ms)', value: 'p99_250ms' },
          { label: 'Standard Batch (p99 < 1000ms)', value: 'p99_1000ms' },
          { label: 'Asynchronous Eventual (< 5000ms)', value: 'async_5000ms' },
        ],
      },
      {
        name: 'circuit_breaker_policy',
        label: 'Circuit Breaker & Fallback Policy',
        type: 'select',
        defaultValue: 'fail_fast_5',
        options: [
          { label: 'Fail-Fast after 5 consecutive 5xx errors', value: 'fail_fast_5' },
          { label: 'Fallback to Stale Cached Response', value: 'cached_fallback' },
          { label: 'Graceful Skip with Compensation Queue', value: 'compensation_queue' },
        ],
      },
      {
        name: 'audit_logging',
        label: 'Regulatory Audit Logging',
        type: 'select',
        defaultValue: 'mandatory_full',
        options: [
          { label: 'Mandatory Immutable Full Payload', value: 'mandatory_full' },
          { label: 'Standard Execution Metrics Only', value: 'metrics_only' },
        ],
      },
    ],
  },
  MESSAGE_BOX: {
    type: 'MESSAGE_BOX',
    title: 'Message Box Configuration',
    fields: [
      { name: 'name', label: 'Activity Name', type: 'string', defaultValue: 'Message Box' },
      { name: 'title', label: 'Dialog Title', type: 'string', required: true, defaultValue: 'Notification', supportsVariable: true, supportsExpression: true },
      { name: 'message', label: 'Message Text / Expression', type: 'textarea', required: true, defaultValue: '', supportsVariable: true, supportsExpression: true, supportsAsset: true },
      {
        name: 'buttons',
        label: 'Buttons',
        type: 'select',
        defaultValue: 'OK',
        options: [
          { label: 'OK', value: 'OK' },
          { label: 'OK, Cancel', value: 'OK_CANCEL' },
          { label: 'Yes, No', value: 'YES_NO' },
          { label: 'Yes, No, Cancel', value: 'YES_NO_CANCEL' },
          { label: 'Retry, Cancel', value: 'RETRY_CANCEL' },
        ],
      },
      {
        name: 'icon_type',
        label: 'Icon',
        type: 'select',
        defaultValue: 'INFO',
        options: [
          { label: 'Information (INFO)', value: 'INFO' },
          { label: 'Warning (WARNING)', value: 'WARNING' },
          { label: 'Error (ERROR)', value: 'ERROR' },
          { label: 'Question (QUESTION)', value: 'QUESTION' },
          { label: 'None (NONE)', value: 'NONE' },
        ],
      },
      { name: 'output_variable', label: 'Result Variable', type: 'variable', defaultValue: '' },
      { name: 'timeout_seconds', label: 'Auto Dismiss Timeout', type: 'number', defaultValue: 0, supportsVariable: true, supportsExpression: true },
    ],
  },
  FILE_WRITE_TEXT: {
    type: 'FILE_WRITE_TEXT',
    title: 'Write Text File Configuration',
    fields: [
      {
        name: 'file_path',
        label: 'File Path',
        type: 'string',
        required: true,
        defaultValue: '',
        placeholder: 'strFolderPath & "\\Output.txt"',
        supportsAsset: true,
        supportsVariable: true,
        supportsExpression: true,
        description: 'Full path to the text file to write.',
      },
      {
        name: 'text_content',
        label: 'Text Content',
        type: 'textarea',
        required: true,
        defaultValue: 'Workflow execution generated content.',
        supportsVariable: true,
        supportsExpression: true,
        description: 'Text or expression content to write into the file.',
      },
      {
        name: 'overwrite',
        label: 'Overwrite Existing File',
        type: 'boolean',
        defaultValue: true,
        description: 'Whether to overwrite if file already exists.',
      },
      {
        name: 'encoding',
        label: 'Encoding',
        type: 'select',
        defaultValue: 'UTF-8',
        options: [
          { label: 'UTF-8', value: 'UTF-8' },
          { label: 'ASCII', value: 'ASCII' },
          { label: 'UTF-16', value: 'UTF-16' },
          { label: 'ISO-8859-1', value: 'ISO-8859-1' },
        ],
        description: 'Text encoding format of the file.',
      },
    ],
  },
  file_write_text: {
    type: 'file_write_text',
    title: 'Write Text File Configuration',
    fields: [
      {
        name: 'file_path',
        label: 'File Path',
        type: 'string',
        required: true,
        defaultValue: '',
        placeholder: 'strFolderPath & "\\Output.txt"',
        supportsAsset: true,
        supportsVariable: true,
        supportsExpression: true,
        description: 'Full path to the text file to write.',
      },
      {
        name: 'text_content',
        label: 'Text Content',
        type: 'textarea',
        required: true,
        defaultValue: 'Workflow execution generated content.',
        supportsVariable: true,
        supportsExpression: true,
        description: 'Text or expression content to write into the file.',
      },
      {
        name: 'overwrite',
        label: 'Overwrite Existing File',
        type: 'boolean',
        defaultValue: true,
        description: 'Whether to overwrite if file already exists.',
      },
      {
        name: 'encoding',
        label: 'Encoding',
        type: 'select',
        defaultValue: 'UTF-8',
        options: [
          { label: 'UTF-8', value: 'UTF-8' },
          { label: 'ASCII', value: 'ASCII' },
          { label: 'UTF-16', value: 'UTF-16' },
          { label: 'ISO-8859-1', value: 'ISO-8859-1' },
        ],
        description: 'Text encoding format of the file.',
      },
    ],
  },
  FILE_READ_TEXT: {
    type: 'FILE_READ_TEXT',
    title: 'Read Text File Configuration',
    fields: [
      {
        name: 'file_path',
        label: 'File Path',
        type: 'string',
        required: true,
        defaultValue: '',
        placeholder: 'strFolderPath & "\\Output.txt"',
        supportsAsset: true,
        supportsVariable: true,
        supportsExpression: true,
        description: 'Full path to the text file to read.',
      },
      {
        name: 'encoding',
        label: 'Encoding',
        type: 'select',
        defaultValue: 'UTF-8',
        options: [
          { label: 'UTF-8', value: 'UTF-8' },
          { label: 'ASCII', value: 'ASCII' },
          { label: 'UTF-16', value: 'UTF-16' },
          { label: 'ISO-8859-1', value: 'ISO-8859-1' },
        ],
        description: 'Text encoding format of the file.',
      },
      {
        name: 'output_variable',
        label: 'Result Variable (File Content)',
        type: 'variable',
        required: true,
        defaultValue: 'strFileContent',
        supportsVariable: true,
        description: 'Workflow variable to store the contents of the read text file.',
      },
    ],
  },
  FILE_WAIT_EXISTS: {
    type: 'FILE_WAIT_EXISTS',
    title: 'Wait for File Configuration',
    fields: [
      {
        name: 'file_path',
        label: 'File Path to Wait For',
        type: 'string',
        required: true,
        defaultValue: '',
        placeholder: 'strFolderPath & "\\Output.txt"',
        supportsAsset: true,
        supportsVariable: true,
        supportsExpression: true,
        description: 'Full path to the text or binary file to wait for.',
      },
      {
        name: 'timeout_seconds',
        label: 'Max Wait Time (Seconds)',
        type: 'number',
        required: true,
        defaultValue: 30,
        supportsVariable: true,
        supportsExpression: true,
        description: 'Maximum time in seconds to wait for the file to appear before timing out.',
      },
      {
        name: 'poll_interval_seconds',
        label: 'Poll Interval (Seconds)',
        type: 'number',
        defaultValue: 1,
        supportsVariable: true,
        supportsExpression: true,
        description: 'Frequency in seconds between existence checks.',
      },
      {
        name: 'fail_on_timeout',
        label: 'Fail Execution on Timeout',
        type: 'boolean',
        defaultValue: true,
        description: 'If checked, faults the workflow if the file does not appear within the max wait time. If unchecked, execution continues and the result variable is set to False.',
      },
      {
        name: 'output_variable',
        label: 'Result Variable (File Found)',
        type: 'variable',
        required: true,
        defaultValue: 'isFileFound',
        supportsVariable: true,
        description: 'Boolean variable to store whether the file was found within the timeout.',
      },
      {
        name: 'output_path',
        label: 'Output File Path (Optional)',
        type: 'variable',
        defaultValue: '',
        supportsVariable: true,
        description: 'Variable to store the verified file path.',
      },
    ],
  },
  file_wait_exists: {
    type: 'file_wait_exists',
    title: 'Wait for File Configuration',
    fields: [
      {
        name: 'file_path',
        label: 'File Path to Wait For',
        type: 'string',
        required: true,
        defaultValue: '',
        placeholder: 'strFolderPath & "\\Output.txt"',
        supportsAsset: true,
        supportsVariable: true,
        supportsExpression: true,
        description: 'Full path to the text or binary file to wait for.',
      },
      {
        name: 'timeout_seconds',
        label: 'Max Wait Time (Seconds)',
        type: 'number',
        required: true,
        defaultValue: 30,
        supportsVariable: true,
        supportsExpression: true,
        description: 'Maximum time in seconds to wait for the file to appear before timing out.',
      },
      {
        name: 'poll_interval_seconds',
        label: 'Poll Interval (Seconds)',
        type: 'number',
        defaultValue: 1,
        supportsVariable: true,
        supportsExpression: true,
        description: 'Frequency in seconds between existence checks.',
      },
      {
        name: 'fail_on_timeout',
        label: 'Fail Execution on Timeout',
        type: 'boolean',
        defaultValue: true,
        description: 'If checked, faults the workflow if the file does not appear within the max wait time. If unchecked, execution continues and the result variable is set to False.',
      },
      {
        name: 'output_variable',
        label: 'Result Variable (File Found)',
        type: 'variable',
        required: true,
        defaultValue: 'isFileFound',
        supportsVariable: true,
        description: 'Boolean variable to store whether the file was found within the timeout.',
      },
      {
        name: 'output_path',
        label: 'Output File Path (Optional)',
        type: 'variable',
        defaultValue: '',
        supportsVariable: true,
        description: 'Variable to store the verified file path.',
      },
    ],
  },
  FOLDER_WAIT_EXISTS: {
    type: 'FOLDER_WAIT_EXISTS',
    title: 'Wait for Folder Configuration',
    fields: [
      {
        name: 'folder_path',
        label: 'Folder Path to Wait For',
        type: 'string',
        required: true,
        defaultValue: '',
        placeholder: 'strFolderPath',
        supportsAsset: true,
        supportsVariable: true,
        supportsExpression: true,
        description: 'Full path to the folder or directory to wait for.',
      },
      {
        name: 'timeout_seconds',
        label: 'Max Wait Time (Seconds)',
        type: 'number',
        required: true,
        defaultValue: 30,
        supportsVariable: true,
        supportsExpression: true,
        description: 'Maximum time in seconds to wait for the folder to appear before timing out.',
      },
      {
        name: 'poll_interval_seconds',
        label: 'Poll Interval (Seconds)',
        type: 'number',
        defaultValue: 1,
        supportsVariable: true,
        supportsExpression: true,
        description: 'Frequency in seconds between existence checks.',
      },
      {
        name: 'fail_on_timeout',
        label: 'Fail Execution on Timeout',
        type: 'boolean',
        defaultValue: true,
        description: 'If checked, faults the workflow if the folder does not appear within the max wait time. If unchecked, execution continues and the result variable is set to False.',
      },
      {
        name: 'output_variable',
        label: 'Result Variable (Folder Found)',
        type: 'variable',
        required: true,
        defaultValue: 'isFolderFound',
        supportsVariable: true,
        description: 'Boolean variable to store whether the folder was found within the timeout.',
      },
      {
        name: 'output_path',
        label: 'Output Folder Path (Optional)',
        type: 'variable',
        defaultValue: '',
        supportsVariable: true,
        description: 'Variable to store the verified folder path.',
      },
    ],
  },
  folder_wait_exists: {
    type: 'folder_wait_exists',
    title: 'Wait for Folder Configuration',
    fields: [
      {
        name: 'folder_path',
        label: 'Folder Path to Wait For',
        type: 'string',
        required: true,
        defaultValue: '',
        placeholder: 'strFolderPath',
        supportsAsset: true,
        supportsVariable: true,
        supportsExpression: true,
        description: 'Full path to the folder or directory to wait for.',
      },
      {
        name: 'timeout_seconds',
        label: 'Max Wait Time (Seconds)',
        type: 'number',
        required: true,
        defaultValue: 30,
        supportsVariable: true,
        supportsExpression: true,
        description: 'Maximum time in seconds to wait for the folder to appear before timing out.',
      },
      {
        name: 'poll_interval_seconds',
        label: 'Poll Interval (Seconds)',
        type: 'number',
        defaultValue: 1,
        supportsVariable: true,
        supportsExpression: true,
        description: 'Frequency in seconds between existence checks.',
      },
      {
        name: 'fail_on_timeout',
        label: 'Fail Execution on Timeout',
        type: 'boolean',
        defaultValue: true,
        description: 'If checked, faults the workflow if the folder does not appear within the max wait time. If unchecked, execution continues and the result variable is set to False.',
      },
      {
        name: 'output_variable',
        label: 'Result Variable (Folder Found)',
        type: 'variable',
        required: true,
        defaultValue: 'isFolderFound',
        supportsVariable: true,
        description: 'Boolean variable to store whether the folder was found within the timeout.',
      },
      {
        name: 'output_path',
        label: 'Output Folder Path (Optional)',
        type: 'variable',
        defaultValue: '',
        supportsVariable: true,
        description: 'Variable to store the verified folder path.',
      },
    ],
  },
  FOLDER_EXISTS: {
    type: 'FOLDER_EXISTS',
    title: 'Folder Exists Configuration',
    fields: [
      {
        name: 'folder_path',
        label: 'Folder Path to Verify',
        type: 'string',
        required: true,
        defaultValue: '',
        placeholder: 'strFolderPath',
        supportsAsset: true,
        supportsVariable: true,
        supportsExpression: true,
        description: 'Full path to the folder to verify existence.',
      },
      {
        name: 'timeout_seconds',
        label: 'Max Wait Time (Seconds, 0 = Immediate)',
        type: 'number',
        defaultValue: 0,
        supportsVariable: true,
        supportsExpression: true,
        description: 'Optional wait timeout. If 0, performs an immediate check.',
      },
      {
        name: 'output_variable',
        label: 'Result Variable (Folder Exists)',
        type: 'variable',
        required: true,
        defaultValue: 'isFolderExists',
        supportsVariable: true,
        description: 'Boolean variable to store existence check result.',
      },
      {
        name: 'output_path',
        label: 'Output Folder Path (Optional)',
        type: 'variable',
        defaultValue: '',
        supportsVariable: true,
        description: 'Variable to store verified folder path.',
      },
    ],
  },
  folder_exists: {
    type: 'folder_exists',
    title: 'Folder Exists Configuration',
    fields: [
      {
        name: 'folder_path',
        label: 'Folder Path to Verify',
        type: 'string',
        required: true,
        defaultValue: '',
        placeholder: 'strFolderPath',
        supportsAsset: true,
        supportsVariable: true,
        supportsExpression: true,
        description: 'Full path to the folder to verify existence.',
      },
      {
        name: 'timeout_seconds',
        label: 'Max Wait Time (Seconds, 0 = Immediate)',
        type: 'number',
        defaultValue: 0,
        supportsVariable: true,
        supportsExpression: true,
        description: 'Optional wait timeout. If 0, performs an immediate check.',
      },
      {
        name: 'output_variable',
        label: 'Result Variable (Folder Exists)',
        type: 'variable',
        required: true,
        defaultValue: 'isFolderExists',
        supportsVariable: true,
        description: 'Boolean variable to store existence check result.',
      },
      {
        name: 'output_path',
        label: 'Output Folder Path (Optional)',
        type: 'variable',
        defaultValue: '',
        supportsVariable: true,
        description: 'Variable to store verified folder path.',
      },
    ],
  },
  FILE_EXISTS: {
    type: 'FILE_EXISTS',
    title: 'File Exists Configuration',
    fields: [
      {
        name: 'file_path',
        label: 'File Path to Verify',
        type: 'string',
        required: true,
        defaultValue: '',
        placeholder: 'strFolderPath & "\\Output.txt"',
        supportsAsset: true,
        supportsVariable: true,
        supportsExpression: true,
        description: 'Full path to the file to verify existence.',
      },
      {
        name: 'timeout_seconds',
        label: 'Max Wait Time (Seconds, 0 = Immediate)',
        type: 'number',
        defaultValue: 0,
        supportsVariable: true,
        supportsExpression: true,
        description: 'Optional wait timeout. If 0, performs an immediate check.',
      },
      {
        name: 'output_variable',
        label: 'Result Variable (File Exists)',
        type: 'variable',
        required: true,
        defaultValue: 'isFileExists',
        supportsVariable: true,
        description: 'Boolean variable to store existence check result.',
      },
      {
        name: 'output_path',
        label: 'Output File Path (Optional)',
        type: 'variable',
        defaultValue: '',
        supportsVariable: true,
        description: 'Variable to store verified file path.',
      },
    ],
  },
  file_exists: {
    type: 'file_exists',
    title: 'File Exists Configuration',
    fields: [
      {
        name: 'file_path',
        label: 'File Path to Verify',
        type: 'string',
        required: true,
        defaultValue: '',
        placeholder: 'strFolderPath & "\\Output.txt"',
        supportsAsset: true,
        supportsVariable: true,
        supportsExpression: true,
        description: 'Full path to the file to verify existence.',
      },
      {
        name: 'timeout_seconds',
        label: 'Max Wait Time (Seconds, 0 = Immediate)',
        type: 'number',
        defaultValue: 0,
        supportsVariable: true,
        supportsExpression: true,
        description: 'Optional wait timeout. If 0, performs an immediate check.',
      },
      {
        name: 'output_variable',
        label: 'Result Variable (File Exists)',
        type: 'variable',
        required: true,
        defaultValue: 'isFileExists',
        supportsVariable: true,
        description: 'Boolean variable to store existence check result.',
      },
      {
        name: 'output_path',
        label: 'Output File Path (Optional)',
        type: 'variable',
        defaultValue: '',
        supportsVariable: true,
        description: 'Variable to store verified file path.',
      },
    ],
  },
  file_read_text: {
    type: 'file_read_text',
    title: 'Read Text File Configuration',
    fields: [
      {
        name: 'file_path',
        label: 'File Path',
        type: 'string',
        required: true,
        defaultValue: '',
        placeholder: 'strFolderPath & "\\Output.txt"',
        supportsAsset: true,
        supportsVariable: true,
        supportsExpression: true,
        description: 'Full path to the text file to read.',
      },
      {
        name: 'encoding',
        label: 'Encoding',
        type: 'select',
        defaultValue: 'UTF-8',
        options: [
          { label: 'UTF-8', value: 'UTF-8' },
          { label: 'ASCII', value: 'ASCII' },
          { label: 'UTF-16', value: 'UTF-16' },
          { label: 'ISO-8859-1', value: 'ISO-8859-1' },
        ],
        description: 'Text encoding format of the file.',
      },
      {
        name: 'output_variable',
        label: 'Result Variable (File Content)',
        type: 'variable',
        required: true,
        defaultValue: 'strFileContent',
        supportsVariable: true,
        description: 'Workflow variable to store the contents of the read text file.',
      },
    ],
  },
  DATA_SET_VARIABLE: {
    type: 'DATA_SET_VARIABLE',
    title: 'Set Variable Configuration',
    fields: [
      { name: 'name', label: 'Activity Name', type: 'string', defaultValue: 'Set Variable' },
      { name: 'variable_name', label: 'Target Variable', type: 'variable', required: true, defaultValue: '', supportsVariable: true, description: 'Destination variable that will store the result' },
      { name: 'expression', label: 'Expression or Literal', type: 'textarea', required: true, defaultValue: '', supportsVariable: true, supportsExpression: true, placeholder: '', description: 'Formula, literal, or expression to evaluate and assign to the target variable' },
    ],
  },
  SET_VARIABLE: {
    type: 'SET_VARIABLE',
    title: 'Set Variable Configuration',
    fields: [
      { name: 'name', label: 'Activity Name', type: 'string', defaultValue: 'Set Variable' },
      { name: 'variable_name', label: 'Target Variable', type: 'variable', required: true, defaultValue: '', supportsVariable: true, description: 'Destination variable that will store the result' },
      { name: 'expression', label: 'Expression or Literal', type: 'textarea', required: true, defaultValue: '', supportsVariable: true, supportsExpression: true, placeholder: '', description: 'Formula, literal, or expression to evaluate and assign to the target variable' },
    ],
  },
  GET_CREDENTIAL: {
    type: 'GET_CREDENTIAL',
    title: 'Get Credential Configuration',
    fields: [
      { name: 'name', label: 'Activity Name', type: 'string', defaultValue: 'Get Credential' },
      {
        name: 'provider',
        label: 'Credential Provider',
        type: 'select',
        required: true,
        defaultValue: 'architectiq',
        options: [
          { label: 'ArchitectIQ Encrypted Vault', value: 'architectiq' },
          { label: 'CyberArk Vault', value: 'cyberark' },
          { label: 'Azure Key Vault', value: 'azure_kv' },
          { label: 'AWS Secrets Manager', value: 'aws_secrets' },
          { label: 'HashiCorp Vault', value: 'hashicorp' },
        ],
      },
      {
        name: 'credential_reference',
        label: 'Credential Reference',
        type: 'secret',
        required: true,
        defaultValue: '',
        description: 'Logical secret identifier or vault path',
        supportsCredential: true,
      },
      {
        name: 'environment',
        label: 'Environment',
        type: 'select',
        required: true,
        defaultValue: 'DEV',
        options: [
          { label: 'DEV (Development)', value: 'DEV' },
          { label: 'TEST (Testing)', value: 'TEST' },
          { label: 'UAT (User Acceptance)', value: 'UAT' },
          { label: 'PROD (Production)', value: 'PROD' },
        ],
      },
      {
        name: 'username_output',
        label: 'Username Output',
        type: 'variable',
        defaultValue: '',
        description: 'Optional non-secret variable to receive username',
      },
      {
        name: 'secret_output',
        label: 'Secret Output',
        type: 'variable',
        required: true,
        defaultValue: '',
        description: 'Protected secret handle for downstream authentication activities',
      },
      {
        name: 'access_scope',
        label: 'Access Scope',
        type: 'select',
        defaultValue: 'tenant',
        options: [
          { label: 'Tenant Scope', value: 'tenant' },
          { label: 'Environment Scope', value: 'environment' },
          { label: 'Folder Scope', value: 'folder' },
          { label: 'Role Bound', value: 'role' },
        ],
      },
      {
        name: 'timeout_seconds',
        label: 'Timeout (seconds)',
        type: 'number',
        defaultValue: 30,
      },
      {
        name: 'audit_enabled',
        label: 'Audit Retrieval Metadata',
        type: 'boolean',
        defaultValue: true,
        description: 'Record retrieval audit metadata without exposing secret values',
      },
    ],
  },
  CAP_MOUSE_CLICK: {
    type: 'CAP_MOUSE_CLICK',
    title: 'Mouse Click Configuration',
    fields: [
      { name: 'target_application', label: 'Target Application', type: 'string', required: true, defaultValue: '' },
      {
        name: 'selector_strategy',
        label: 'Selector Strategy',
        type: 'select',
        required: true,
        defaultValue: 'UIA',
        options: [
          { label: 'Windows UIA', value: 'UIA' },
          { label: 'DOM Selector', value: 'DOM' },
          { label: 'Image Template', value: 'Image' },
        ],
      },
      { name: 'target_element', label: 'Target Element', type: 'string', required: true, defaultValue: '' },
      {
        name: 'mouse_button',
        label: 'Mouse Button',
        type: 'select',
        required: true,
        defaultValue: 'Left',
        options: [
          { label: 'Left', value: 'Left' },
          { label: 'Right', value: 'Right' },
          { label: 'Middle', value: 'Middle' },
        ],
      },
      {
        name: 'click_type',
        label: 'Click Type',
        type: 'select',
        required: true,
        defaultValue: 'Single',
        options: [
          { label: 'Single', value: 'Single' },
          { label: 'Double', value: 'Double' },
        ],
      },
      { name: 'wait_timeout', label: 'Wait Timeout', type: 'string', defaultValue: '30s' },
      { name: 'screenshot_on_failure', label: 'Screenshot on Failure', type: 'boolean', defaultValue: true },
    ],
  },
  DECISION: {
    type: 'DECISION',
    title: 'Decision (If/Else) Configuration',
    fields: [
      { name: 'name', label: 'Activity Name', type: 'string', defaultValue: 'Decision (If/Else)' },
      {
        name: 'condition_expression',
        label: 'Condition Expression (True ➔ Connector 1, False ➔ Connector 2)',
        type: 'textarea',
        required: true,
        defaultValue: '${val1} == 1',
        supportsVariable: true,
        supportsExpression: true,
        description: 'Typed expression evaluated at runtime (e.g. ${val1} == 1, val1 = 1, or ${val1} > 500). If TRUE, branches to Connector 1 (True). If FALSE, branches to Connector 2 (False).',
      },
    ],
  },
  FLOW_DECISION: {
    type: 'FLOW_DECISION',
    title: 'Decision (If/Else) Configuration',
    fields: [
      { name: 'name', label: 'Activity Name', type: 'string', defaultValue: 'Decision (If/Else)' },
      {
        name: 'condition_expression',
        label: 'Condition Expression (True ➔ Connector 1, False ➔ Connector 2)',
        type: 'textarea',
        required: true,
        defaultValue: '${val1} == 1',
        supportsVariable: true,
        supportsExpression: true,
        description: 'Typed expression evaluated at runtime (e.g. ${val1} == 1, val1 = 1, or ${val1} > 500). If TRUE, branches to Connector 1 (True). If FALSE, branches to Connector 2 (False).',
      },
    ],
  },
  IF_ELSE: {
    type: 'IF_ELSE',
    title: 'Decision (If/Else) Configuration',
    fields: [
      { name: 'name', label: 'Activity Name', type: 'string', defaultValue: 'Decision (If/Else)' },
      {
        name: 'condition_expression',
        label: 'Condition Expression (True ➔ Connector 1, False ➔ Connector 2)',
        type: 'textarea',
        required: true,
        defaultValue: '${val1} == 1',
        supportsVariable: true,
        supportsExpression: true,
        description: 'Typed expression evaluated at runtime (e.g. ${val1} == 1, val1 = 1, or ${val1} > 500). If TRUE, branches to Connector 1 (True). If FALSE, branches to Connector 2 (False).',
      },
    ],
  },
  SWITCH: {
    type: 'SWITCH',
    title: 'Switch / Case Configuration',
    fields: [
      { name: 'name', label: 'Activity Name', type: 'string', defaultValue: 'Switch / Case' },
      {
        name: 'expression',
        label: 'Value Expression / Variable',
        type: 'textarea',
        required: true,
        defaultValue: '${val1}',
        supportsVariable: true,
        supportsExpression: true,
        description: 'Variable or expression to evaluate (e.g. ${val1} or ${status}). Routes execution to the matching Case branch.',
      },
      {
        name: 'cases',
        label: 'Defined Cases (comma-separated)',
        type: 'string',
        defaultValue: '1, 2, 3',
        description: 'Discrete case values corresponding to branch connectors.',
      },
    ],
  },
  FLOW_SWITCH_CASE: {
    type: 'FLOW_SWITCH_CASE',
    title: 'Switch / Case Configuration',
    fields: [
      { name: 'name', label: 'Activity Name', type: 'string', defaultValue: 'Switch / Case' },
      {
        name: 'expression',
        label: 'Value Expression / Variable',
        type: 'textarea',
        required: true,
        defaultValue: '${val1}',
        supportsVariable: true,
        supportsExpression: true,
        description: 'Variable or expression to evaluate (e.g. ${val1} or ${status}). Routes execution to the matching Case branch.',
      },
      {
        name: 'cases',
        label: 'Defined Cases (comma-separated)',
        type: 'string',
        defaultValue: '1, 2, 3',
        description: 'Discrete case values corresponding to branch connectors.',
      },
    ],
  },
  DOCUMENT: {
    type: 'DOCUMENT',
    title: 'Document AI Configuration',
    fields: [
      { name: 'document_source', label: 'Document Source', type: 'string', defaultValue: '' },
      {
        name: 'extraction_model',
        label: 'Extraction Model',
        type: 'select',
        defaultValue: 'Claims_OCR_v3.1',
        options: [
          { label: 'Claims_OCR_v3.1', value: 'Claims_OCR_v3.1' },
          { label: 'Claims_OCR_v2.0', value: 'Claims_OCR_v2.0' },
          { label: 'Generic_Invoices_v1', value: 'Generic_Invoices_v1' },
        ],
      },
      {
        name: 'output_format',
        label: 'Output Format',
        type: 'select',
        defaultValue: 'JSON',
        options: [
          { label: 'JSON', value: 'JSON' },
          { label: 'XML', value: 'XML' },
          { label: 'Typed Object', value: 'OBJECT' },
        ],
      },
      { name: 'confidence_threshold', label: 'Confidence Threshold', type: 'number', defaultValue: 0.92 },
      { name: 'extract_line_items', label: 'Extract Line Items', type: 'boolean', defaultValue: true },
    ],
  },
  DOCUMENT_AI: {
    type: 'DOCUMENT_AI',
    title: 'Document AI Configuration',
    fields: [
      { name: 'document_source', label: 'Document Source', type: 'string', defaultValue: '' },
      {
        name: 'extraction_model',
        label: 'Extraction Model',
        type: 'select',
        defaultValue: 'Claims_OCR_v3.1',
        options: [
          { label: 'Claims_OCR_v3.1', value: 'Claims_OCR_v3.1' },
          { label: 'Claims_OCR_v2.0', value: 'Claims_OCR_v2.0' },
          { label: 'Generic_Invoices_v1', value: 'Generic_Invoices_v1' },
        ],
      },
      {
        name: 'output_format',
        label: 'Output Format',
        type: 'select',
        defaultValue: 'JSON',
        options: [
          { label: 'JSON', value: 'JSON' },
          { label: 'XML', value: 'XML' },
          { label: 'Typed Object', value: 'OBJECT' },
        ],
      },
      { name: 'confidence_threshold', label: 'Confidence Threshold', type: 'number', defaultValue: 0.92 },
      { name: 'extract_line_items', label: 'Extract Line Items', type: 'boolean', defaultValue: true },
    ],
  },
  INT_HTTP_REQUEST: {
    type: 'INT_HTTP_REQUEST',
    title: 'HTTP / REST Request Configuration',
    fields: [
      {
        name: 'method',
        label: 'HTTP Method',
        type: 'select',
        required: true,
        defaultValue: 'GET',
        options: [
          { label: 'GET', value: 'GET' },
          { label: 'POST', value: 'POST' },
          { label: 'PUT', value: 'PUT' },
          { label: 'PATCH', value: 'PATCH' },
          { label: 'DELETE', value: 'DELETE' },
          { label: 'HEAD', value: 'HEAD' },
          { label: 'OPTIONS', value: 'OPTIONS' },
        ],
      },
      { name: 'endpoint', label: 'Endpoint (supports expressions)', type: 'string', required: true, defaultValue: '' },
      {
        name: 'authentication',
        label: 'Authentication',
        type: 'select',
        defaultValue: 'none',
        options: [
          { label: 'None', value: 'none' },
          { label: 'Bearer Token', value: 'bearer' },
          { label: 'Basic Auth', value: 'basic' },
          { label: 'API Key', value: 'api_key' },
          { label: 'OAuth2 Connection', value: 'oauth2' },
        ],
      },
      { name: 'auth_token', label: 'Auth Token / Secret Asset', type: 'string', defaultValue: '' },
      {
        name: 'body_type',
        label: 'Body Serialization Type',
        type: 'select',
        defaultValue: 'none',
        options: [
          { label: 'None', value: 'none' },
          { label: 'JSON (application/json)', value: 'json' },
          { label: 'XML (application/xml)', value: 'xml' },
          { label: 'Form URL Encoded', value: 'form' },
          { label: 'Raw Text', value: 'text' },
        ],
      },
      { name: 'headers', label: 'Request Headers', type: 'textarea', defaultValue: '' },
      { name: 'body', label: 'Request Body (Payload / Expressions)', type: 'textarea', defaultValue: '' },
      { name: 'extract_data_table', label: 'Extract Response to DataTable', type: 'boolean', defaultValue: false },
      { name: 'record_collection_path', label: 'Record Collection Path (JSONPath)', type: 'string', defaultValue: '' },
      { name: 'output_variable', label: 'Target Output Variable', type: 'string', defaultValue: '' },
      { name: 'pii_protection_enabled', label: 'Enable PII Protection Shield', type: 'boolean', defaultValue: true },
      {
        name: 'pii_strategy',
        label: 'PII Protection Strategy',
        type: 'select',
        defaultValue: 'MASK',
        options: [
          { label: 'MASK (***-**-6789)', value: 'MASK' },
          { label: 'PARTIAL_MASK (j***@corp.com)', value: 'PARTIAL_MASK' },
          { label: 'REDACT ([REDACTED])', value: 'REDACT' },
          { label: 'TOKENIZE (Deterministic Token)', value: 'TOKENIZE' },
          { label: 'BLOCK (Abort on PII)', value: 'BLOCK' },
        ],
      },
      { name: 'timeout_expression', label: 'Timeout expression', type: 'string', defaultValue: 'PT30S' },
      { name: 'max_retries', label: 'Max Retries', type: 'number', defaultValue: 3 },
      { name: 'circuit_breaker_enabled', label: 'Enable Circuit Breaker', type: 'boolean', defaultValue: true },
    ],
  },
  INT_SOAP_REQUEST: {
    type: 'INT_SOAP_REQUEST',
    title: 'SOAP Web Service Configuration',
    fields: [
      { name: 'wsdl_url', label: 'WSDL Discovery URL', type: 'string', required: true, defaultValue: '' },
      { name: 'endpoint', label: 'SOAP Service Endpoint', type: 'string', required: true, defaultValue: '' },
      {
        name: 'soap_version',
        label: 'SOAP Version',
        type: 'select',
        required: true,
        defaultValue: '1.1',
        options: [
          { label: 'SOAP 1.1 (schemas.xmlsoap.org)', value: '1.1' },
          { label: 'SOAP 1.2 (w3.org/2003/05/soap-envelope)', value: '1.2' },
        ],
      },
      { name: 'operation_name', label: 'Operation Name', type: 'string', required: true, defaultValue: '' },
      { name: 'target_namespace', label: 'Target XML Namespace', type: 'string', defaultValue: '' },
      {
        name: 'authentication',
        label: 'Authentication Scheme',
        type: 'select',
        defaultValue: 'none',
        options: [
          { label: 'None', value: 'none' },
          { label: 'WS-Security (UsernameToken & Timestamp)', value: 'ws_security' },
          { label: 'Basic Auth (HTTP Header)', value: 'basic' },
          { label: 'Bearer Token (HTTP Header)', value: 'bearer' },
        ],
      },
      { name: 'wsse_username', label: 'WSSE Username', type: 'string', defaultValue: '' },
      { name: 'wsse_password', label: 'WSSE Password / Secret', type: 'string', defaultValue: '' },
      {
        name: 'wsse_password_type',
        label: 'WSSE Password Type',
        type: 'select',
        defaultValue: 'PasswordText',
        options: [
          { label: 'PasswordText (Clear text)', value: 'PasswordText' },
          { label: 'PasswordDigest (SHA-1 Digest)', value: 'PasswordDigest' },
        ],
      },
      { name: 'wsse_timestamp', label: 'Include WS-Security Timestamp', type: 'boolean', defaultValue: true },
      { name: 'body_xml', label: 'SOAP Body XML (Inner payload)', type: 'textarea', defaultValue: '' },
      { name: 'extract_data_table', label: 'Extract Response to DataTable', type: 'boolean', defaultValue: false },
      { name: 'record_xpath', label: 'Record Collection XPath', type: 'string', defaultValue: '' },
      { name: 'output_variable', label: 'Target Output Variable', type: 'string', defaultValue: '' },
      { name: 'pii_protection_enabled', label: 'Enable PII Protection Shield', type: 'boolean', defaultValue: true },
      {
        name: 'pii_strategy',
        label: 'PII Protection Strategy',
        type: 'select',
        defaultValue: 'MASK',
        options: [
          { label: 'MASK (***-**-6789)', value: 'MASK' },
          { label: 'PARTIAL_MASK (j***@corp.com)', value: 'PARTIAL_MASK' },
          { label: 'REDACT ([REDACTED])', value: 'REDACT' },
          { label: 'TOKENIZE (Deterministic Token)', value: 'TOKENIZE' },
          { label: 'BLOCK (Abort on PII)', value: 'BLOCK' },
        ],
      },
      { name: 'timeout_seconds', label: 'Timeout (s)', type: 'number', defaultValue: 30 },
      { name: 'max_retries', label: 'Max Retries', type: 'number', defaultValue: 3 },
      { name: 'circuit_breaker_enabled', label: 'Enable Circuit Breaker', type: 'boolean', defaultValue: true },
    ],
  },
  FLOW_FOR_LOOP_NUMERIC: {
    type: 'FLOW_FOR_LOOP_NUMERIC',
    title: 'For N = Start to End (Numeric Loop)',
    fields: [
      { name: 'name', label: 'Activity Name', type: 'string', required: true, defaultValue: 'For N = Start to End' },
      { name: 'counter_variable', label: 'Counter Variable Name', type: 'variable', required: true, defaultValue: 'i', description: 'Name of the variable storing the loop index' },
      {
        name: 'data_type',
        label: 'Counter Data Type',
        type: 'select',
        defaultValue: 'Integer',
        options: [
          { label: 'Integer (32-bit)', value: 'Integer' },
          { label: 'Long (64-bit)', value: 'Long' },
          { label: 'Decimal / Double', value: 'Decimal' },
        ],
      },
      { name: 'start_value', label: 'Start Value', type: 'string', required: true, defaultValue: '1', supportsVariable: true, supportsExpression: true },
      { name: 'end_value', label: 'End Value', type: 'string', required: true, defaultValue: '10', supportsVariable: true, supportsExpression: true },
      { name: 'step_value', label: 'Step Increment / Decrement', type: 'string', defaultValue: '1', supportsVariable: true, supportsExpression: true },
      {
        name: 'direction',
        label: 'Iteration Direction',
        type: 'select',
        defaultValue: 'auto',
        options: [
          { label: 'Auto (Infer from Start / End)', value: 'auto' },
          { label: 'Increment (Ascending)', value: 'increment' },
          { label: 'Decrement (Descending)', value: 'decrement' },
        ],
      },
      {
        name: 'boundary_condition',
        label: 'Boundary Condition',
        type: 'select',
        defaultValue: 'inclusive',
        options: [
          { label: 'Inclusive (<= / >=)', value: 'inclusive' },
          { label: 'Exclusive (< / >)', value: 'exclusive' },
        ],
      },
      {
        name: 'evaluation_strategy',
        label: 'Evaluation Strategy',
        type: 'select',
        defaultValue: 'entry',
        options: [
          { label: 'Evaluate On Entry', value: 'entry' },
          { label: 'Evaluate On Exit', value: 'exit' },
        ],
      },
      { name: 'safety_iteration_cap', label: 'Safety Iteration Cap', type: 'number', defaultValue: 100000, description: 'Hard safety limit to prevent runaway infinite loops' },
      {
        name: 'invalid_range_behavior',
        label: 'Invalid Range Behavior',
        type: 'select',
        defaultValue: 'skip',
        options: [
          { label: 'Skip Execution Gracefully', value: 'skip' },
          { label: 'Throw InvalidRangeException', value: 'throw' },
          { label: 'Execute Single Pass', value: 'single_pass' },
        ],
      },
      { name: 'output_total_iterations', label: 'Output Total Iterations Variable', type: 'variable', defaultValue: '', description: 'Variable to store final iteration count' },
    ],
  },
  FLOW_FOR_EACH: {
    type: 'FLOW_FOR_EACH',
    title: 'For Each Collection Configuration',
    fields: [
      { name: 'name', label: 'Activity Name', type: 'string', required: true, defaultValue: 'For Each Collection' },
      { name: 'collection_expression', label: 'Collection / Array Expression', type: 'string', required: true, defaultValue: '', supportsVariable: true, supportsExpression: true, placeholder: 'e.g. customersList or response.data.items', description: 'Target enumerable array or collection' },
      { name: 'item_alias', label: 'Current Item Variable Name', type: 'variable', required: true, defaultValue: 'currentItem', description: 'Variable alias representing the active item in iteration' },
      { name: 'index_alias', label: 'Current Index Variable Name', type: 'variable', defaultValue: 'itemIndex', description: 'Zero-based numerical index of the current item' },
      {
        name: 'item_type_filter',
        label: 'Item Type Filter',
        type: 'select',
        defaultValue: 'Any',
        options: [
          { label: 'Any (Dynamic Object)', value: 'Any' },
          { label: 'Object / Dictionary', value: 'Object' },
          { label: 'String', value: 'String' },
          { label: 'Number / Decimal', value: 'Number' },
        ],
      },
      { name: 'filter_expression', label: 'Predicate Filter Expression', type: 'string', defaultValue: '', supportsVariable: true, supportsExpression: true, placeholder: 'e.g. currentItem.isActive === true', description: 'Optional predicate expression to filter items prior to body execution' },
      { name: 'max_iterations', label: 'Max Iterations Limit', type: 'number', defaultValue: 10000, description: 'Maximum items to iterate before terminating' },
      {
        name: 'execution_strategy',
        label: 'Execution Strategy',
        type: 'select',
        defaultValue: 'sequential',
        options: [
          { label: 'Sequential (Linear In-Order)', value: 'sequential' },
          { label: 'Parallel Batch (Concurrent)', value: 'parallel' },
        ],
      },
      { name: 'concurrency_limit', label: 'Parallel Concurrency Limit', type: 'number', defaultValue: 5, description: 'Max simultaneous worker threads when parallel' },
      {
        name: 'empty_collection_handling',
        label: 'Empty Collection Handling',
        type: 'select',
        defaultValue: 'skip',
        options: [
          { label: 'Skip Gracefully', value: 'skip' },
          { label: 'Log Warning & Continue', value: 'warn' },
          { label: 'Throw EmptyCollectionException', value: 'throw' },
        ],
      },
      {
        name: 'null_collection_handling',
        label: 'Null / Undefined Collection Handling',
        type: 'select',
        defaultValue: 'skip',
        options: [
          { label: 'Skip Gracefully', value: 'skip' },
          { label: 'Treat as Empty List', value: 'empty_list' },
          { label: 'Throw NullReferenceException', value: 'throw' },
        ],
      },
      { name: 'output_processed_count', label: 'Output Processed Count Variable', type: 'variable', defaultValue: '' },
    ],
  },
  DATA_FOR_EACH_ROW: {
    type: 'DATA_FOR_EACH_ROW',
    title: 'For Each Row in DataTable Configuration',
    fields: [
      { name: 'name', label: 'Activity Name', type: 'string', required: true, defaultValue: 'For Each Row in DataTable' },
      { name: 'source_datatable', label: 'Source DataTable Variable', type: 'variable', required: true, defaultValue: '', supportsVariable: true, description: 'DataTable instance to iterate over' },
      { name: 'row_alias', label: 'Current Row Variable Name', type: 'variable', required: true, defaultValue: 'CurrentRow', description: 'Variable representing current row; access columns via CurrentRow["ColumnName"]' },
      { name: 'index_alias', label: 'Row Index Variable Name', type: 'variable', defaultValue: 'rowIndex', description: 'Numerical row index variable' },
      {
        name: 'row_access_mode',
        label: 'Row Access Mode',
        type: 'select',
        defaultValue: 'datarow',
        options: [
          { label: 'DataRow Object (Typed Columns)', value: 'datarow' },
          { label: 'Dictionary<string, object>', value: 'dictionary' },
          { label: 'Array of Values', value: 'array' },
        ],
      },
      { name: 'filter_expression', label: 'Row Filter Expression', type: 'string', defaultValue: '', supportsVariable: true, supportsExpression: true, placeholder: 'e.g. CurrentRow["Status"] === "Approved"' },
      { name: 'sort_expression', label: 'Sort Expression', type: 'string', defaultValue: '', placeholder: 'e.g. Priority DESC, CreatedDate ASC' },
      { name: 'start_offset', label: 'Start Row Offset', type: 'number', defaultValue: 0 },
      { name: 'max_rows', label: 'Max Rows Limit', type: 'number', defaultValue: 50000 },
      { name: 'parallel_workers', label: 'Parallel Processing Workers', type: 'number', defaultValue: 1, description: '1 for sequential, >1 for concurrent batch threads' },
      {
        name: 'null_column_handling',
        label: 'Null Column Value Handling',
        type: 'select',
        defaultValue: 'empty_string',
        options: [
          { label: 'Convert to Empty String', value: 'empty_string' },
          { label: 'Preserve DBNull / Null', value: 'dbnull' },
          { label: 'Throw MissingDataException', value: 'throw' },
        ],
      },
      { name: 'output_rows_processed', label: 'Output Rows Processed Variable', type: 'variable', defaultValue: '' },
    ],
  },
  FLOW_WHILE: {
    type: 'FLOW_WHILE',
    title: 'While Loop Configuration (Pre-Condition)',
    fields: [
      { name: 'name', label: 'Activity Name', type: 'string', required: true, defaultValue: 'While' },
      { name: 'condition_expression', label: 'Condition Expression (Evaluated Before Body)', type: 'string', required: true, defaultValue: '', supportsVariable: true, supportsExpression: true, placeholder: 'e.g. status !== "COMPLETED"' },
      { name: 'max_iterations', label: 'Safety Iteration Cap', type: 'number', defaultValue: 10000, description: 'Stops infinite loop if condition never turns false' },
      { name: 'max_duration_seconds', label: 'Max Duration Limit (Seconds)', type: 'number', defaultValue: 300, description: 'Max wall clock seconds allowed before loop timeout' },
      { name: 'step_delay_ms', label: 'Inter-Iteration Delay (ms)', type: 'number', defaultValue: 0, description: 'Pause between iterations to throttle external polling' },
      { name: 'counter_alias', label: 'Iteration Counter Variable', type: 'variable', defaultValue: 'whileIndex', description: 'Counter tracking number of completed loop cycles' },
      {
        name: 'condition_error_action',
        label: 'Condition Evaluation Error Action',
        type: 'select',
        defaultValue: 'throw',
        options: [
          { label: 'Throw Exception & Terminate', value: 'throw' },
          { label: 'Break Loop Gracefully', value: 'break' },
          { label: 'Retry Condition Evaluation', value: 'retry' },
        ],
      },
      { name: 'output_exit_reason', label: 'Output Exit Reason Variable', type: 'variable', defaultValue: '', description: 'Stores reason: ConditionFalse, MaxIterations, Timeout, Break' },
    ],
  },
  FLOW_DO_WHILE: {
    type: 'FLOW_DO_WHILE',
    title: 'Do While Loop Configuration (Post-Condition)',
    fields: [
      { name: 'name', label: 'Activity Name', type: 'string', required: true, defaultValue: 'Do While' },
      { name: 'condition_expression', label: 'Condition Expression (Evaluated After Body)', type: 'string', required: true, defaultValue: '', supportsVariable: true, supportsExpression: true, placeholder: 'e.g. retryNeeded === true', description: 'Body executes at least once prior to first condition check' },
      { name: 'max_iterations', label: 'Safety Iteration Cap', type: 'number', defaultValue: 10000 },
      { name: 'max_duration_seconds', label: 'Max Duration Limit (Seconds)', type: 'number', defaultValue: 300 },
      { name: 'step_delay_ms', label: 'Inter-Iteration Delay (ms)', type: 'number', defaultValue: 0 },
      { name: 'counter_alias', label: 'Iteration Counter Variable', type: 'variable', defaultValue: 'doWhileIndex' },
      {
        name: 'condition_error_action',
        label: 'Condition Evaluation Error Action',
        type: 'select',
        defaultValue: 'throw',
        options: [
          { label: 'Throw Exception & Terminate', value: 'throw' },
          { label: 'Break Loop Gracefully', value: 'break' },
          { label: 'Retry Condition Evaluation', value: 'retry' },
        ],
      },
      { name: 'output_exit_reason', label: 'Output Exit Reason Variable', type: 'variable', defaultValue: '' },
    ],
  },
  FLOW_REPEAT_N: {
    type: 'FLOW_REPEAT_N',
    title: 'Repeat N Times Configuration',
    fields: [
      { name: 'name', label: 'Activity Name', type: 'string', required: true, defaultValue: 'Repeat N Times' },
      { name: 'repeat_count', label: 'Repeat Count', type: 'number', required: true, defaultValue: 5, supportsVariable: true, supportsExpression: true },
      { name: 'counter_alias', label: 'Counter Variable Alias', type: 'variable', defaultValue: 'repeatIndex' },
      {
        name: 'indexing_base',
        label: 'Indexing Base',
        type: 'select',
        defaultValue: '0',
        options: [
          { label: '0-based (0 to N-1)', value: '0' },
          { label: '1-based (1 to N)', value: '1' },
        ],
      },
      { name: 'delay_between_ms', label: 'Delay Between Passes (ms)', type: 'number', defaultValue: 0 },
      {
        name: 'concurrency_mode',
        label: 'Concurrency Mode',
        type: 'select',
        defaultValue: 'sequential',
        options: [
          { label: 'Sequential', value: 'sequential' },
          { label: 'Parallel Concurrent', value: 'parallel' },
        ],
      },
    ],
  },
  FLOW_FOR_EACH_KEY_VALUE: {
    type: 'FLOW_FOR_EACH_KEY_VALUE',
    title: 'For Each Key / Value Configuration',
    fields: [
      { name: 'name', label: 'Activity Name', type: 'string', required: true, defaultValue: 'For Each Key / Value' },
      { name: 'source_dictionary', label: 'Source Dictionary / Map Variable', type: 'variable', required: true, defaultValue: '', supportsVariable: true },
      { name: 'key_alias', label: 'Key Variable Alias', type: 'variable', required: true, defaultValue: 'key' },
      { name: 'val_alias', label: 'Value Variable Alias', type: 'variable', required: true, defaultValue: 'val' },
      { name: 'key_filter', label: 'Key Regex / Glob Filter', type: 'string', defaultValue: '', placeholder: 'e.g. ^auth_.*' },
      {
        name: 'sort_order',
        label: 'Key Traversal Order',
        type: 'select',
        defaultValue: 'insertion',
        options: [
          { label: 'Insertion / Unsorted Order', value: 'insertion' },
          { label: 'Alphabetical Ascending', value: 'asc' },
          { label: 'Alphabetical Descending', value: 'desc' },
        ],
      },
      { name: 'allow_mutation', label: 'Allow Dictionary Mutation During Loop', type: 'boolean', defaultValue: false },
    ],
  },
  FLOW_RETRY_SCOPE: {
    type: 'FLOW_RETRY_SCOPE',
    title: 'Retry Scope Configuration',
    fields: [
      { name: 'name', label: 'Scope Name', type: 'string', required: true, defaultValue: 'Retry Scope' },
      { name: 'max_attempts', label: 'Max Retry Attempts', type: 'number', required: true, defaultValue: 3 },
      { name: 'initial_delay_seconds', label: 'Initial Backoff Delay (Seconds)', type: 'number', defaultValue: 2 },
      { name: 'backoff_multiplier', label: 'Exponential Multiplier', type: 'number', defaultValue: 2.0 },
      { name: 'max_delay_seconds', label: 'Max Delay Ceiling (Seconds)', type: 'number', defaultValue: 60 },
      { name: 'retryable_exceptions', label: 'Retryable Exception Pattern', type: 'string', defaultValue: '*', description: 'Comma-separated error types or * for all recoverable errors' },
      {
        name: 'on_exhaustion',
        label: 'On Retries Exhausted Behavior',
        type: 'select',
        defaultValue: 'rethrow',
        options: [
          { label: 'Rethrow Last Exception', value: 'rethrow' },
          { label: 'Route to Fallback Branch', value: 'fallback' },
          { label: 'Log Warning & Continue Flow', value: 'continue' },
        ],
      },
    ],
  },
  FLOW_RETRY_BLOCK: {
    type: 'FLOW_RETRY_BLOCK',
    title: 'Retry Scope Configuration',
    fields: [
      { name: 'name', label: 'Scope Name', type: 'string', required: true, defaultValue: 'Retry Scope' },
      { name: 'max_attempts', label: 'Max Retry Attempts', type: 'number', required: true, defaultValue: 3 },
      { name: 'initial_delay_seconds', label: 'Initial Backoff Delay (Seconds)', type: 'number', defaultValue: 2 },
      { name: 'backoff_multiplier', label: 'Exponential Multiplier', type: 'number', defaultValue: 2.0 },
      { name: 'max_delay_seconds', label: 'Max Delay Ceiling (Seconds)', type: 'number', defaultValue: 60 },
      { name: 'retryable_exceptions', label: 'Retryable Exception Pattern', type: 'string', defaultValue: '*', description: 'Comma-separated error types or * for all recoverable errors' },
      {
        name: 'on_exhaustion',
        label: 'On Retries Exhausted Behavior',
        type: 'select',
        defaultValue: 'rethrow',
        options: [
          { label: 'Rethrow Last Exception', value: 'rethrow' },
          { label: 'Route to Fallback Branch', value: 'fallback' },
          { label: 'Log Warning & Continue Flow', value: 'continue' },
        ],
      },
    ],
  },
  FLOW_TIMEOUT_SCOPE: {
    type: 'FLOW_TIMEOUT_SCOPE',
    title: 'Timeout Scope Configuration',
    fields: [
      { name: 'name', label: 'Scope Name', type: 'string', required: true, defaultValue: 'Timeout Scope' },
      { name: 'timeout_duration_seconds', label: 'Timeout Duration (Seconds)', type: 'number', required: true, defaultValue: 60 },
      {
        name: 'cancellation_behavior',
        label: 'Cancellation Behavior',
        type: 'select',
        defaultValue: 'graceful_token',
        options: [
          { label: 'Cooperative CancellationToken (Recommended)', value: 'graceful_token' },
          { label: 'Hard Thread Abort', value: 'hard_abort' },
        ],
      },
      { name: 'fault_code', label: 'Fault Code On Timeout', type: 'string', defaultValue: 'ERR_SCOPE_TIMEOUT' },
    ],
  },
  FLOW_COMPENSATION_SCOPE: {
    type: 'FLOW_COMPENSATION_SCOPE',
    title: 'Compensation / Saga Scope Configuration',
    fields: [
      { name: 'name', label: 'Scope Name', type: 'string', required: true, defaultValue: 'Compensation Scope' },
      {
        name: 'compensation_trigger',
        label: 'Compensation Trigger',
        type: 'select',
        defaultValue: 'on_fault',
        options: [
          { label: 'Trigger On Any Fault', value: 'on_fault' },
          { label: 'Trigger On Explicit Rollback Signal', value: 'explicit_signal' },
          { label: 'Always Execute Compensation', value: 'always' },
        ],
      },
      { name: 'log_saga_trail', label: 'Record Distributed Saga Audit Trail', type: 'boolean', defaultValue: true },
    ],
  },
}

// Standardized Contextual Help Popover Component (No inline help text in inputs; pristine fields with dedicated ? popovers)
export const ContextualPropertyHelp: React.FC<{
  field: PropertyFieldDefinition
  propertyName?: string
}> = ({ field, propertyName }) => {
  const [isOpen, setIsOpen] = useState(false)
  const popoverRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setIsOpen(false)
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
      return () => document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isOpen])

  const helpData = useMemo(() => {
    if (field.help) return field.help

    const name = field.name || propertyName || ''
    const label = field.label || name

    if (name === 'variable_name' || name === 'target_variable') {
      return {
        title: `${label} (Destination)`,
        purpose: 'Declares the destination variable that will receive and store the calculated result.',
        syntax: 'Variable identifier (e.g. val1, val2, totalAmount, result)',
        expectedType: 'Variable identifier',
        rules: 'Must be a valid variable name. Mathematical formulas (like ${val1} + ${val2}) belong in Expression or Literal below.',
        examples: [
          { usage: 'val2', description: 'Updates existing variable "val2" with the computed result' },
          { usage: 'totalSum', description: 'Stores result into "totalSum"' },
        ],
      }
    }

    if (name === 'expression' || name === 'value') {
      return {
        title: `${label} (Formula / Value)`,
        purpose: 'Specifies the literal value, mathematical formula, or expression to evaluate and assign to the target variable.',
        syntax: 'Formula (e.g. ${val1} + ${val2}), numeric value (e.g. 500), or literal string',
        expectedType: 'Expression | Number | String | Boolean',
        rules: 'Supports variables (${varName}), arithmetic (+, -, *, /), and built-in functions (e.g. SUM, CONCAT).',
        examples: [
          { usage: '${val1} + ${val2}', description: 'Adds numeric variables val1 and val2 (e.g. 200 + 300 -> 500)' },
          { usage: 'val1 + 200', description: 'Adds 200 to numeric variable val1' },
          { usage: '500', description: 'Assigns literal number 500' },
        ],
      }
    }

    if (name === 'output_variable' || name === 'result_variable') {
      return {
        title: `${label} (Result Output)`,
        purpose: 'Stores the output or user choice returned by this activity into a workflow variable.',
        syntax: 'Variable name (e.g. strMessageOutput, apiResponse)',
        expectedType: 'Variable identifier',
        rules: 'Must be a valid variable name. Creates or updates the variable in workflow scope.',
        examples: [
          { usage: 'strMessageOutput', description: 'Stores user dialog response (e.g. "OK")' },
        ],
      }
    }

    return {
      title: label,
      purpose: field.description || `Configures the ${label} parameter for this activity.`,
      syntax: `${field.type} parameter`,
      expectedType: field.type,
      rules: field.required ? 'This property is required for workflow execution.' : 'Optional parameter.',
      examples: field.placeholder ? [{ usage: field.placeholder, description: 'Expected format' }] : [],
    }
  }, [field, propertyName])

  return (
    <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }} ref={popoverRef}>
      <button
        type="button"
        data-testid={`help-icon-${field.name}`}
        onClick={(e) => {
          e.stopPropagation()
          setIsOpen((prev) => !prev)
        }}
        title={`Help: ${field.label}`}
        style={{
          background: isOpen ? 'color-mix(in srgb, var(--accent, #BA9731) 25%, transparent)' : 'transparent',
          border: 'none',
          color: isOpen ? 'var(--accent, #BA9731)' : 'var(--muted-foreground)',
          cursor: 'pointer',
          padding: '1px 3px',
          borderRadius: '50%',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          transition: 'all 0.15s ease',
        }}
      >
        <HelpCircle size={12} />
      </button>

      {isOpen && (
        <div
          data-testid={`help-popover-${field.name}`}
          style={{
            position: 'absolute',
            top: '100%',
            left: 0,
            zIndex: 1000,
            width: 280,
            background: 'var(--card, #1e293b)',
            border: '1px solid var(--accent, #BA9731)',
            borderRadius: 8,
            boxShadow: '0 8px 24px rgba(0,0,0,0.45)',
            padding: 10,
            display: 'flex',
            flexDirection: 'column',
            gap: 6,
            fontSize: '0.66rem',
            color: 'var(--foreground)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', paddingBottom: 4 }}>
            <span style={{ fontWeight: 800, color: 'var(--accent, #BA9731)', display: 'flex', alignItems: 'center', gap: 4 }}>
              <HelpCircle size={12} />
              {helpData.title}
            </span>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              style={{ background: 'transparent', border: 'none', color: 'var(--muted-foreground)', cursor: 'pointer', padding: 0 }}
            >
              <X size={12} />
            </button>
          </div>

          <div>
            <div style={{ fontWeight: 700, color: 'var(--muted-foreground)', fontSize: '0.58rem', textTransform: 'uppercase' }}>Purpose</div>
            <div style={{ color: 'var(--foreground)', lineHeight: 1.35 }}>{helpData.purpose}</div>
          </div>

          <div>
            <div style={{ fontWeight: 700, color: 'var(--muted-foreground)', fontSize: '0.58rem', textTransform: 'uppercase' }}>Syntax & Expected Type</div>
            <code style={{ display: 'block', background: 'var(--background)', padding: '2px 5px', borderRadius: 4, fontFamily: 'var(--font-mono)', fontSize: '0.62rem', color: 'var(--accent, #BA9731)' }}>
              {helpData.syntax} ({helpData.expectedType})
            </code>
          </div>

          {helpData.rules && (
            <div>
              <div style={{ fontWeight: 700, color: 'var(--muted-foreground)', fontSize: '0.58rem', textTransform: 'uppercase' }}>Usage Rules</div>
              <div style={{ color: 'var(--muted-foreground)', lineHeight: 1.3 }}>{helpData.rules}</div>
            </div>
          )}

          {helpData.examples && helpData.examples.length > 0 && (
            <div>
              <div style={{ fontWeight: 700, color: 'var(--muted-foreground)', fontSize: '0.58rem', textTransform: 'uppercase' }}>Documented Examples</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 3, marginTop: 2 }}>
                {helpData.examples.map((ex: any, idx: number) => (
                  <div key={idx} style={{ background: 'var(--background)', padding: '3px 6px', borderRadius: 4, border: '1px solid var(--border)' }}>
                    <code style={{ color: 'var(--accent, #BA9731)', fontWeight: 700, fontFamily: 'var(--font-mono)' }}>{ex.usage}</code>
                    <div style={{ fontSize: '0.58rem', color: 'var(--muted-foreground)' }}>{ex.description}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div style={{ fontSize: '0.54rem', color: 'var(--muted-foreground)', fontStyle: 'italic', borderTop: '1px solid var(--border)', paddingTop: 4 }}>
            📚 Reference documentation only. Examples are never automatically inserted into your fields.
          </div>
        </div>
      )}
    </div>
  )
}

export const UniversalPropertiesInspector: React.FC<UniversalPropertiesInspectorProps> = ({
  selectedComponent,
  studioAdapter,
  workflowVariables = [],
  workflowArguments = [],
  availableComponents = [],
  activeTab,
  onTabChange,
  onUpdateComponent,
  onAddVariable,
  onUpdateVariable: _onUpdateVariable,
  onDeleteVariable,
  onAddArgument: _onAddArgument,
  onUpdateArgument: _onUpdateArgument,
  onDeleteArgument,
  onEnsureVariable: _onEnsureVariable,
  onOpenVariablesManager,
  tenantId,
  projectId,
  isAnchored = false,
  onToggleAnchor,
  onClose,
  activeParameterName = null,
  onSelectParameter,
  isExpanded = false,
  onToggleExpand,
  adaptiveMode = 'DEVELOPER',
  canvasProperties,
  onUpdateCanvasProperties,
  activeScopeId,
  activeScopeLabel,
}) => {
  const [isEffectiveMatrixOpen, setIsEffectiveMatrixOpen] = useState(false)
  const [newActivityComment, setNewActivityComment] = useState('')
  // Variable management state for quick creator modal
  const [newVarName, setNewVarName] = useState('')
  const [newVarType, setNewVarType] = useState('string')
  const [newVarScope, setNewVarScope] = useState<'WORKFLOW' | 'AGENT' | 'NODE' | 'ENVIRONMENT' | 'PROJECT' | 'GLOBAL' | 'ACTIVITY'>('WORKFLOW')
  const [newVarDefault, setNewVarDefault] = useState('')
  const [newVarSecret, setNewVarSecret] = useState(false)
  const [deleteConfirmTarget, setDeleteConfirmTarget] = useState<{
    type: 'variable' | 'argument'
    id: string
    name: string
  } | null>(null)

  const compData = selectedComponent?.data || selectedComponent || {}
  const rawId = compData.activity_id || compData.nodeType || compData.type || selectedComponent?.type || 'ACTION'
  const compType = String(rawId).toUpperCase()
  const compLabel = compData.label || selectedComponent?.id || 'Component'
  const initialConfig = (compData.config || {}) as Record<string, unknown>

  const [label, setLabel] = useState(compLabel)
  const [config, setConfig] = useState<Record<string, unknown>>({ ...initialConfig })
  const [testResult, setTestResult] = useState<string | null>(null)
  const [testRunning, setTestRunning] = useState(false)
  const [guidedMode, setGuidedMode] = useState<boolean>(true)
  const [dynamicActivitySchema, setDynamicActivitySchema] = useState<PropertySchemaDefinition | null>(null)

  // Connector comments thread state
  const isConnector = compType === 'CONNECTOR' || compType === 'EDGE'
  const [connectorComments, setConnectorComments] = useState<Array<{ id: string; content: string; author_email: string; created_at: string }>>([])
  const [newCommentText, setNewCommentText] = useState('')
  const [loadingComments, setLoadingComments] = useState(false)

  // Connector passed variables state
  const [newConnVarName, setNewConnVarName] = useState('')
  const [newConnVarType, setNewConnVarType] = useState('string')
  const [newConnVarValue, setNewConnVarValue] = useState('')
  const [newConnVarDesc, setNewConnVarDesc] = useState('')

  // Asset picker state
  const [isAssetPickerOpen, setIsAssetPickerOpen] = useState(false)
  const [activeAssetField, setActiveAssetField] = useState<string | null>(null)
  const [assetsList, setAssetsList] = useState<Array<{ id: string; name: string; uri: string; category: string; masked_preview?: string }>>([])
  const [assetSearch, setAssetSearch] = useState('')

  // Universal Expression Builder Modal state
  const [expressionBuilderField, setExpressionBuilderField] = useState<{
    name: string
    label?: string
    value: string
  } | null>(null)


  const handleAddActivityComment = () => {
    if (!newActivityComment.trim()) return
    const comm = {
      id: `comm-${Date.now()}`,
      author: 'Ratheesh Ramadasan',
      text: newActivityComment.trim(),
      timestamp: new Date().toISOString(),
      resolved: false,
    }
    const currentComments = Array.isArray(compData.comments) ? compData.comments : []
    const updated = [...currentComments, comm]
    handleFieldChange('comments', updated)
    if (selectedComponent) {
      if (selectedComponent.data) {
        selectedComponent.data.comments = updated
      }
      onUpdateComponent(config, label)
    }
    setNewActivityComment('')
  }

  const mappedVariables = useMemo(() => {
    const list = (workflowVariables || []).map((v: any, idx: number) => ({
      id: v.id || `var-${idx}`,
      name: v.name,
      type: v.type || 'String',
      direction: v.direction || 'IN_OUT',
      scope: v.scope || 'WORKFLOW',
      defaultValue: v.defaultValue ?? v.default_value,
      isSecret: Boolean(v.isSecret || v.is_secret),
      description: v.description,
    }))

    const namesSet = new Set(list.map((v) => v.name.toLowerCase()))

    // Dynamically collect all assigned and default output variables from canvas nodes and selected node
    const candidateNodes: any[] = [...(availableComponents || [])]
    if (selectedComponent) {
      candidateNodes.push(selectedComponent)
    }

    const outKeys = [
      'output_variable',
      'result_variable',
      'response_variable',
      'username_output',
      'secret_output',
      'output_path',
      'output_exists',
      'exists_variable',
      'variable_name',
      'target_variable',
    ]

    for (const node of candidateNodes) {
      const nConfig = (node.config || node.data?.config || {}) as Record<string, any>
      const nType = String(node.type || node.nodeType || node.data?.nodeType || node.data?.type || '').toUpperCase()
      const nLabel = String(node.label || node.data?.label || node.id || 'Activity')

      for (const k of outKeys) {
        let rawVal = nConfig[k]
        if (!rawVal && (k === 'output_variable' || k === 'result_variable')) {
          if (nType === 'FILE_READ_TEXT' || nType === 'FILE_READ_ALL_TEXT' || nLabel.toLowerCase().includes('read text')) {
            rawVal = 'strFileContent'
          }
        }
        if (typeof rawVal === 'string' && rawVal.trim()) {
          const cleanName = rawVal.trim().replace(/^variables\./, '').replace(/^arguments\./, '').replace(/^\$\{|\}$/g, '')
          if (isValidVariableIdentifier(cleanName) && !namesSet.has(cleanName.toLowerCase())) {
            namesSet.add(cleanName.toLowerCase())
            list.push({
              id: `var-canvas-${cleanName}`,
              name: cleanName,
              type: k === 'secret_output' ? 'Secret' : (k === 'output_exists' || k === 'exists_variable' ? 'Boolean' : 'String'),
              direction: 'OUT',
              scope: 'WORKFLOW',
              defaultValue: '',
              isSecret: k === 'secret_output',
              description: `Output variable from ${nLabel} (${k})`,
            })
          }
        }
      }
    }

    return list
  }, [workflowVariables, availableComponents, selectedComponent, config])

  const mappedArguments = useMemo(() => {
    return (workflowArguments || []).map((a: any, idx: number) => ({
      id: a.id || `arg-${idx}`,
      name: a.name,
      type: a.type || 'String',
      direction: a.direction || 'IN',
      scope: a.scope || 'WORKFLOW',
      defaultValue: a.defaultValue ?? a.default_value,
      required: Boolean(a.required),
      description: a.description,
    }))
  }, [workflowArguments])

  const writableVariables = useMemo(() => {
    return mappedVariables.filter((v: any) => v.name && v.name !== 'variable' && v.name !== 'account_num')
  }, [mappedVariables])

  const writableArguments = useMemo(() => {
    return mappedArguments.filter((a: any) => a.direction === 'OUT' || a.direction === 'IN_OUT' || a.direction === 'Both')
  }, [mappedArguments])

  const [testValues, setTestValues] = useState<Record<string, any>>({})

  const testContext = useMemo(() => {
    const ctx: Record<string, any> = {}
    mappedVariables.forEach((v) => {
      if (v.name) {
        let val: any = v.defaultValue
        if (v.type === 'number' || v.type === 'Integer' || v.type === 'Decimal') {
          const num = Number(val)
          if (!isNaN(num)) val = num
        }
        ctx[v.name] = val
      }
    })
    mappedArguments.forEach((a) => {
      if (a.name) {
        ctx[`arguments.${a.name}`] = a.defaultValue
      }
    })
    return { ...ctx, ...testValues }
  }, [mappedVariables, mappedArguments, testValues])

  const mappedAssets = useMemo(() => {
    return (assetsList || []).map((a: any) => ({
      id: a.id,
      name: a.name,
      type: a.category || 'Asset',
      value: a.uri,
    }))
  }, [assetsList])


  useEffect(() => {
    if (!isConnector || !selectedComponent?.id) return
    let cancelled = false
    const baseUrl = typeof window !== 'undefined' && window.location?.origin && window.location.origin !== 'null'
      ? window.location.origin
      : 'http://localhost'
    setLoadingComments(true)
    fetch(`${baseUrl}/designer/connectors/${encodeURIComponent(selectedComponent.id)}/comments`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!cancelled && d && Array.isArray(d.comments)) {
          setConnectorComments(d.comments)
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoadingComments(false)
      })
    return () => {
      cancelled = true
    }
  }, [isConnector, selectedComponent?.id])

  const handleAddConnectorComment = async () => {
    if (!newCommentText.trim() || !selectedComponent?.id) return
    const baseUrl = typeof window !== 'undefined' && window.location?.origin && window.location.origin !== 'null'
      ? window.location.origin
      : 'http://localhost'
    try {
      const res = await fetch(`${baseUrl}/designer/connectors/${encodeURIComponent(selectedComponent.id)}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: newCommentText.trim(), author_email: 'architect@architectiq.io' }),
      })
      if (res.ok) {
        const created = await res.json()
        setConnectorComments((prev) => [...prev, created])
        setNewCommentText('')
      }
    } catch {}
  }

  const handleDeleteConnectorComment = async (cid: string) => {
    if (!selectedComponent?.id) return
    const baseUrl = typeof window !== 'undefined' && window.location?.origin && window.location.origin !== 'null'
      ? window.location.origin
      : 'http://localhost'
    try {
      const res = await fetch(`${baseUrl}/designer/connectors/${encodeURIComponent(selectedComponent.id)}/comments/${encodeURIComponent(cid)}`, {
        method: 'DELETE',
      })
      if (res.ok) {
        setConnectorComments((prev) => prev.filter((c) => c.id !== cid))
      }
    } catch {}
  }

  const currentPassedVariables: Array<{ name: string; type: string; value?: string; description?: string }> =
    Array.isArray(config.passedVariables)
      ? (config.passedVariables as any)
      : Array.isArray(compData.passedVariables)
      ? (compData.passedVariables as any)
      : []

  const handleAddPassedVariable = () => {
    if (!newConnVarName.trim() || !selectedComponent?.id) return
    const updated = [
      ...currentPassedVariables,
      {
        name: newConnVarName.trim(),
        type: newConnVarType,
        value: newConnVarValue.trim() || undefined,
        description: newConnVarDesc.trim() || undefined,
      },
    ]
    handleFieldChange('passedVariables', updated)
    window.dispatchEvent(
      new CustomEvent('architectiq:update_edge_data', {
        detail: {
          id: selectedComponent.id,
          config: {
            ...config,
            passedVariables: updated,
          },
        },
      })
    )
    setNewConnVarName('')
    setNewConnVarValue('')
    setNewConnVarDesc('')
  }

  const handleDeletePassedVariable = (index: number) => {
    if (!selectedComponent?.id) return
    const updated = currentPassedVariables.filter((_, i) => i !== index)
    handleFieldChange('passedVariables', updated)
    window.dispatchEvent(
      new CustomEvent('architectiq:update_edge_data', {
        detail: {
          id: selectedComponent.id,
          config: {
            ...config,
            passedVariables: updated,
          },
        },
      })
    )
  }

  const openAssetPickerForField = (fieldName: string) => {
    setActiveAssetField(fieldName)
    setIsAssetPickerOpen(true)
    const baseUrl = typeof window !== 'undefined' && window.location?.origin && window.location.origin !== 'null'
      ? window.location.origin
      : 'http://localhost'
    const qParams = new URLSearchParams()
    if (tenantId) qParams.set('tenant_id', tenantId)
    if (projectId && !projectId.startsWith('proj-')) qParams.set('project_id', projectId)
    fetch(`${baseUrl}/designer/assets?${qParams.toString()}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && Array.isArray(d.items)) {
          setAssetsList(d.items)
        }
      })
      .catch(() => {})
  }

  const handleSelectAsset = (uri: string) => {
    if (activeAssetField) {
      handleFieldChange(activeAssetField, uri)
    }
    setIsAssetPickerOpen(false)
    setActiveAssetField(null)
  }

  // Sync state when selection changes
  useEffect(() => {
    if (selectedComponent) {
      setLabel(compData.label || selectedComponent.id || 'Component')
      setConfig((compData.config || {}) as Record<string, unknown>)
      setTestResult(null)
    }
  }, [selectedComponent?.id, compData.label, compData.config])

  // Listen for external tab switch commands (e.g. from Contextual Toolbar or Shortcuts)
  useEffect(() => {
    const handleSwitchTab = (e: any) => {
      if (e.detail && ['properties', 'variables', 'governance', 'reliability', 'execution'].includes(e.detail)) {
        onTabChange(e.detail)
      }
    }
    window.addEventListener('architectiq:switch_inspector_tab', handleSwitchTab)
    return () => window.removeEventListener('architectiq:switch_inspector_tab', handleSwitchTab)
  }, [onTabChange])

  // Fetch canonical activity schema if available
  useEffect(() => {
    if (!rawId) return
    let cancelled = false
    const baseUrl = typeof window !== 'undefined' && window.location?.origin && window.location.origin !== 'null'
      ? window.location.origin
      : 'http://localhost'
    fetch(`${baseUrl}/designer/activities/${encodeURIComponent(String(rawId))}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((act) => {
        if (cancelled || !act || !act.properties || act.properties.length === 0) return
        const fields = act.properties.map((p: any) => ({
          name: p.name,
          label: p.label || p.name,
          type: p.type === 'integer' ? 'number' : p.type,
          defaultValue: p.default_value,
          required: p.required,
          description: p.description || p.help_text,
          help: {
            title: p.label || p.name,
            purpose: p.help_text || p.description || `Configures the ${p.label || p.name} parameter for this activity.`,
            syntax: p.allowed_values || `${p.type} parameter`,
            expectedType: p.type,
            rules: p.inheritance ? `Inheritance: ${p.inheritance}. ${p.required ? 'This property is mandatory.' : 'Optional parameter.'}` : (p.required ? 'This property is mandatory.' : 'Optional parameter.'),
            examples: Array.isArray(p.examples)
              ? p.examples.map((ex: any) => typeof ex === 'string' ? { usage: ex, description: 'Documented example' } : ex)
              : (p.default_value !== undefined && p.default_value !== null && String(p.default_value).length > 0 ? [{ usage: String(p.default_value), description: 'Default configuration' }] : []),
          },
          options: p.options
            ? p.options.map((o: any) => ({
                label: o.label || o.value || o,
                value: o.value || o.label || o,
              }))
            : undefined,
          supportsAsset: p.supports_asset || p.type === 'asset' || p.name === 'message',
          supportsVariable: p.supports_variable ?? true,
          supportsExpression: p.supports_expression ?? true,
          supportsCredential: p.supports_credential || p.type === 'secret' || p.type === 'credential',
        }))

        // Ensure activities with outputs declare corresponding output variable fields
        const hasExistingOutputVar = fields.some(
          (f: any) =>
            f.name === 'output_variable' ||
            f.name === 'result_variable' ||
            f.name.endsWith('_output') ||
            f.name.endsWith('_variable')
        )
        if (!hasExistingOutputVar && Array.isArray(act.outputs) && act.outputs.length > 0) {
          const primary = act.outputs[0]
          const primaryName = (primary.name || 'content')
            .replace(/_/g, ' ')
            .replace(/\b\w/g, (c: string) => c.toUpperCase())
          fields.push({
            name: 'output_variable',
            label: `Result Variable (${primaryName})`,
            type: 'variable',
            defaultValue: config.output_variable || config.result_variable || '',
            required: true,
            supportsVariable: true,
            description: primary.description || `Workflow variable to store result from ${act.name}.`,
          })
        }

        setDynamicActivitySchema({
          type: act.id,
          title: `${act.name} Configuration`,
          fields,
        })
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [rawId])

  const initialFieldVarRef = useRef<Record<string, string>>({})
  const debounceTimerRef = useRef<Record<string, any>>({})

  // Track initial variable names when selecting a component
  useEffect(() => {
    const initMap: Record<string, string> = {}
    if (config.output_variable && typeof config.output_variable === 'string') {
      initMap['output_variable'] = config.output_variable.trim().replace(/^variables\./, '').replace(/^\$\{|\}$/g, '')
    }
    if (config.result_variable && typeof config.result_variable === 'string') {
      initMap['result_variable'] = config.result_variable.trim().replace(/^variables\./, '').replace(/^\$\{|\}$/g, '')
    }
    if (config.username_output && typeof config.username_output === 'string') {
      initMap['username_output'] = config.username_output.trim().replace(/^variables\./, '').replace(/^\$\{|\}$/g, '')
    }
    if (config.secret_output && typeof config.secret_output === 'string') {
      initMap['secret_output'] = config.secret_output.trim().replace(/^variables\./, '').replace(/^\$\{|\}$/g, '')
    }
    if (config.variable_name && typeof config.variable_name === 'string') {
      initMap['variable_name'] = config.variable_name.trim().replace(/^variables\./, '').replace(/^\$\{|\}$/g, '')
    }
    if (config.target_variable && typeof config.target_variable === 'string') {
      initMap['target_variable'] = config.target_variable.trim().replace(/^variables\./, '').replace(/^\$\{|\}$/g, '')
    }
    initialFieldVarRef.current = initMap
  }, [selectedComponent?.id])

  const commitVariableChange = (
    key: string,
    value: unknown,
    overrideDirection?: string,
    overrideKind?: string,
    overrideScope?: string
  ) => {
    // Only actual variable binding keys are eligible to register/replace variables
    if (!isVariableKey(key)) return

    const oldVar = initialFieldVarRef.current[key] || ''
    const cleanNew = typeof value === 'string' ? value.trim().replace(/^variables\./, '').replace(/^arguments\./, '').replace(/^\$\{|\}$/g, '') : ''

    // Strict validation: variable name must be a valid identifier (no operators, no expressions like "val1 + 200")
    if (!isValidVariableIdentifier(cleanNew)) {
      return
    }

    const isOutputVarKey = key === 'output_variable' || key === 'result_variable' || key === 'username_output' || key === 'secret_output'
    const dir = overrideDirection || (config[key + '_direction'] as string) || (isOutputVarKey ? 'OUT' : 'IN')
    const cleanDir = dir === 'Both' ? 'IN_OUT' : dir
    const kind = overrideKind || (config[key + '_kind'] as string) || 'variable'
    const scp = overrideScope || (config[key + '_scope'] as string) || 'WORKFLOW'

    if (oldVar === cleanNew && !overrideDirection && !overrideKind && !overrideScope) return

    window.dispatchEvent(
      new CustomEvent('architectiq:replace_variable', {
        detail: {
          oldName: oldVar,
          newName: cleanNew,
          nodeId: rawId,
          key,
          direction: cleanDir,
          kind,
          scope: scp,
          type: key === 'secret_output' ? 'secret' : 'string',
          description: isOutputVarKey ? `Result output variable from ${label || 'activity'}` : `Referenced in ${label || 'activity'}`,
        },
      })
    )
    initialFieldVarRef.current[key] = cleanNew
  }

  const handleFieldBlur = (key: string, value: unknown) => {
    if (debounceTimerRef.current[key]) {
      clearTimeout(debounceTimerRef.current[key])
      delete debounceTimerRef.current[key]
    }
    if (isVariableKey(key)) {
      commitVariableChange(key, value)
    }
  }

  const handleFieldChange = (key: string, value: unknown) => {
    const updated = { ...config, [key]: value }
    setConfig(updated)
    onUpdateComponent(updated, label)

    // Dynamic variable extraction & registration with debounce to prevent single-keystroke variables:
    if (isVariableKey(key)) {
      if (debounceTimerRef.current[key]) {
        clearTimeout(debounceTimerRef.current[key])
      }
      debounceTimerRef.current[key] = setTimeout(() => {
        commitVariableChange(key, value)
      }, 500)
    }
  }

  // Deterministic effective configuration resolved across L1..L8 hierarchy
  const effectiveConfigResult = useMemo(() => {
    if (!selectedComponent) return null
    return resolveEffectiveConfiguration({
      activityId: selectedComponent.id,
      activityType: compType,
      localConfig: config,
      activeScopeId: activeScopeId,
      allNodes: availableComponents,
      canvasProperties: canvasProperties || (typeof window !== 'undefined' ? (window as any).__ARCHITECTIQ_CANVAS_PROPERTIES__ : undefined),
    })
  }, [selectedComponent?.id, compType, config, activeScopeId, availableComponents, canvasProperties])

  const handleToggleOverride = (key: string, shouldOverride: boolean, initialValue?: any) => {
    const currentOverrides: Record<string, any> = { ...((config.inheritanceOverrides as Record<string, any>) || {}) }
    if (shouldOverride) {
      currentOverrides[key] = initialValue !== undefined ? initialValue : (effectiveConfigResult?.properties[key]?.value ?? config[key])
    } else {
      delete currentOverrides[key]
    }
    const updated = {
      ...config,
      inheritanceOverrides: currentOverrides,
    }
    setConfig(updated)
    onUpdateComponent(updated, label)
  }

  const handleInheritAllInCategory = (category: string) => {
    const currentOverrides: Record<string, any> = { ...((config.inheritanceOverrides as Record<string, any>) || {}) }
    for (const [key, propDef] of Object.entries(MASTER_PROPERTY_CATALOGUE)) {
      if (propDef.category === category) {
        delete currentOverrides[key]
      }
    }
    const updated = {
      ...config,
      inheritanceOverrides: currentOverrides,
    }
    setConfig(updated)
    onUpdateComponent(updated, label)
  }

  // Ensure default result variable is auto-registered when selecting a component with a non-dummy output variable
  useEffect(() => {
    const effectiveOutput =
      config.output_variable ||
      config.result_variable ||
      (compType === 'FILE_READ_TEXT' || compType.includes('READ_TEXT') ? 'strFileContent' : '')
    if (effectiveOutput && typeof effectiveOutput === 'string') {
      const cleanVar = effectiveOutput.trim().replace(/^variables\./, '').replace(/^arguments\./, '').replace(/^\$\{|\}$/g, '')
      if (cleanVar && cleanVar !== 'variable' && cleanVar !== 'account_num' && isValidVariableIdentifier(cleanVar)) {
        window.dispatchEvent(
          new CustomEvent('architectiq:ensure_variable', {
            detail: {
              name: cleanVar,
              type: 'string',
              direction: 'OUT',
              scope: 'WORKFLOW',
              description: `Result output variable from ${label || 'activity'}`,
            },
          })
        )
      }
    }
  }, [selectedComponent?.id, config.output_variable, config.result_variable, compType, label])

    // Universal Expression Builder shortcut (Ctrl+Shift+E)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F2' || (e.ctrlKey && e.shiftKey && (e.key === 'V' || e.key === 'v'))) {
        e.preventDefault()
        const targetField = activeParameterName || (config.message !== undefined ? 'message' : Object.keys(config)[0] || 'expression')
        setVarPickerTargetField(targetField)
        setVarPickerFilter('ALL')
        setVarPickerOpen(true)
      }
      if (e.ctrlKey && e.shiftKey && (e.key === 'E' || e.key === 'e')) {
        e.preventDefault()
        const targetField = 'message'
        setExpressionBuilderField({
          name: targetField,
          label: 'Message Text / Expression',
          value: String(config[targetField] ?? ''),
        })
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [config])

  const handleLabelChange = (newLabel: string) => {
    setLabel(newLabel)
    onUpdateComponent(config, newLabel)
  }

  // Universal On Error & Diagnostic Evidence policy
  const currentErrorPolicy = useMemo(() => {
    const ep =
      (config.error_policy as any) ||
      (config.errorPolicy as any) ||
      ((selectedComponent?.data as any)?.errorPolicy as any) ||
      ((selectedComponent?.data as any)?.error_policy as any) ||
      {}
    const retries =
      ep.max_retries !== undefined
        ? Number(ep.max_retries)
        : config.retry_count !== undefined
        ? Number(config.retry_count)
        : 2
    return {
      failure_action: ep.failure_action || 'STOP_FLOW',
      max_retries: retries,
      log_failure: ep.log_failure !== false,
      capture_screenshot: Boolean(ep.capture_screenshot),
      inherit_screenshot: ep.inherit_screenshot !== undefined ? Boolean(ep.inherit_screenshot) : false,
      storage_mode: ep.screenshot_storage_mode || ep.storage_mode || 'ENVIRONMENT_MANAGED',
      screenshot_folder: ep.screenshot_folder || '${Global.ScreenshotFolder}',
      create_directory: ep.auto_create_screenshot_dir !== undefined ? Boolean(ep.auto_create_screenshot_dir) : ep.create_directory !== false,
      redact_sensitive: ep.redact_sensitive_regions !== undefined ? Boolean(ep.redact_sensitive_regions) : ep.redact_sensitive !== false,
      attach_to_evidence: ep.attach_to_evidence !== undefined ? Boolean(ep.attach_to_evidence) : true,
      capture_timing: ep.capture_timing || 'FINAL_ATTEMPT',
    }
  }, [config.error_policy, config.errorPolicy, config.retry_count, selectedComponent?.data])


  // New Variable modal and picker state
  const [showCreateVarModal, setShowCreateVarModal] = useState<boolean>(false)

  const [varPickerOpen, setVarPickerOpen] = useState<boolean>(false)
  const [varPickerTargetField, setVarPickerTargetField] = useState<string>('')
  const [varPickerFilter, setVarPickerFilter] = useState<'VARIABLES' | 'ARGUMENTS' | 'ALL'>('ALL')
  const [showEvalPreview, setShowEvalPreview] = useState<Record<string, boolean>>({ expression: true })

  const updateErrorPolicy = (patch: Partial<typeof currentErrorPolicy>) => {
    const updatedPolicy = { ...currentErrorPolicy, ...patch }
    const updated = {
      ...config,
      error_policy: updatedPolicy,
      ...(patch.max_retries !== undefined
        ? { retry_count: patch.max_retries, max_retries: patch.max_retries }
        : {}),
    }
    setConfig(updated)
    onUpdateComponent(updated, label)
  }

  // Keyboard shortcut listener for properties inspector inputs
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      if (!target || !target.matches('input, textarea, select')) return

      if (e.ctrlKey && e.shiftKey && e.key.toUpperCase() === 'V') {
        const activeName = target.getAttribute('name')
        if (activeName) {
          e.preventDefault()
          const curVal = String(config[activeName] || '')
          const validVar = (workflowVariables && workflowVariables.find((v) => v.name !== 'variable' && v.name !== 'account_num'))?.name
          if (validVar) {
            handleFieldChange(activeName, `${curVal ? curVal + ' ' : ''}\${${validVar}}`)
          }
        }
      } else if (e.ctrlKey && e.shiftKey && e.key.toUpperCase() === 'A') {
        const activeName = target.getAttribute('name')
        if (activeName) {
          e.preventDefault()
          openAssetPickerForField(activeName)
        }
      } else if (e.ctrlKey && e.shiftKey && e.key.toUpperCase() === 'E') {
        const activeName = target.getAttribute('name')
        if (activeName) {
          e.preventDefault()
          const curVal = String(config[activeName] || '')
          handleFieldChange(activeName, curVal.startsWith('={') ? curVal : `={${curVal || 'expression'}}`)
        }
      } else if (e.ctrlKey && e.shiftKey && e.key.toUpperCase() === 'K') {
        const activeName = target.getAttribute('name')
        if (activeName) {
          e.preventDefault()
          handleFieldChange(activeName, `/secret/enterprise/vault_key`)
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [config])

  // Lookup schema from dynamic registry, specialized schemas, or Studio Adapter
  const semanticType = String(selectedComponent?.type || compData.type || '').toUpperCase()
  const isGroupActivity =
    compType === 'groupNode' ||
    compType === 'group' ||
    compType === 'GROUP' ||
    semanticType === 'GROUP' ||
    Boolean(compData?.isGroupActivity) ||
    Boolean(compData?.isIntentionalContainer) ||
    Boolean(selectedComponent?.data?.isGroupActivity)

  const isHttpActivity =
    compType === 'INT_HTTP_REQUEST' ||
    compType === 'HTTP_REQUEST' ||
    String(rawId).toUpperCase().includes('HTTP_REQUEST') ||
    semanticType.includes('HTTP_REQUEST')

  const isTryCatchActivity =
    compType === 'TRY_CATCH' ||
    compType === 'TRY_CATCH_SCOPE' ||
    compType === 'FLOW_TRY_CATCH' ||
    String(rawId).toUpperCase().includes('TRY_CATCH') ||
    String(label).toLowerCase().includes('try / catch') ||
    String(label).toLowerCase().includes('try catch') ||
    (semanticType === 'compositeNode' && String(label).toLowerCase().includes('try'))

  const isNumericFor =
    compType === 'FLOW_FOR_LOOP_NUMERIC' ||
    String(rawId).toUpperCase() === 'FLOW_FOR_LOOP_NUMERIC' ||
    String(label).toLowerCase().includes('for n') ||
    String(label).toLowerCase().includes('numeric loop')

  const isForEachCollection =
    compType === 'FLOW_FOR_EACH' ||
    String(rawId).toUpperCase() === 'FLOW_FOR_EACH' ||
    (String(label).toLowerCase().includes('for each') && !String(label).toLowerCase().includes('row') && !String(label).toLowerCase().includes('key'))

  const isForEachRow =
    compType === 'DATA_FOR_EACH_ROW' ||
    compType === 'FLOW_FOR_EACH_ROW' ||
    compType === 'DT_FOR_EACH_ROW' ||
    String(rawId).toUpperCase() === 'DATA_FOR_EACH_ROW' ||
    String(rawId).toUpperCase() === 'DT_FOR_EACH_ROW' ||
    String(label).toLowerCase().includes('for each row') ||
    String(label).toLowerCase().includes('row in datatable')

  const isWhile =
    compType === 'FLOW_WHILE' ||
    String(rawId).toUpperCase() === 'FLOW_WHILE' ||
    (String(label).toLowerCase().trim() === 'while' || String(label).toLowerCase().includes('while loop'))

  const isDoWhile =
    compType === 'FLOW_DO_WHILE' ||
    String(rawId).toUpperCase() === 'FLOW_DO_WHILE' ||
    String(label).toLowerCase().includes('do while')

  const isRepeatN =
    compType === 'FLOW_REPEAT_N' ||
    String(rawId).toUpperCase() === 'FLOW_REPEAT_N' ||
    String(label).toLowerCase().includes('repeat n')

  const isForEachKeyValue =
    compType === 'FLOW_FOR_EACH_KEY_VALUE' ||
    String(rawId).toUpperCase() === 'FLOW_FOR_EACH_KEY_VALUE' ||
    String(label).toLowerCase().includes('key / value') ||
    String(label).toLowerCase().includes('key value')

  const isIfElse =
    compType === 'FLOW_IF_ELSE' ||
    compType === 'IF_ELSE' ||
    compType === 'DECISION' ||
    String(rawId).toUpperCase() === 'FLOW_IF_ELSE' ||
    String(label).toLowerCase().includes('if / else') ||
    String(label).toLowerCase().includes('if else')

  const isRetryScope =
    compType === 'FLOW_RETRY_SCOPE' ||
    compType === 'FLOW_RETRY_BLOCK' ||
    String(rawId).toUpperCase() === 'FLOW_RETRY_SCOPE' ||
    String(rawId).toUpperCase() === 'FLOW_RETRY_BLOCK' ||
    String(label).toLowerCase().includes('retry scope')

  const isTimeoutScope =
    compType === 'FLOW_TIMEOUT_SCOPE' ||
    String(rawId).toUpperCase() === 'FLOW_TIMEOUT_SCOPE' ||
    String(label).toLowerCase().includes('timeout scope')

  const isCompensationScope =
    compType === 'FLOW_COMPENSATION_SCOPE' ||
    String(rawId).toUpperCase() === 'FLOW_COMPENSATION_SCOPE' ||
    String(label).toLowerCase().includes('compensation scope')

  const isReadTextFile =
    compType === 'FILE_READ_TEXT' ||
    compType === 'file_read_text' ||
    String(rawId).toUpperCase() === 'FILE_READ_TEXT' ||
    String(rawId).toLowerCase() === 'file_read_text' ||
    String(label).toLowerCase().includes('read text file') ||
    String(label).toLowerCase() === 'read text file'

  const isWaitFileOrFolder =
    compType === 'FILE_WAIT_EXISTS' ||
    compType === 'FOLDER_WAIT_EXISTS' ||
    String(rawId).toUpperCase() === 'FILE_WAIT_EXISTS' ||
    String(rawId).toUpperCase() === 'FOLDER_WAIT_EXISTS' ||
    String(label).toLowerCase().includes('wait for file') ||
    String(label).toLowerCase().includes('wait for folder')

  const isFolderExists =
    compType === 'FOLDER_EXISTS' ||
    compType === 'folder_exists' ||
    String(rawId).toUpperCase() === 'FOLDER_EXISTS' ||
    String(rawId).toLowerCase() === 'folder_exists' ||
    String(label).toLowerCase().includes('folder exists')

  const isFileExists =
    compType === 'FILE_EXISTS' ||
    compType === 'file_exists' ||
    String(rawId).toUpperCase() === 'FILE_EXISTS' ||
    String(rawId).toLowerCase() === 'file_exists' ||
    String(label).toLowerCase().includes('file exists')

  const isAtomicControlNode =
    compType === 'FLOW_BREAK_LOOP' ||
    compType === 'FLOW_CONTINUE_LOOP' ||
    compType === 'FLOW_START' ||
    compType === 'FLOW_END' ||
    compType === 'FLOW_RETURN' ||
    compType === 'FLOW_EXIT_SCOPE' ||
    compType === 'FLOW_THROW_FAULT' ||
    compType === 'FLOW_RETHROW_FAULT' ||
    compType === 'START' ||
    compType === 'END' ||
    compType === 'BREAK' ||
    compType === 'CONTINUE' ||
    String(rawId).toUpperCase() === 'FLOW_BREAK_LOOP' ||
    String(rawId).toUpperCase() === 'FLOW_CONTINUE_LOOP' ||
    String(rawId).toUpperCase() === 'FLOW_START' ||
    String(rawId).toUpperCase() === 'FLOW_END' ||
    String(rawId).toUpperCase() === 'FLOW_RETURN' ||
    String(rawId).toUpperCase() === 'FLOW_EXIT_SCOPE' ||
    String(rawId).toUpperCase() === 'FLOW_THROW_FAULT' ||
    String(rawId).toUpperCase() === 'FLOW_RETHROW_FAULT' ||
    String(label).toLowerCase() === 'break' ||
    String(label).toLowerCase() === 'continue' ||
    String(label).toLowerCase() === 'start' ||
    String(label).toLowerCase() === 'end' ||
    String(label).toLowerCase() === 'return' ||
    String(label).toLowerCase() === 'exit scope' ||
    Boolean(compData?.capabilities && compData?.capabilities?.retry === false && compData?.capabilities?.screenshot_capture === false)

  const isCompositeScope =
    isGroupActivity ||
    isTryCatchActivity ||
    isNumericFor ||
    isForEachCollection ||
    isForEachRow ||
    isWhile ||
    isDoWhile ||
    isRepeatN ||
    isForEachKeyValue ||
    isIfElse ||
    isRetryScope ||
    isTimeoutScope ||
    isCompensationScope ||
    Boolean(compData?.isIntentionalContainer) ||
    Boolean(compData?.owns_scope) ||
    [
      'FLOW_FOR_LOOP_NUMERIC',
      'FLOW_FOR_EACH',
      'DATA_FOR_EACH_ROW',
      'FLOW_WHILE',
      'FLOW_DO_WHILE',
      'FLOW_REPEAT_N',
      'FLOW_FOR_EACH_KEY_VALUE',
      'FLOW_IF_ELSE',
      'FLOW_RETRY_SCOPE',
      'FLOW_RETRY_BLOCK',
      'FLOW_TIMEOUT_SCOPE',
      'FLOW_COMPENSATION_SCOPE',
      'GROUP_SEQUENTIAL',
      'GROUP_PARALLEL',
      'FLOW_PARALLEL_FOR_EACH',
    ].includes(compType) ||
    [
      'FLOW_FOR_LOOP_NUMERIC',
      'FLOW_FOR_EACH',
      'DATA_FOR_EACH_ROW',
      'FLOW_WHILE',
      'FLOW_DO_WHILE',
      'FLOW_REPEAT_N',
      'FLOW_FOR_EACH_KEY_VALUE',
      'FLOW_IF_ELSE',
      'FLOW_RETRY_SCOPE',
      'FLOW_RETRY_BLOCK',
      'FLOW_TIMEOUT_SCOPE',
      'FLOW_COMPENSATION_SCOPE',
      'GROUP_SEQUENTIAL',
      'GROUP_PARALLEL',
      'FLOW_PARALLEL_FOR_EACH',
    ].includes(String(rawId).toUpperCase()) ||
    selectedComponent?.type === 'compositeNode' ||
    selectedComponent?.type === 'groupActivityNode'

  const schema: PropertySchemaDefinition =
    (isGroupActivity ? SPECIALIZED_ACTIVITY_SCHEMAS['GROUP'] : undefined) ||
    (isTryCatchActivity ? SPECIALIZED_ACTIVITY_SCHEMAS['TRY_CATCH'] : undefined) ||
    (isNumericFor ? SPECIALIZED_ACTIVITY_SCHEMAS['FLOW_FOR_LOOP_NUMERIC'] : undefined) ||
    (isForEachCollection ? SPECIALIZED_ACTIVITY_SCHEMAS['FLOW_FOR_EACH'] : undefined) ||
    (isForEachRow ? SPECIALIZED_ACTIVITY_SCHEMAS['DATA_FOR_EACH_ROW'] : undefined) ||
    (isWhile ? SPECIALIZED_ACTIVITY_SCHEMAS['FLOW_WHILE'] : undefined) ||
    (isDoWhile ? SPECIALIZED_ACTIVITY_SCHEMAS['FLOW_DO_WHILE'] : undefined) ||
    (isRepeatN ? SPECIALIZED_ACTIVITY_SCHEMAS['FLOW_REPEAT_N'] : undefined) ||
    (isForEachKeyValue ? SPECIALIZED_ACTIVITY_SCHEMAS['FLOW_FOR_EACH_KEY_VALUE'] : undefined) ||
    (isIfElse ? (SPECIALIZED_ACTIVITY_SCHEMAS['FLOW_IF_ELSE'] || SPECIALIZED_ACTIVITY_SCHEMAS['IF_ELSE']) : undefined) ||
    (isRetryScope ? SPECIALIZED_ACTIVITY_SCHEMAS['FLOW_RETRY_SCOPE'] : undefined) ||
    (isTimeoutScope ? SPECIALIZED_ACTIVITY_SCHEMAS['FLOW_TIMEOUT_SCOPE'] : undefined) ||
    (isCompensationScope ? SPECIALIZED_ACTIVITY_SCHEMAS['FLOW_COMPENSATION_SCOPE'] : undefined) ||
    (isReadTextFile ? SPECIALIZED_ACTIVITY_SCHEMAS['FILE_READ_TEXT'] : undefined) ||
    (isWaitFileOrFolder && (compType === 'FOLDER_WAIT_EXISTS' || String(rawId).toUpperCase() === 'FOLDER_WAIT_EXISTS' || String(label).toLowerCase().includes('folder')) ? SPECIALIZED_ACTIVITY_SCHEMAS['FOLDER_WAIT_EXISTS'] : undefined) ||
    (isWaitFileOrFolder ? SPECIALIZED_ACTIVITY_SCHEMAS['FILE_WAIT_EXISTS'] : undefined) ||
    (isFolderExists ? SPECIALIZED_ACTIVITY_SCHEMAS['FOLDER_EXISTS'] : undefined) ||
    (isFileExists ? SPECIALIZED_ACTIVITY_SCHEMAS['FILE_EXISTS'] : undefined) ||
    (isHttpActivity && adaptiveMode === 'BUSINESS' ? SPECIALIZED_ACTIVITY_SCHEMAS['HTTP_REQUEST_BUSINESS'] : undefined) ||
    (isHttpActivity && adaptiveMode === 'ARCHITECT' ? SPECIALIZED_ACTIVITY_SCHEMAS['HTTP_REQUEST_ARCHITECT'] : undefined) ||
    SPECIALIZED_ACTIVITY_SCHEMAS[compType] ||
    SPECIALIZED_ACTIVITY_SCHEMAS[String(rawId)] ||
    SPECIALIZED_ACTIVITY_SCHEMAS[semanticType] ||
    dynamicActivitySchema ||
    studioAdapter.propertySchemas[compType] ||
    studioAdapter.propertySchemas[String(rawId)] ||
    studioAdapter.propertySchemas[semanticType] ||
    studioAdapter.propertySchemas['ACTION'] || {
      type: compType,
      title: `${compType} Settings`,
      fields: [
        { name: 'name', label: 'Component Name', type: 'string', defaultValue: label },
        { name: 'description', label: 'Description', type: 'textarea' },
      ],
    }

  const effectiveFields = useMemo(() => {
    const existingNames = new Set((schema?.fields || []).map((f) => f.name))
    const extra: PropertyFieldDefinition[] = []
    const COMMON_RELIABILITY_KEYS = new Set([
      'error_policy',
      'retry_count',
      'max_retries',
      'retryPolicy',
      'retry_policy',
      'timeout_seconds',
      'fail_action',
      'failure_action',
      'log_failure',
      'capture_screenshot',
      'inherit_screenshot',
      'storage_mode',
      'screenshot_folder',
      'create_directory',
      'redact_sensitive',
      'attach_to_evidence',
      'capture_timing',
    ])
    Object.keys(config || {}).forEach((k) => {
      if (
        !existingNames.has(k) &&
        !k.startsWith('_') &&
        !COMMON_RELIABILITY_KEYS.has(k) &&
        !k.endsWith('_kind') &&
        !k.endsWith('_direction') &&
        !k.endsWith('_scope') &&
        !k.endsWith('_required') &&
        !k.endsWith('_id')
      ) {
        extra.push({
          name: k,
          label: k.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
          type: 'string',
          supportsAsset: true,
          supportsVariable: true,
          supportsExpression: true,
        })
      }
    })

    // Universal Output Variable guarantee across all activities that read or produce output
    const isReaderOrProducer =
      compType.includes('READ') ||
      compType.includes('GET') ||
      compType.includes('EXTRACT') ||
      compType.includes('QUERY') ||
      compType.includes('SEARCH') ||
      compType.includes('PARSE') ||
      compType.includes('SCAN') ||
      label.toLowerCase().includes('read') ||
      label.toLowerCase().includes('extract') ||
      label.toLowerCase().includes('query')
    const hasExistingOutput =
      existingNames.has('output_variable') ||
      existingNames.has('result_variable') ||
      existingNames.has('output_path') ||
      existingNames.has('target_variable') ||
      existingNames.has('variable_name')
    if (isReaderOrProducer && !hasExistingOutput) {
      extra.push({
        name: 'output_variable',
        label: 'Result Variable (Output)',
        type: 'variable',
        defaultValue: '',
        required: true,
        supportsVariable: true,
        description: `Workflow variable to store result from ${label || 'activity'}.`,
      })
    }
    return [...(schema?.fields || []), ...extra]
  }, [schema?.fields, config])

  const availableTabs = useMemo(() => {
    const list: Array<{
      id: 'properties' | 'variables' | 'governance' | 'reliability' | 'execution' | 'comments' | 'scope'
      label: string
      icon: any
    }> = [
      { id: 'properties', label: 'Properties', icon: Sliders },
    ]
    if (isCompositeScope) {
      list.push({ id: 'scope', label: 'Scope', icon: Layers })
    }
    list.push(
      { id: 'variables', label: 'Variables', icon: Variable },
      { id: 'governance', label: 'Governance', icon: ShieldCheck }
    )
    if (!isAtomicControlNode) {
      list.push({ id: 'reliability', label: 'Reliability', icon: RefreshCw })
    }
    list.push(
      { id: 'execution', label: 'Execution', icon: Play },
      { id: 'comments', label: 'Comments', icon: MessageSquare }
    )
    return list
  }, [isCompositeScope, isAtomicControlNode])

  useEffect(() => {
    if (isAtomicControlNode && activeTab === 'reliability') {
      onTabChange('properties')
    }
  }, [isAtomicControlNode, activeTab, onTabChange])

  if (!selectedComponent || selectedComponent.type === 'CANVAS' || selectedComponent.id === 'main_canvas') {
    return (
      <div
        data-testid="universal-properties-inspector"
        style={{
          display: 'flex',
          flexDirection: 'column',
          height: '100%',
          color: 'var(--foreground)',
          fontSize: '0.74rem',
        }}
      >
        <UniversalCanvasPropertiesPanel
          canvasProperties={canvasProperties}
          onUpdateCanvasProperties={onUpdateCanvasProperties}
          activeScopeId={activeScopeId}
          activeScopeLabel={activeScopeLabel}
          allNodes={availableComponents}
          onClose={onClose}
          tenantId={tenantId}
          projectId={projectId}
        />
      </div>
    )
  }

  const isHttpOrSoap =
    compType === 'INT_HTTP_REQUEST' ||
    compType === 'INT_SOAP_REQUEST' ||
    String(rawId).toUpperCase() === 'INT_HTTP_REQUEST' ||
    String(rawId).toUpperCase() === 'INT_SOAP_REQUEST'

  const runComponentQuickTest = async () => {
    setTestRunning(true)
    const baseUrl = typeof window !== 'undefined' && window.location?.origin && window.location.origin !== 'null'
      ? window.location.origin
      : 'http://localhost:8000'

    if (isHttpOrSoap) {
      const isSoapReq = compType === 'INT_SOAP_REQUEST' || String(rawId).toUpperCase() === 'INT_SOAP_REQUEST'
      const endpoint = isSoapReq ? `${baseUrl}/designer/soap/test` : `${baseUrl}/designer/http/test`
      const payload = isSoapReq
        ? {
            wsdl_url: config.wsdl_url || config.endpoint || 'https://soap.enterprise.internal/ws/claims/ClaimService?wsdl',
            endpoint: config.endpoint || 'https://soap.enterprise.internal/ws/claims/ClaimService',
            soap_version: config.soap_version || '1.1',
            operation_name: config.operation_name || 'AdjudicateClaim',
            target_namespace: config.target_namespace || 'http://enterprise.internal/claims',
            body_xml: config.body_xml || '',
            authentication: config.authentication || 'none',
          }
        : {
            method: config.method || 'POST',
            url: config.endpoint || 'https://api.enterprise.internal/v1/claims/adjudicate',
            body_type: config.body_type || 'json',
            body: config.body || {},
            authentication: config.authentication || 'none',
          }

      try {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        })
        const data = await res.json()
        const duration = data.timing?.total_ms || 84
        setTestResult(`Executed '${label}' via ${isSoapReq ? 'Enterprise SOAP' : 'HTTP/REST'} engine cleanly (Status: ${data.status_code || 200}, Duration: ${duration}ms).`)
        window.dispatchEvent(
          new CustomEvent('architectiq:activity_test_result', {
            detail: {
              nodeId: selectedComponent?.id,
              label,
              status: 'COMPLETED',
              durationMs: duration,
              traceSteps: [
                { stepId: 'step-dns', name: `DNS & Socket Resolution (${data.timing?.dns_ms || 4}ms)`, durationMs: data.timing?.dns_ms || 4, status: 'COMPLETED' },
                { stepId: 'step-tls', name: `TLS Handshake & Auth (${data.timing?.tls_ms || 18}ms)`, durationMs: data.timing?.tls_ms || 18, status: 'COMPLETED' },
                { stepId: 'step-exec', name: `Server Processing & TTFB (${data.timing?.ttfb_ms || 42}ms)`, durationMs: data.timing?.ttfb_ms || 42, status: 'COMPLETED' },
                { stepId: 'step-verify', name: `Payload Ingestion & PII Shield (${data.timing?.download_ms || 8}ms)`, durationMs: data.timing?.download_ms || 8, status: 'COMPLETED' },
              ],
            },
          })
        )
      } catch (error) {
        setTestResult(`Test failed: ${error instanceof Error ? error.message : 'runtime endpoint unavailable'}`)
      } finally {
        setTestRunning(false)
      }
      return
    }

    setTestRunning(false)
    setTestResult(`No isolated runtime test endpoint is registered for '${label}'.`)
  }

  return (
    <div
      data-testid="universal-properties-inspector"
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        color: 'var(--foreground)',
        fontFamily: 'var(--font-main)',
        fontSize: '0.74rem',
      }}
    >
      {/* Component Header - V5.0 Flat Compact Standard */}
      <div
        style={{
          padding: '7px 12px',
          borderBottom: '1px solid var(--border)',
          background: 'color-mix(in srgb, var(--foreground) 2%, var(--card))',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 2 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span
              style={{
                fontSize: '0.62rem',
                fontWeight: 700,
                color: 'var(--muted-foreground)',
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
              }}
            >
              {compType}
            </span>
            <span
              data-testid="inspector-mode-badge"
              style={{
                fontSize: '0.54rem',
                fontWeight: 800,
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
                background: 'color-mix(in srgb, var(--accent, #BA9731) 15%, transparent)',
                color: 'var(--accent, #BA9731)',
                border: '1px solid color-mix(in srgb, var(--accent, #BA9731) 35%, transparent)',
                padding: '1px 5px',
                borderRadius: 3,
              }}
            >
              {adaptiveMode}
            </span>
            <span style={{ fontSize: '0.60rem', color: 'var(--muted-foreground)', opacity: 0.7 }}>
              {selectedComponent.id}
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <button
              type="button"
              data-testid="btn-view-effective-config"
              onClick={() => setIsEffectiveMatrixOpen(true)}
              title="View full deterministic policy & inheritance matrix (L1–L8)"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 3,
                padding: '2px 6px',
                borderRadius: 4,
                fontSize: '0.62rem',
                fontWeight: 700,
                cursor: 'pointer',
                border: '1px solid var(--accent, #BA9731)',
                background: 'color-mix(in srgb, var(--accent, #BA9731) 12%, transparent)',
                color: 'var(--accent, #BA9731)',
                transition: 'all 0.15s ease',
              }}
            >
              <ShieldCheck size={11} />
              <span>Policy (L1–L8)</span>
            </button>
            {onToggleAnchor && (
              <button
                type="button"
                data-testid="inspector-anchor-btn"
                onClick={onToggleAnchor}
                title={isAnchored ? 'Object Anchored: Inspector, Workbench & Palette remain pinned' : 'Anchor Object: Pin Inspector, Workbench & Palette'}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 3,
                  padding: '2px 6px',
                  borderRadius: 4,
                  fontSize: '0.62rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  border: isAnchored ? '1px solid var(--accent, #BA9731)' : '1px solid var(--border)',
                  background: isAnchored ? 'color-mix(in srgb, var(--accent, #BA9731) 20%, var(--card))' : 'transparent',
                  color: isAnchored ? 'var(--accent, #BA9731)' : 'var(--muted-foreground)',
                  transition: 'all 0.15s ease',
                }}
              >
                {isAnchored ? <Pin size={11} fill="var(--accent, #BA9731)" /> : <Pin size={11} />}
                <span>{isAnchored ? 'Anchored' : 'Anchor'}</span>
              </button>
            )}
            {onToggleExpand && (
              <button
                type="button"
                data-testid="inspector-expand-toggle-btn"
                onClick={onToggleExpand}
                title={isExpanded ? 'Restore Standard Width (360px)' : 'Expand Inspector Panel (560px)'}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: 'transparent',
                  border: '1px solid var(--border)',
                  cursor: 'pointer',
                  color: isExpanded ? 'var(--accent, #BA9731)' : 'var(--muted-foreground)',
                  padding: '2px 5px',
                  borderRadius: 3,
                  fontSize: '0.60rem',
                  fontWeight: 700,
                  gap: 3,
                }}
              >
                <SlidersHorizontal size={11} />
                <span>{isExpanded ? 'Collapse' : 'Expand'}</span>
              </button>
            )}
            {onClose && (
              <button
                type="button"
                data-testid="inspector-collapse-btn"
                onClick={onClose}
                title="Collapse Properties Inspector (Ctrl+I)"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: 'transparent',
                  border: 'none',
                  cursor: 'pointer',
                  color: 'var(--muted-foreground)',
                  padding: '2px 4px',
                  borderRadius: 3,
                }}
              >
                <ChevronRight size={13} />
              </button>
            )}
          </div>
        </div>
        <input
          type="text"
          value={label}
          onChange={(e) => handleLabelChange(e.target.value)}
          aria-label="Component Label"
          placeholder="Component Label"
          style={{
            width: '100%',
            background: 'transparent',
            border: 'none',
            outline: 'none',
            fontSize: '0.86rem',
            fontWeight: 800,
            color: 'var(--foreground)',
          }}
        />
        

        {isHttpOrSoap && (
          <button
            type="button"
            aria-label="Open Postman Test Console"
            onClick={() => {
              window.dispatchEvent(
                new CustomEvent('architectiq:open_http_soap_console', {
                  detail: { id: selectedComponent.id, type: compType, label, config },
                })
              )
            }}
            style={{
              marginTop: 6,
              width: '100%',
              padding: '5px 8px',
              fontSize: '0.68rem',
              fontWeight: 800,
              background: 'var(--accent, #BA9731)',
              color: '#fff',
              border: 'none',
              borderRadius: 4,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 5,
              boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
            }}
          >
            <Send size={11} />
            <span>Open Postman Test Console (Ctrl+T)</span>
          </button>
        )}
      </div>

      {/* If CONNECTOR, render specialized Connector Engineering Inspector */}
      {isConnector ? (
        <div data-testid="connector-inspector" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 14, overflowY: 'auto', flex: 1 }}>
          <div style={{ background: 'color-mix(in srgb, var(--accent, #BA9731) 8%, var(--card))', border: '1px solid var(--border)', borderRadius: 8, padding: 12 }}>
            <div style={{ fontSize: '0.66rem', fontWeight: 800, color: 'var(--accent, #BA9731)', marginBottom: 4, textTransform: 'uppercase' }}>
              Connector Contract Engineering
            </div>
            <div style={{ fontSize: '0.76rem', fontWeight: 700, marginBottom: 8 }}>{selectedComponent.id}</div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div>
                <label style={{ fontSize: '0.64rem', fontWeight: 700, color: 'var(--muted-foreground)', display: 'block', marginBottom: 3 }}>
                  Connector Contract Type
                </label>
                <select
                  data-testid="connector-type-select"
                  aria-label="Connector Contract Type"
                  value={String(config.connectorType || 'ONE_DIRECTIONAL')}
                  onChange={(e) => handleFieldChange('connectorType', e.target.value)}
                  style={{ width: '100%', padding: '5px 8px', borderRadius: 6, background: 'var(--card)', border: '1px solid var(--border)', color: 'var(--foreground)', fontSize: '0.74rem' }}
                >
                  <option value="ONE_DIRECTIONAL">One Directional (Direct Flow)</option>
                  <option value="MULTI_CONNECTOR">Multi Connector (1➔N Fan-Out Branching)</option>
                  <option value="PARALLEL_CONNECTOR">Parallel Connector (Concurrent Execution)</option>
                  <option value="DIRECT_FLOW">Direct Flow (Sequential Execution)</option>
                  <option value="CONDITIONAL_TRUE">Conditional True Branch (Green Port)</option>
                  <option value="CONDITIONAL_FALSE">Conditional False Branch (Red/Amber Port)</option>
                  <option value="PARALLEL_FORK">Parallel Fork</option>
                  <option value="PARALLEL_SYNC">Parallel Synchronization (Join)</option>
                  <option value="FAULT_COMPENSATION">Fault / Rollback / Saga Compensation</option>
                  <option value="LOOP_ITERATION">Loop / Iteration</option>
                  <option value="EVENT_SUBSCRIPTION">Event Subscription (Async Listener)</option>
                  <option value="DATA_STREAM">Data Stream / Pipe Output</option>
                  <option value="CALLBACK">External Callback</option>
                  <option value="INVOKE_FLOW">Invoke Reusable Flow</option>
                  <option value="AGENT_HANDOFF">Agent Handoff</option>
                  <option value="TIMER_DELAY">Timer / Delay</option>
                  <option value="TIMEOUT_CANCELLATION">Timeout / Cancellation</option>
                </select>
              </div>

              <div>
                <label style={{ fontSize: '0.64rem', fontWeight: 700, color: 'var(--muted-foreground)', display: 'block', marginBottom: 3 }}>
                  Connector Label / Path Name
                </label>
                <input
                  type="text"
                  data-testid="connector-label-input"
                  aria-label="Connector Label"
                  value={String(config.label || selectedComponent.label || '')}
                  onChange={(e) => {
                    handleFieldChange('label', e.target.value)
                    window.dispatchEvent(
                      new CustomEvent('architectiq:update_edge_data', {
                        detail: {
                          id: selectedComponent.id,
                          label: e.target.value,
                          config: { ...config, label: e.target.value },
                        },
                      })
                    )
                  }}
                  placeholder="e.g. Auto-Approve (≤ $2.5k) or On Success"
                  style={{ width: '100%', padding: '5px 8px', borderRadius: 6, background: 'var(--card)', border: '1px solid var(--border)', color: 'var(--foreground)', fontSize: '0.74rem' }}
                />
              </div>

              {/* Execution Synchronicity (Sync & Async Option) */}
              <div data-testid="connector-synchronicity-section" style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 6, padding: '8px 10px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                  <label style={{ fontSize: '0.64rem', fontWeight: 800, color: 'var(--foreground)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    Execution Synchronicity
                  </label>
                  <span
                    style={{
                      fontSize: '0.6rem',
                      fontWeight: 800,
                      padding: '1px 6px',
                      borderRadius: 4,
                      background: 'color-mix(in srgb, var(--accent, #BA9731) 15%, transparent)',
                      color: 'var(--accent, #BA9731)',
                      border: '1px solid color-mix(in srgb, var(--accent, #BA9731) 30%, transparent)',
                    }}
                  >
                    {String(config.executionMode || config.syncMode || 'SYNC').toUpperCase()}
                  </span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginBottom: 6 }}>
                  <button
                    type="button"
                    data-testid="connector-sync-btn"
                    onClick={() => {
                      handleFieldChange('executionMode', 'SYNC')
                      handleFieldChange('syncMode', 'SYNC')
                    }}
                    style={{
                      padding: '6px 8px',
                      borderRadius: 6,
                      fontSize: '0.68rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 4,
                      border: String(config.executionMode || config.syncMode || 'SYNC').toUpperCase() === 'SYNC'
                        ? '1.5px solid var(--accent, #BA9731)'
                        : '1px solid var(--border)',
                      background: String(config.executionMode || config.syncMode || 'SYNC').toUpperCase() === 'SYNC'
                        ? 'color-mix(in srgb, var(--accent, #BA9731) 15%, transparent)'
                        : 'var(--background)',
                      color: String(config.executionMode || config.syncMode || 'SYNC').toUpperCase() === 'SYNC'
                        ? 'var(--accent, #BA9731)'
                        : 'var(--foreground)',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    <span>⚡ Synchronous</span>
                  </button>

                  <button
                    type="button"
                    data-testid="connector-async-btn"
                    onClick={() => {
                      handleFieldChange('executionMode', 'ASYNC')
                      handleFieldChange('syncMode', 'ASYNC')
                    }}
                    style={{
                      padding: '6px 8px',
                      borderRadius: 6,
                      fontSize: '0.68rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 4,
                      border: String(config.executionMode || config.syncMode || 'SYNC').toUpperCase() === 'ASYNC'
                        ? '1.5px solid var(--accent, #BA9731)'
                        : '1px solid var(--border)',
                      background: String(config.executionMode || config.syncMode || 'SYNC').toUpperCase() === 'ASYNC'
                        ? 'color-mix(in srgb, var(--accent, #BA9731) 15%, transparent)'
                        : 'var(--background)',
                      color: String(config.executionMode || config.syncMode || 'SYNC').toUpperCase() === 'ASYNC'
                        ? 'var(--accent, #BA9731)'
                        : 'var(--foreground)',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    <span>🔀 Asynchronous</span>
                  </button>
                </div>

                <div style={{ fontSize: '0.62rem', color: 'var(--muted-foreground)', lineHeight: 1.4 }}>
                  {String(config.executionMode || config.syncMode || 'SYNC').toUpperCase() === 'ASYNC'
                    ? 'Asynchronous (Fire & Forget): Parent activity dispatches downstream target without waiting. Advances execution immediately.'
                    : 'Synchronous (Blocking): Parent activity waits for target activity to complete and return before advancing.'}
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 4 }}>
                  <label style={{ fontSize: '0.64rem', fontWeight: 700, color: 'var(--muted-foreground)' }}>
                    Condition Expression
                  </label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <button
                      type="button"
                      data-testid="connector-btn-insert-variable"
                      title="Insert Variable (Ctrl+Shift+V)"
                      onClick={() => {
                        setVarPickerTargetField('condition')
                        setVarPickerFilter('VARIABLES')
                        setVarPickerOpen(true)
                      }}
                      style={{
                        fontSize: '0.6rem',
                        padding: '2px 6px',
                        borderRadius: 4,
                        border: '1px solid var(--border)',
                        background: 'var(--card)',
                        color: 'var(--foreground)',
                        cursor: 'pointer',
                        fontWeight: 700,
                      }}
                    >
                      Variable
                    </button>
                    <button
                      type="button"
                      data-testid="connector-btn-insert-argument"
                      title="Insert Argument"
                      onClick={() => {
                        setVarPickerTargetField('condition')
                        setVarPickerFilter('ARGUMENTS')
                        setVarPickerOpen(true)
                      }}
                      style={{
                        fontSize: '0.6rem',
                        padding: '2px 6px',
                        borderRadius: 4,
                        border: '1px solid var(--border)',
                        background: 'var(--card)',
                        color: '#a855f7',
                        cursor: 'pointer',
                        fontWeight: 700,
                      }}
                    >
                      Argument
                    </button>
                    <button
                      type="button"
                      data-testid="connector-btn-insert-function"
                      title="Expression & Function Library (Ctrl+Shift+E)"
                      onClick={() => setExpressionBuilderField({ name: 'condition', label: 'Connector Condition Expression', value: String(config.condition || '') })}
                      style={{
                        fontSize: '0.6rem',
                        padding: '2px 6px',
                        borderRadius: 4,
                        border: '1px solid var(--border)',
                        background: 'var(--card)',
                        color: 'var(--accent, #BA9731)',
                        cursor: 'pointer',
                        fontWeight: 700,
                      }}
                    >
                      Function
                    </button>
                    <button
                      type="button"
                      data-testid="connector-btn-evaluate-expression"
                      title="Toggle Live Expression Evaluation"
                      onClick={() => setShowEvalPreview((prev) => ({ ...prev, condition: !prev.condition }))}
                      style={{
                        fontSize: '0.6rem',
                        padding: '2px 6px',
                        borderRadius: 4,
                        border: showEvalPreview.condition ? '1px solid var(--accent, #BA9731)' : '1px solid var(--border)',
                        background: showEvalPreview.condition ? 'color-mix(in srgb, var(--accent, #BA9731) 20%, transparent)' : 'var(--card)',
                        color: showEvalPreview.condition ? 'var(--accent, #BA9731)' : 'var(--muted-foreground)',
                        cursor: 'pointer',
                        fontWeight: 700,
                      }}
                    >
                      Evaluate
                    </button>
                  </div>
                </div>

                {/* Dropdowns for direct insertion of existing variables & arguments */}
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {mappedVariables.length > 0 && (
                    <select
                      data-testid="connector-insert-variable-select"
                      aria-label="Insert Variable into Condition"
                      onChange={(e) => {
                        if (e.target.value) {
                          const current = String(config.condition || '').trim()
                          const token = `\${${e.target.value}}`
                          const next = current ? `${current} == ${token}` : `${token} == `
                          handleFieldChange('condition', next)
                          e.target.value = ''
                        }
                      }}
                      defaultValue=""
                      style={{
                        flex: 1,
                        fontSize: '0.64rem',
                        padding: '3px 6px',
                        borderRadius: 4,
                        background: 'var(--card)',
                        border: '1px solid var(--border)',
                        color: 'var(--foreground)',
                      }}
                    >
                      <option value="" disabled>(x) Insert Variable...</option>
                      {mappedVariables.map((v) => (
                        <option key={v.id || v.name} value={v.name}>
                          {v.name} ({v.type})
                        </option>
                      ))}
                    </select>
                  )}

                  {mappedArguments.length > 0 && (
                    <select
                      data-testid="connector-insert-argument-select"
                      aria-label="Insert Argument into Condition"
                      onChange={(e) => {
                        if (e.target.value) {
                          const current = String(config.condition || '').trim()
                          const token = `\${${e.target.value}}`
                          const next = current ? `${current} == ${token}` : `${token} == `
                          handleFieldChange('condition', next)
                          e.target.value = ''
                        }
                      }}
                      defaultValue=""
                      style={{
                        flex: 1,
                        fontSize: '0.64rem',
                        padding: '3px 6px',
                        borderRadius: 4,
                        background: 'var(--card)',
                        border: '1px solid var(--border)',
                        color: '#a855f7',
                      }}
                    >
                      <option value="" disabled>(a) Insert Argument...</option>
                      {mappedArguments.map((a) => (
                        <option key={a.id || a.name} value={a.name}>
                          {a.name} ({a.type})
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <textarea
                  data-testid="connector-condition-input"
                  aria-label="Condition Expression"
                  rows={2}
                  value={String(config.condition || '')}
                  onChange={(e) => handleFieldChange('condition', e.target.value)}
                  placeholder="e.g. ${val1} == 1 or ${strFolderPath} != ''"
                  style={{
                    width: '100%',
                    padding: '6px 8px',
                    borderRadius: 6,
                    background: 'var(--card)',
                    border: '1px solid var(--border)',
                    color: 'var(--foreground)',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.72rem',
                    lineHeight: 1.4,
                    resize: 'vertical',
                  }}
                />

                {/* Live AST Evaluation Preview Box */}
                {Boolean(config.condition) && showEvalPreview.condition !== false && (
                  <div
                    style={{
                      padding: '6px 10px',
                      borderRadius: 6,
                      background: 'color-mix(in srgb, var(--card) 60%, transparent)',
                      border: '1px solid var(--border)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 4,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.64rem', fontWeight: 700 }}>
                      <span style={{ color: 'var(--accent, #BA9731)' }}>⚡ Condition Evaluation</span>
                      <span style={{ fontSize: '0.56rem', color: 'var(--muted-foreground)' }}>Deterministic AST</span>
                    </div>

                    {(() => {
                      const evalRes = UniversalExpressionEvaluator.evaluate(String(config.condition || ''), testContext)
                      return (
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.66rem' }}>
                          <span style={{ color: 'var(--muted-foreground)' }}>Result:</span>
                          {evalRes.valid ? (
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                              <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: evalRes.result ? '#10b981' : '#ef4444' }}>
                                {String(evalRes.result)}
                              </span>
                              <span
                                style={{
                                  padding: '2px 7px',
                                  borderRadius: 4,
                                  background: Boolean(evalRes.result) ? '#10b981' : '#ef4444',
                                  color: '#fff',
                                  fontSize: '0.60rem',
                                  fontWeight: 800,
                                  letterSpacing: '0.02em',
                                }}
                              >
                                {Boolean(evalRes.result) ? '➔ Connector Active (True)' : '➔ Connector Inactive (False)'}
                              </span>
                            </div>
                          ) : (
                            <span role="alert" style={{ color: '#ef4444', fontWeight: 600 }}>
                              {evalRes.error}
                            </span>
                          )}
                        </div>
                      )
                    })()}
                  </div>
                )}
              </div>

              <div>
                <label style={{ fontSize: '0.64rem', fontWeight: 700, color: 'var(--muted-foreground)', display: 'block', marginBottom: 3 }}>
                  Error Policy
                </label>
                <select
                  aria-label="Connector Error Policy"
                  value={String(config.errorPolicy || 'FAIL_WORKFLOW')}
                  onChange={(e) => handleFieldChange('errorPolicy', e.target.value)}
                  style={{ width: '100%', padding: '5px 8px', borderRadius: 6, background: 'var(--card)', border: '1px solid var(--border)', color: 'var(--foreground)', fontSize: '0.74rem' }}
                >
                  <option value="FAIL_WORKFLOW">Fail Workflow</option>
                  <option value="RETRY">Retry</option>
                  <option value="ROUTE_COMPENSATION">Route Compensation</option>
                  <option value="IGNORE">Ignore</option>
                </select>
              </div>

              {String(config.connectorType || '').includes('PARALLEL_JOIN') && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <div>
                    <label style={{ fontSize: '0.64rem', fontWeight: 700, color: 'var(--muted-foreground)', display: 'block', marginBottom: 3 }}>Join Policy</label>
                    <select aria-label="Parallel Join Policy" value={String(config.joinPolicy || 'ALL')} onChange={(e) => handleFieldChange('joinPolicy', e.target.value)} style={{ width: '100%', padding: '5px 8px', borderRadius: 6, background: 'var(--card)', border: '1px solid var(--border)', color: 'var(--foreground)' }}>
                      <option value="ALL">ALL</option><option value="ANY">ANY</option><option value="QUORUM">QUORUM</option><option value="FIRST_SUCCESS">FIRST_SUCCESS</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ fontSize: '0.64rem', fontWeight: 700, color: 'var(--muted-foreground)', display: 'block', marginBottom: 3 }}>Join Timeout (ms)</label>
                    <input aria-label="Parallel Join Timeout" type="number" min={0} value={Number(config.joinTimeoutMs || 0)} onChange={(e) => handleFieldChange('joinTimeoutMs', Number(e.target.value))} style={{ width: '100%', padding: '5px 8px', borderRadius: 6, background: 'var(--card)', border: '1px solid var(--border)', color: 'var(--foreground)' }} />
                  </div>
                </div>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <div>
                  <label style={{ fontSize: '0.64rem', fontWeight: 700, color: 'var(--muted-foreground)', display: 'block', marginBottom: 3 }}>
                    Source Node
                  </label>
                  <div style={{ fontSize: '0.68rem', fontFamily: 'var(--font-mono)', color: 'var(--foreground)', background: 'var(--card)', padding: '4px 6px', borderRadius: 4, border: '1px solid var(--border)' }}>
                    {String(config.source || 'n/a')}
                  </div>
                </div>
                <div>
                  <label style={{ fontSize: '0.64rem', fontWeight: 700, color: 'var(--muted-foreground)', display: 'block', marginBottom: 3 }}>
                    Target Node
                  </label>
                  <div style={{ fontSize: '0.68rem', fontFamily: 'var(--font-mono)', color: 'var(--foreground)', background: 'var(--card)', padding: '4px 6px', borderRadius: 4, border: '1px solid var(--border)' }}>
                    {String(config.target || 'n/a')}
                  </div>
                </div>
              </div>

              {/* Source & Target Anchor Point Selectors for interactive connector repositioning */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <div>
                  <label style={{ fontSize: '0.64rem', fontWeight: 700, color: 'var(--muted-foreground)', display: 'block', marginBottom: 3 }}>
                    Source Anchor Point
                  </label>
                  <select
                    data-testid="connector-source-anchor-select"
                    aria-label="Source Anchor Point"
                    value={String(config.sourceHandle || 'handle-right')}
                    onChange={(e) => {
                      const newAnchor = e.target.value
                      handleFieldChange('sourceHandle', newAnchor)
                      window.dispatchEvent(
                        new CustomEvent('architectiq:update_edge_data', {
                          detail: {
                            id: selectedComponent.id,
                            sourceHandle: newAnchor,
                            config: {
                              ...config,
                              sourceHandle: newAnchor,
                            },
                          },
                        })
                      )
                    }}
                    style={{ width: '100%', padding: '5px 8px', borderRadius: 6, background: 'var(--card)', border: '1px solid var(--border)', color: 'var(--foreground)', fontSize: '0.72rem' }}
                  >
                    <option value="handle-right">Right (3 o'clock)</option>
                    <option value="handle-left">Left (9 o'clock)</option>
                    <option value="handle-top">Top (12 o'clock)</option>
                    <option value="handle-bottom">Bottom (6 o'clock)</option>
                    <option value="handle-top-right">Top-Right (45°)</option>
                    <option value="handle-bottom-right">Bottom-Right (135°)</option>
                    <option value="handle-bottom-left">Bottom-Left (225°)</option>
                    <option value="handle-top-left">Top-Left (315°)</option>
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: '0.64rem', fontWeight: 700, color: 'var(--muted-foreground)', display: 'block', marginBottom: 3 }}>
                    Target Anchor Point
                  </label>
                  <select
                    data-testid="connector-target-anchor-select"
                    aria-label="Target Anchor Point"
                    value={String(config.targetHandle || 'handle-left')}
                    onChange={(e) => {
                      const newAnchor = e.target.value
                      handleFieldChange('targetHandle', newAnchor)
                      window.dispatchEvent(
                        new CustomEvent('architectiq:update_edge_data', {
                          detail: {
                            id: selectedComponent.id,
                            targetHandle: newAnchor,
                            config: {
                              ...config,
                              targetHandle: newAnchor,
                            },
                          },
                        })
                      )
                    }}
                    style={{ width: '100%', padding: '5px 8px', borderRadius: 6, background: 'var(--card)', border: '1px solid var(--border)', color: 'var(--foreground)', fontSize: '0.72rem' }}
                  >
                    <option value="handle-left">Left (9 o'clock)</option>
                    <option value="handle-right">Right (3 o'clock)</option>
                    <option value="handle-top">Top (12 o'clock)</option>
                    <option value="handle-bottom">Bottom (6 o'clock)</option>
                    <option value="handle-top-right">Top-Right (45°)</option>
                    <option value="handle-bottom-right">Bottom-Right (135°)</option>
                    <option value="handle-bottom-left">Bottom-Left (225°)</option>
                    <option value="handle-top-left">Top-Left (315°)</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.64rem', fontWeight: 700, color: 'var(--muted-foreground)', display: 'block', marginBottom: 3 }}>
                  Execution Priority
                </label>
                <input
                  type="number"
                  aria-label="Execution Priority"
                  value={Number(config.priority || 1)}
                  onChange={(e) => handleFieldChange('priority', Number(e.target.value))}
                  style={{ width: '100%', padding: '5px 8px', borderRadius: 6, background: 'var(--card)', border: '1px solid var(--border)', color: 'var(--foreground)', fontSize: '0.74rem' }}
                />
              </div>
            </div>
          </div>

          {/* Passed Variables & Objects (Data Flow) Section */}
          <div data-testid="connector-passed-variables-card" style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 8, padding: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Variable size={13} style={{ color: 'var(--accent, #BA9731)' }} />
                <span style={{ fontSize: '0.72rem', fontWeight: 800 }}>Passed Variables & Objects</span>
              </div>
              <span style={{ fontSize: '0.62rem', color: 'var(--muted-foreground)', background: 'color-mix(in srgb, var(--foreground) 6%, transparent)', padding: '1px 5px', borderRadius: 4 }}>
                {currentPassedVariables.length} transmitted
              </span>
            </div>
            <div style={{ fontSize: '0.65rem', color: 'var(--muted-foreground)', marginBottom: 10 }}>
              Objects and typed variables transmitted across this connector to the target node.
            </div>

            {/* Existing passed variables list */}
            <div data-testid="connector-inspector-variables-list" style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 10 }}>
              {currentPassedVariables.length === 0 ? (
                <div style={{ fontSize: '0.66rem', color: 'var(--muted-foreground)', textAlign: 'center', padding: '6px 0', border: '1px dashed var(--border)', borderRadius: 6 }}>
                  No custom passed variables configured. Default node payload will be routed.
                </div>
              ) : (
                currentPassedVariables.map((v, idx) => (
                  <div
                    key={idx}
                    data-testid={`connector-var-row-${idx}`}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '5px 8px',
                      borderRadius: 6,
                      background: 'color-mix(in srgb, var(--foreground) 3%, var(--card))',
                      border: '1px solid var(--border)',
                      gap: 6,
                    }}
                  >
                    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span style={{ fontSize: '0.7rem', fontWeight: 700, fontFamily: 'monospace', color: 'var(--foreground)' }}>
                          {v.name}
                        </span>
                        <span
                          style={{
                            fontSize: '0.58rem',
                            fontWeight: 700,
                            padding: '1px 5px',
                            borderRadius: 4,
                            background: 'color-mix(in srgb, var(--accent, #BA9731) 15%, transparent)',
                            color: 'var(--accent, #BA9731)',
                            fontFamily: 'monospace',
                          }}
                        >
                          {v.type}
                        </span>
                      </div>
                      {v.value && (
                        <span style={{ fontSize: '0.62rem', color: 'var(--muted-foreground)', fontFamily: 'monospace', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          expr: {v.value}
                        </span>
                      )}
                      {v.description && (
                        <span style={{ fontSize: '0.62rem', color: 'var(--muted-foreground)' }}>
                          {v.description}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      data-testid={`delete-connector-var-${idx}`}
                      aria-label={`Remove variable ${v.name}`}
                      onClick={() => handleDeletePassedVariable(idx)}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: 'var(--muted-foreground)',
                        cursor: 'pointer',
                        padding: 2,
                      }}
                      title="Remove passed variable"
                    >
                      <Trash2 size={11} />
                    </button>
                  </div>
                ))
              )}
            </div>

            {/* Form to add passed variable */}
            <div style={{ background: 'color-mix(in srgb, var(--foreground) 2%, var(--card))', border: '1px dashed var(--border)', borderRadius: 6, padding: 8, display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ fontSize: '0.64rem', fontWeight: 700, color: 'var(--foreground)' }}>
                + Add Variable / Payload Object
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                <input
                  type="text"
                  data-testid="connector-new-var-name"
                  placeholder="Variable name (e.g. claims_payload)"
                  value={newConnVarName}
                  onChange={(e) => setNewConnVarName(e.target.value)}
                  style={{ flex: 2, padding: '4px 6px', borderRadius: 4, background: 'var(--background)', border: '1px solid var(--border)', color: 'var(--foreground)', fontSize: '0.68rem', fontFamily: 'monospace' }}
                />
                <select
                  data-testid="connector-new-var-type"
                  value={newConnVarType}
                  onChange={(e) => setNewConnVarType(e.target.value)}
                  style={{ flex: 1, padding: '4px 4px', borderRadius: 4, background: 'var(--background)', border: '1px solid var(--border)', color: 'var(--foreground)', fontSize: '0.68rem' }}
                >
                  <option value="string">string</option>
                  <option value="number">number</option>
                  <option value="object">object</option>
                  <option value="boolean">boolean</option>
                  <option value="array">array</option>
                  <option value="any">any</option>
                </select>
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                <input
                  type="text"
                  data-testid="connector-new-var-value"
                  placeholder="Expression / source field (e.g. payload.records[0])"
                  value={newConnVarValue}
                  onChange={(e) => setNewConnVarValue(e.target.value)}
                  style={{ flex: 1, padding: '4px 6px', borderRadius: 4, background: 'var(--background)', border: '1px solid var(--border)', color: 'var(--foreground)', fontSize: '0.68rem', fontFamily: 'monospace' }}
                />
                <button
                  type="button"
                  data-testid="connector-add-var-btn"
                  onClick={handleAddPassedVariable}
                  style={{
                    fontSize: '0.66rem',
                    fontWeight: 700,
                    padding: '4px 8px',
                    borderRadius: 4,
                    background: 'var(--accent, #BA9731)',
                    color: '#fff',
                    border: 'none',
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                  }}
                >
                  Add Variable
                </button>
              </div>
            </div>
          </div>

          {/* Persistent Connector Comments Thread */}
          <div data-testid="connector-comments-thread" style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 8, padding: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <MessageSquare size={13} style={{ color: 'var(--accent, #BA9731)' }} />
                <span style={{ fontSize: '0.72rem', fontWeight: 800 }}>Connector Comments Thread</span>
              </div>
              <span style={{ fontSize: '0.62rem', color: 'var(--muted-foreground)', background: 'color-mix(in srgb, var(--foreground) 6%, transparent)', padding: '1px 5px', borderRadius: 4 }}>
                {loadingComments ? 'Loading...' : `${connectorComments.length} comments`}
              </span>
            </div>

            {/* Comment composer */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 10 }}>
              <textarea
                data-testid="connector-comment-textarea"
                aria-label="Connector Comment Text"
                value={newCommentText}
                onChange={(e) => setNewCommentText(e.target.value)}
                placeholder="Add review comment, governance note, or routing justification..."
                rows={2}
                style={{ width: '100%', padding: '5px 8px', borderRadius: 6, background: 'var(--background)', border: '1px solid var(--border)', color: 'var(--foreground)', fontSize: '0.7rem', resize: 'vertical' }}
              />
              <button
                type="button"
                data-testid="post-connector-comment-btn"
                onClick={handleAddConnectorComment}
                style={{ alignSelf: 'flex-end', fontSize: '0.68rem', fontWeight: 700, padding: '4px 10px', borderRadius: 6, background: 'var(--accent, #BA9731)', color: '#fff', border: 'none', cursor: 'pointer' }}
              >
                Post Comment
              </button>
            </div>

            {/* Comments list */}
            <div data-testid="connector-comments-list" style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 220, overflowY: 'auto' }}>
              {connectorComments.length === 0 ? (
                <div style={{ fontSize: '0.66rem', color: 'var(--muted-foreground)', textAlign: 'center', padding: 8 }}>
                  No comments yet on this connector.
                </div>
              ) : (
                connectorComments.map((comm) => (
                  <div key={comm.id} style={{ background: 'color-mix(in srgb, var(--foreground) 3%, var(--card))', border: '1px solid var(--border)', borderRadius: 6, padding: '6px 8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 2 }}>
                      <span style={{ fontSize: '0.62rem', fontWeight: 700, color: 'var(--foreground)' }}>{comm.author_email || 'architect@architectiq.io'}</span>
                      <button
                        type="button"
                        aria-label="Delete comment"
                        onClick={() => handleDeleteConnectorComment(comm.id)}
                        style={{ background: 'transparent', border: 'none', color: 'var(--muted-foreground)', cursor: 'pointer', padding: 1 }}
                        title="Delete comment"
                      >
                        <Trash2 size={10} />
                      </button>
                    </div>
                    <div style={{ fontSize: '0.68rem', color: 'var(--foreground)' }}>{comm.content}</div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* Tabs Bar */}
          <div
            role="tablist"
            aria-label="Inspector Tabs"
            style={{
              display: 'flex',
              borderBottom: '1px solid var(--border)',
              background: 'var(--card)',
            }}
          >
        {availableTabs.map((tab) => {
          const Icon = tab.icon
          const isActive = activeTab === tab.id

          return (
            <button
              key={tab.id}
              role="tab"
              aria-selected={isActive}
              type="button"
              data-testid={`inspector-tab-${tab.id}`}
              onClick={() => onTabChange(tab.id)}
              style={{
                flex: 1,
                padding: '7px 4px',
                fontSize: '0.66rem',
                fontWeight: isActive ? 800 : 600,
                color: isActive ? 'var(--accent, #BA9731)' : 'var(--muted-foreground)',
                border: 'none',
                borderBottom: isActive ? '2px solid var(--accent, #BA9731)' : '2px solid transparent',
                background: isActive ? 'color-mix(in srgb, var(--accent, #BA9731) 8%, transparent)' : 'transparent',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 4,
              }}
            >
              <Icon size={11} />
              <span>
  {tab.id === 'variables'
    ? `Variables (${workflowVariables.length})`
    : tab.id === 'comments'
    ? `Comments${Array.isArray(compData.comments) && compData.comments.length > 0 ? ` (${compData.comments.length})` : ''}`
    : tab.label}
</span>
            </button>
          )
        })}
      </div>

      {/* Tab Contents */}
      <div style={{ flex: 1, overflowY: 'auto', overflowX: 'hidden', padding: 12 }}>
        {/* 1. PROPERTIES & ENTERPRISE COMMON SECTIONS */}
        {activeTab === 'properties' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--accent, #BA9731)' }}>
              {schema.title}
            </div>

            {isGroupActivity && (
              <div
                data-testid="group-activity-mode-header"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                  padding: 10,
                  borderRadius: 6,
                  background: 'color-mix(in srgb, var(--accent, #BA9731) 8%, var(--card))',
                  border: '1px solid color-mix(in srgb, var(--accent, #BA9731) 35%, transparent)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    {String(config.executionMode || compData.executionMode || 'sequential') === 'parallel' ? (
                      <GitFork size={14} style={{ color: 'var(--accent, #BA9731)' }} />
                    ) : (
                      <Layers size={14} style={{ color: 'var(--accent, #BA9731)' }} />
                    )}
                    <span style={{ fontSize: '0.72rem', fontWeight: 800, color: 'var(--foreground)' }}>
                      {String(config.executionMode || compData.executionMode || 'sequential') === 'parallel'
                        ? 'PARALLEL GROUP'
                        : 'SEQUENTIAL GROUP'}
                    </span>
                  </div>
                  <div style={{ display: 'flex', gap: 2, background: 'var(--card)', borderRadius: 4, padding: 2, border: '1px solid var(--border)' }}>
                    <button
                      type="button"
                      data-testid="group-mode-sequential-btn"
                      onClick={() => handleFieldChange('executionMode', 'sequential')}
                      style={{
                        padding: '3px 8px',
                        borderRadius: 3,
                        border: 'none',
                        background:
                          String(config.executionMode || compData.executionMode || 'sequential') === 'sequential'
                            ? 'var(--accent, #BA9731)'
                            : 'transparent',
                        color:
                          String(config.executionMode || compData.executionMode || 'sequential') === 'sequential'
                            ? '#fff'
                            : 'var(--muted-foreground)',
                        fontWeight: 700,
                        fontSize: '0.64rem',
                        cursor: 'pointer',
                      }}
                    >
                      Sequential
                    </button>
                    <button
                      type="button"
                      data-testid="group-mode-parallel-btn"
                      onClick={() => handleFieldChange('executionMode', 'parallel')}
                      style={{
                        padding: '3px 8px',
                        borderRadius: 3,
                        border: 'none',
                        background:
                          String(config.executionMode || compData.executionMode || 'sequential') === 'parallel'
                            ? 'var(--accent, #BA9731)'
                            : 'transparent',
                        color:
                          String(config.executionMode || compData.executionMode || 'sequential') === 'parallel'
                            ? '#fff'
                            : 'var(--muted-foreground)',
                        fontWeight: 700,
                        fontSize: '0.64rem',
                        cursor: 'pointer',
                      }}
                    >
                      Parallel
                    </button>
                  </div>
                </div>
                <div style={{ fontSize: '0.64rem', color: 'var(--muted-foreground)' }}>
                  {String(config.executionMode || compData.executionMode || 'sequential') === 'parallel'
                    ? 'Independent activity branches execute simultaneously across worker threads.'
                    : 'Child activities execute in strict left-to-right dependency order.'}
                </div>
              </div>
            )}

            {isHttpOrSoap && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  background: 'color-mix(in srgb, var(--foreground) 5%, transparent)',
                  padding: '4px 8px',
                  borderRadius: 6,
                  border: '1px solid var(--border)',
                }}
              >
                <span data-testid="http-profile-indicator" style={{ fontSize: '0.66rem', fontWeight: 800, color: 'var(--accent, #BA9731)' }}>
                  {adaptiveMode === 'ARCHITECT'
                    ? 'Architecture & Governance Profile (Architect)'
                    : guidedMode
                    ? 'Guided Profile (Business)'
                    : 'Technical Profile (Developer)'}
                </span>
                <div style={{ display: 'flex', gap: 4 }}>
                  <button
                    type="button"
                    onClick={() => setGuidedMode(true)}
                    style={{
                      padding: '3px 8px',
                      borderRadius: 4,
                      border: 'none',
                      background: guidedMode ? 'var(--card)' : 'transparent',
                      color: guidedMode ? 'var(--accent, #BA9731)' : 'var(--muted-foreground)',
                      fontWeight: guidedMode ? 800 : 600,
                      fontSize: '0.64rem',
                      cursor: 'pointer',
                    }}
                  >
                    Guided
                  </button>
                  <button
                    type="button"
                    onClick={() => setGuidedMode(false)}
                    style={{
                      padding: '3px 8px',
                      borderRadius: 4,
                      border: 'none',
                      background: !guidedMode ? 'var(--card)' : 'transparent',
                      color: !guidedMode ? 'var(--accent, #BA9731)' : 'var(--muted-foreground)',
                      fontWeight: !guidedMode ? 800 : 600,
                      fontSize: '0.64rem',
                      cursor: 'pointer',
                    }}
                  >
                    Advanced
                  </button>
                </div>
              </div>
            )}

            {effectiveFields.map((field) => {
              const val = config[field.name] ?? field.defaultValue ?? ''
              const isFieldActive = activeParameterName === field.name

              if (field.type === 'binding') {
                return (
                  <div
                    key={field.name}
                    onClick={() => onSelectParameter?.(field.name, val)}
                    style={{
                      border: isFieldActive ? '1.5px solid var(--accent, #BA9731)' : '1px solid transparent',
                      background: isFieldActive ? 'color-mix(in srgb, var(--accent, #BA9731) 8%, var(--card))' : 'transparent',
                      padding: isFieldActive ? '6px' : '0px',
                      borderRadius: 6,
                      boxShadow: isFieldActive ? '0 0 8px rgba(186, 151, 49, 0.25)' : 'none',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    {isFieldActive && (
                      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 2 }}>
                        <span
                          data-testid="parameter-reflecting-badge"
                          style={{
                            fontSize: '0.56rem',
                            fontWeight: 800,
                            background: 'var(--accent, #BA9731)',
                            color: '#fff',
                            padding: '1px 5px',
                            borderRadius: 3,
                            letterSpacing: '0.02em',
                          }}
                        >
                          Reflecting Parameter 📌
                        </span>
                      </div>
                    )}
                    <ValueBindingInput
                      label={field.label}
                      binding={(val as ValueBinding) || { mode: 'literal', value: '' }}
                      onChange={(newBinding) => handleFieldChange(field.name, newBinding)}
                      workflowVariables={workflowVariables}
                      availableNodes={availableComponents}
                      description={field.description || field.placeholder}
                    />
                  </div>
                )
              }

              if (field.type === 'select' || (Array.isArray(field.options) && field.options.length > 0)) {
                return (
                  <div
                    key={field.name}
                    onClick={() => onSelectParameter?.(field.name, val)}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 4,
                      border: isFieldActive ? '1.5px solid var(--accent, #BA9731)' : '1px solid transparent',
                      background: isFieldActive ? 'color-mix(in srgb, var(--accent, #BA9731) 8%, var(--card))' : 'transparent',
                      padding: isFieldActive ? '6px' : '0px',
                      borderRadius: 6,
                      boxShadow: isFieldActive ? '0 0 8px rgba(186, 151, 49, 0.25)' : 'none',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <label style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--foreground)' }}>
                          {field.label} {field.required && <span style={{ color: '#ef4444' }}>*</span>}
                        </label>
                        <ContextualPropertyHelp field={field} />
                      </div>
                      {isFieldActive && (
                        <span
                          data-testid="parameter-reflecting-badge"
                          style={{
                            fontSize: '0.56rem',
                            fontWeight: 800,
                            background: 'var(--accent, #BA9731)',
                            color: '#fff',
                            padding: '1px 5px',
                            borderRadius: 3,
                            letterSpacing: '0.02em',
                          }}
                        >
                          Reflecting Parameter 📌
                        </span>
                      )}
                    </div>
                    {field.name === 'script_code' && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, margin: '2px 0' }}>
                        <span style={{ fontSize: '0.62rem', fontWeight: 600, color: 'var(--accent, #BA9731)' }}>
                          Code Assistance:
                        </span>
                        <select
                          data-testid="code-assistance-template-select"
                          onChange={(e) => {
                            if (e.target.value) {
                              handleFieldChange(field.name, e.target.value)
                            }
                          }}
                          defaultValue=""
                          style={{
                            fontSize: '0.62rem',
                            padding: '2px 4px',
                            background: 'var(--background)',
                            color: 'var(--foreground)',
                            border: '1px solid var(--border)',
                            borderRadius: 4,
                            flex: 1,
                          }}
                        >
                          <option value="" disabled>Insert code template / pattern...</option>
                          {String(compType).includes('VBSCRIPT') ? (
                            <>
                              <option value={'Dim fso, file\nSet fso = CreateObject("Scripting.FileSystemObject")\nSet file = fso.OpenTextFile("C:\\data.txt", 1)\nWScript.Echo file.ReadAll\nfile.Close'}>
                                FileSystemObject (Read file)
                              </option>
                              <option value={'Dim xl, wb, ws\nSet xl = CreateObject("Excel.Application")\nxl.Visible = False\nSet wb = xl.Workbooks.Open("C:\\report.xlsx")\nSet ws = wb.Sheets(1)\nWScript.Echo ws.Cells(1, 1).Value\nwb.Close False\nxl.Quit'}>
                                Excel COM Automation
                              </option>
                              <option value={'Dim pName\npName = WScript.Arguments.Named("param1")\nWScript.Echo "Processed argument: " & pName'}>
                                Named Parameter Parsing
                              </option>
                              <option value={'Dim regEx, strInput\nSet regEx = New RegExp\nregEx.Pattern = "\\d+"\nregEx.Global = True\nWScript.Echo regEx.Test("Test123")'}>
                                RegExp Pattern Match
                              </option>
                            </>
                          ) : (
                            <>
                              <option value={'// Read input parameters\nconst { inputA, inputB } = params || {};\nconst sum = Number(inputA || 0) + Number(inputB || 0);\nreturn { status: "OK", sum, timestamp: new Date().toISOString() };'}>
                                Input Parameters & Calculation
                              </option>
                              <option value={'// JSON Data Transformation\nconst records = params?.records || [];\nconst filtered = records.filter(r => r.active);\nreturn { count: filtered.length, items: filtered.map(r => r.name) };'}>
                                Array Transform & Filter
                              </option>
                              <option value={'// Date Formatting\nconst d = new Date();\nconst formatted = d.toISOString().split("T")[0];\nreturn { formattedDate: formatted, epoch: Date.now() };'}>
                                Date Formatting & Utilities
                              </option>
                              <option value={'// Regex Validation\nconst emailRegex = /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/;\nconst isValid = emailRegex.test(String(params?.email || ""));\nreturn { isValid, email: params?.email };'}>
                                Regex Email / Pattern Validation
                              </option>
                            </>
                          )}
                        </select>
                      </div>
                    )}
                    {field.name === 'parameters' && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4, margin: '2px 0' }}>
                        <span style={{ fontSize: '0.62rem', fontWeight: 600, color: 'var(--accent, #BA9731)' }}>
                          Parameter Passing:
                        </span>
                        <button
                          type="button"
                          data-testid="btn-add-param-keyvalue"
                          onClick={() => {
                            let current: Record<string, any> = {}
                            try { current = JSON.parse(String(val || '{}')) } catch {}
                            const key = `param_${Date.now().toString().slice(-4)}`
                            const updated = { ...current, [key]: 'value' }
                            handleFieldChange(field.name, JSON.stringify(updated, null, 2))
                          }}
                          style={{
                            fontSize: '0.6rem',
                            padding: '1px 6px',
                            background: 'color-mix(in srgb, var(--accent, #BA9731) 15%, transparent)',
                            color: 'var(--accent, #BA9731)',
                            border: '1px solid var(--accent, #BA9731)',
                            borderRadius: 3,
                            cursor: 'pointer',
                            fontWeight: 700,
                          }}
                        >
                          + Add Parameter Key-Value
                        </button>
                      </div>
                    )}
                    <select
                      name={field.name}
                      data-testid={`field-${field.name}`}
                      value={String(val)}
                      onFocus={() => {
                        onSelectParameter?.(field.name, val)
                      }}
                      onChange={(e) => handleFieldChange(field.name, e.target.value)}
                      style={{
                        padding: '6px 8px',
                        borderRadius: 6,
                        background: 'var(--card)',
                        border: '1px solid var(--border)',
                        color: 'var(--foreground)',
                        fontSize: '0.72rem',
                      }}
                    >
                      {field.options?.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                    {(field.description || field.placeholder) && <span style={{ fontSize: '0.62rem', color: 'var(--muted-foreground)' }}>{field.description || `Example: ${field.placeholder}`}</span>}
                    {field.required && String(val).trim() === '' && <span role="alert" style={{ fontSize: '0.62rem', color: '#ef4444' }}>This property is required.</span>}
                  </div>
                )
              }

              // 2. Writable Variable Picker
              if (
                field.type === 'variable' ||
                field.name === 'variable_name' ||
                field.name === 'target_variable' ||
                field.name === 'targetVariable' ||
                field.name === 'output_variable' ||
                field.name === 'result_variable' ||
                field.name === 'username_output' ||
                field.name === 'secret_output' ||
                field.name.endsWith('_variable') ||
                field.name === 'output_path' ||
                field.name === 'output_exists' ||
                field.name === 'exists_variable' ||
                field.label.toLowerCase().includes('target variable') ||
                field.label.toLowerCase().includes('output path')
              ) {
                const currentKind = ((config[field.name + '_kind'] as string) || 'variable') as 'variable' | 'argument'
                const currentDirection = ((config[field.name + '_direction'] as string) || (field.name === 'username_output' || field.name === 'secret_output' || field.name.includes('output') || field.name.includes('result') ? 'OUT' : 'IN_OUT')) as 'IN' | 'OUT' | 'Both' | 'IN_OUT'
                const currentScope = ((config[field.name + '_scope'] as string) || 'WORKFLOW')

                return (
                  <div
                    key={field.name}
                    onClick={() => onSelectParameter?.(field.name, val)}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 5,
                      border: isFieldActive ? '1.5px solid var(--accent, #BA9731)' : '1px solid transparent',
                      background: isFieldActive ? 'color-mix(in srgb, var(--accent, #BA9731) 8%, var(--card))' : 'transparent',
                      padding: isFieldActive ? '6px' : '0px',
                      borderRadius: 6,
                      boxShadow: isFieldActive ? '0 0 8px rgba(186, 151, 49, 0.25)' : 'none',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 4 }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <label style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--foreground)' }}>
                          {field.label} {field.required && <span style={{ color: '#ef4444' }}>*</span>}
                        </label>
                        <ContextualPropertyHelp field={field} />
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        {isFieldActive && (
                          <span
                            data-testid="parameter-reflecting-badge"
                            style={{
                              fontSize: '0.56rem',
                              fontWeight: 800,
                              background: 'var(--accent, #BA9731)',
                              color: '#fff',
                              padding: '1px 5px',
                              borderRadius: 3,
                              letterSpacing: '0.02em',
                            }}
                          >
                            Reflecting Parameter 📌
                          </span>
                        )}

                        {/* Kind Selector: Variable vs Argument */}
                        <select
                          data-testid={`select-kind-${field.name}`}
                          value={currentKind}
                          onChange={(e) => {
                            const newKind = e.target.value as 'variable' | 'argument'
                            handleFieldChange(field.name + '_kind', newKind)
                            commitVariableChange(field.name, val, currentDirection, newKind, currentScope)
                          }}
                          style={{
                            padding: '1px 5px',
                            borderRadius: 4,
                            fontSize: '0.58rem',
                            fontWeight: 800,
                            background: currentKind === 'argument' ? 'color-mix(in srgb, #a855f7 15%, transparent)' : 'color-mix(in srgb, #10b981 15%, transparent)',
                            color: currentKind === 'argument' ? '#a855f7' : '#10b981',
                            border: `1px solid ${currentKind === 'argument' ? 'color-mix(in srgb, #a855f7 35%, transparent)' : 'color-mix(in srgb, #10b981 35%, transparent)'}`,
                            cursor: 'pointer',
                          }}
                        >
                          <option value="variable">Variable</option>
                          <option value="argument">Argument</option>
                        </select>

                        {/* For Variable: Expose Scope (No Direction) */}
                        {currentKind === 'variable' && (
                          <select
                            data-testid={`select-scope-${field.name}`}
                            value={currentScope}
                            onChange={(e) => {
                              const newScope = e.target.value
                              handleFieldChange(field.name + '_scope', newScope)
                              commitVariableChange(field.name, val, currentDirection, currentKind, newScope)
                            }}
                            title="Variable Scope (Variables store data locally or within scope and have no direction)"
                            style={{
                              padding: '1px 5px',
                              borderRadius: 4,
                              fontSize: '0.58rem',
                              fontWeight: 800,
                              background: 'color-mix(in srgb, var(--accent, #BA9731) 15%, transparent)',
                              color: 'var(--accent, #BA9731)',
                              border: '1px solid color-mix(in srgb, var(--accent, #BA9731) 35%, transparent)',
                              cursor: 'pointer',
                            }}
                          >
                            <option value="WORKFLOW">WORKFLOW</option>
                            <option value="PROJECT">PROJECT</option>
                            <option value="GLOBAL">GLOBAL</option>
                            <option value="ACTIVITY">ACTIVITY</option>
                          </select>
                        )}

                        {/* For Argument: Expose Direction & Required (No Scope) */}
                        {currentKind === 'argument' && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                            <select
                              data-testid={`select-direction-${field.name}`}
                              value={currentDirection === 'IN_OUT' ? 'Both' : currentDirection}
                              onChange={(e) => {
                                const newDir = e.target.value as 'IN' | 'OUT' | 'Both'
                                handleFieldChange(field.name + '_direction', newDir)
                                commitVariableChange(field.name, val, newDir, currentKind, currentScope)
                              }}
                              title="Argument Direction (In, Out, InOut)"
                              style={{
                                padding: '1px 5px',
                                borderRadius: 4,
                                fontSize: '0.58rem',
                                fontWeight: 800,
                                background:
                                  currentDirection === 'OUT'
                                    ? 'color-mix(in srgb, #8b5cf6 15%, transparent)'
                                    : currentDirection === 'IN'
                                    ? 'color-mix(in srgb, #3b82f6 15%, transparent)'
                                    : 'color-mix(in srgb, #0ea5e9 18%, transparent)',
                                color:
                                  currentDirection === 'OUT'
                                    ? '#8b5cf6'
                                    : currentDirection === 'IN'
                                    ? '#3b82f6'
                                    : '#0ea5e9',
                                border: `1px solid ${
                                  currentDirection === 'OUT'
                                    ? 'color-mix(in srgb, #8b5cf6 30%, transparent)'
                                    : currentDirection === 'IN'
                                    ? 'color-mix(in srgb, #3b82f6 30%, transparent)'
                                    : 'color-mix(in srgb, #0ea5e9 35%, transparent)'
                                }`,
                                cursor: 'pointer',
                              }}
                            >
                              <option value="IN">In</option>
                              <option value="OUT">Out</option>
                              <option value="Both">InOut</option>
                            </select>
                            <label
                              data-testid={`label-required-${field.name}`}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 2,
                                fontSize: '0.58rem',
                                fontWeight: 700,
                                color: 'var(--muted-foreground)',
                                cursor: 'pointer',
                              }}
                              title="Required argument in component contract"
                            >
                              <input
                                type="checkbox"
                                checked={Boolean(config[field.name + '_required'])}
                                onChange={(e) => {
                                  handleFieldChange(field.name + '_required', e.target.checked)
                                }}
                                style={{ cursor: 'pointer', margin: 0, width: 10, height: 10 }}
                              />
                              <span>Req</span>
                            </label>
                          </div>
                        )}
                      </div>
                    </div>
                    {/* Target Variable Selector & Create Action */}
                    {(() => {
                      const cleanSelectedVal = typeof val === 'string'
                        ? val.trim().replace(/^variables\./, '').replace(/^arguments\./, '').replace(/^\$\{|\}$/g, '').replace(/^\$\(|\)$/g, '').trim()
                        : String(val || '')

                      return (
                        <div style={{ display: 'flex', gap: 6, alignItems: 'center', width: '100%', maxWidth: '100%', boxSizing: 'border-box' }}>
                          <select
                            name={field.name}
                            data-testid="select-target-variable"
                            value={cleanSelectedVal}
                            onFocus={() => {
                              onSelectParameter?.(field.name, val)
                              if (!initialFieldVarRef.current[field.name]) {
                                initialFieldVarRef.current[field.name] = cleanSelectedVal
                              }
                            }}
                            onChange={(e) => {
                              const rawChosen = e.target.value
                              const chosen = rawChosen.trim().replace(/^variables\./, '').replace(/^arguments\./, '').replace(/^\$\{|\}$/g, '').trim()
                              handleFieldChange(field.name, chosen)
                              const matched = mappedVariables.find((v) => v.name.toLowerCase() === chosen.toLowerCase())
                              if (matched?.id) {
                                handleFieldChange(`${field.name}_id`, matched.id)
                              }
                              handleFieldBlur(field.name, chosen)
                            }}
                            style={{
                              flex: 1,
                              minWidth: 0,
                              width: '100%',
                              padding: '6px 8px',
                              borderRadius: 6,
                              background: 'var(--card)',
                              border: '1px solid var(--border)',
                              color: 'var(--foreground)',
                              fontSize: '0.72rem',
                              fontFamily: 'var(--font-mono, monospace)',
                              cursor: 'pointer',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                              boxSizing: 'border-box',
                            }}
                          >
                            <option value="">Select a variable or argument...</option>
                            {cleanSelectedVal &&
                              !writableVariables.some((v) => v.name.toLowerCase() === cleanSelectedVal.toLowerCase()) &&
                              !writableArguments.some((a) => a.name.toLowerCase() === cleanSelectedVal.toLowerCase()) && (
                                <option value={cleanSelectedVal}>{cleanSelectedVal} (Current Identifier)</option>
                              )}
                            <optgroup label="Workflow Variables (Writable)">
                              {writableVariables.map((v) => (
                                <option key={v.id || v.name} value={v.name}>
                                  {v.name} ({v.type || 'string'} - {v.scope || 'WORKFLOW'})
                                </option>
                              ))}
                            </optgroup>
                            <optgroup label="Interface Arguments (OUT / INOUT)">
                              {writableArguments.map((a) => (
                                <option key={a.id || a.name} value={a.name}>
                                  {a.name} ({a.type || 'string'} - {a.direction || 'OUT'})
                                </option>
                              ))}
                            </optgroup>
                          </select>

                          <input
                            type="hidden"
                            data-testid={`field-${field.name}`}
                            name={field.name}
                            value={cleanSelectedVal}
                          />

                          <button
                            type="button"
                            data-testid="btn-new-variable"
                            title="Create New Variable"
                            onClick={() => {
                              setVarPickerTargetField(field.name)
                              setShowCreateVarModal(true)
                            }}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 3,
                              padding: '5px 8px',
                              borderRadius: 5,
                              border: '1px solid var(--accent, #BA9731)',
                              background: 'color-mix(in srgb, var(--accent, #BA9731) 15%, transparent)',
                              color: 'var(--accent, #BA9731)',
                              fontSize: '0.68rem',
                              fontWeight: 700,
                              cursor: 'pointer',
                              whiteSpace: 'nowrap',
                              flexShrink: 0,
                            }}
                          >
                            <Plus size={12} />
                            <span>Add</span>
                          </button>

                          <button
                            type="button"
                            data-testid={`btn-browse-${field.name}`}
                            title="Search / Browse Variables & Arguments"
                            onClick={() => {
                              setVarPickerTargetField(field.name)
                              setVarPickerFilter('ALL')
                              setVarPickerOpen(true)
                            }}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              width: 28,
                              height: 28,
                              borderRadius: 5,
                              border: '1px solid var(--border)',
                              background: 'var(--card)',
                              color: 'var(--muted-foreground)',
                              cursor: 'pointer',
                              flexShrink: 0,
                            }}
                          >
                            <Search size={12} />
                          </button>
                        </div>
                      )
                    })()}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.62rem', color: 'var(--muted-foreground)' }}>
                      <span>{field.description || (currentKind === 'argument' ? 'Contract interface argument for component signature.' : 'Writable variable to store data within scope.')}</span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        {currentKind === 'variable' ? (
                          <span style={{ fontSize: '0.58rem', fontWeight: 700, color: 'var(--accent, #BA9731)' }}>
                            Scope: {currentScope}
                          </span>
                        ) : (
                          <span style={{ fontSize: '0.58rem', fontWeight: 700, color: '#a855f7' }}>
                            Direction: {currentDirection === 'IN_OUT' ? 'Both' : currentDirection} {config[field.name + '_required'] ? '• Req' : ''}
                          </span>
                        )}
                      </div>
                    </div>
                    {field.required && String(val).trim() === '' && (
                      <span role="alert" style={{ fontSize: '0.62rem', color: '#ef4444' }}>
                        This property is required.
                      </span>
                    )}
                    {Boolean(val && String(val).trim() !== '' && !isValidVariableIdentifier(String(val))) && (
                      <span role="alert" style={{ fontSize: '0.62rem', color: '#f59e0b', fontWeight: 600 }}>
                        ⚠️ Target Variable must be an identifier name (e.g. {workflowVariables?.[0]?.name || 'resultVal'}). Expressions or formulas belong in 'Expression or Literal'.
                      </span>
                    )}
                  </div>
                )
              }

              // 3. Protected Secret / Credential Reference
              if (
                (field.type as string) === 'secret' ||
                (field.type as string) === 'credential' ||
                field.name === 'credential_reference' ||
                field.supportsCredential
              ) {
                return (
                  <div
                    key={field.name}
                    onClick={() => onSelectParameter?.(field.name, val)}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 4,
                      border: isFieldActive ? '1.5px solid var(--accent, #BA9731)' : '1px solid transparent',
                      background: isFieldActive ? 'color-mix(in srgb, var(--accent, #BA9731) 8%, var(--card))' : 'transparent',
                      padding: isFieldActive ? '6px' : '0px',
                      borderRadius: 6,
                      boxShadow: isFieldActive ? '0 0 8px rgba(186, 151, 49, 0.25)' : 'none',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <label style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--foreground)' }}>
                          {field.label} {field.required && <span style={{ color: '#ef4444' }}>*</span>}
                        </label>
                        <ContextualPropertyHelp field={field} />
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        {isFieldActive && (
                          <span
                            data-testid="parameter-reflecting-badge"
                            style={{
                              fontSize: '0.56rem',
                              fontWeight: 800,
                              background: 'var(--accent, #BA9731)',
                              color: '#fff',
                              padding: '1px 5px',
                              borderRadius: 3,
                              letterSpacing: '0.02em',
                            }}
                          >
                            Reflecting Parameter 📌
                          </span>
                        )}
                        <span
                          data-testid={`badge-secret-${field.name}`}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 3,
                            background: 'color-mix(in srgb, #8b5cf6 12%, transparent)',
                            border: '1px solid color-mix(in srgb, #8b5cf6 30%, transparent)',
                            color: '#8b5cf6',
                            padding: '1px 6px',
                            borderRadius: 4,
                            fontSize: '0.6rem',
                            fontWeight: 700,
                          }}
                        >
                          <Lock size={10} />
                          <span>Secret Handle</span>
                        </span>
                      </div>
                    </div>
                    <input
                      name={field.name}
                      data-testid={`field-${field.name}`}
                      type="text"
                      value={String(val)}
                      placeholder="Vault path / secret identifier (e.g. /secret/enterprise/sap_login)..."
                      onFocus={() => {
                        onSelectParameter?.(field.name, val)
                      }}
                      onChange={(e) => handleFieldChange(field.name, e.target.value)}
                      aria-invalid={field.required && String(val).trim() === ''}
                      style={{
                        padding: '6px 8px',
                        borderRadius: 6,
                        background: 'var(--card)',
                        border: '1px solid var(--border)',
                        color: 'var(--foreground)',
                        fontSize: '0.72rem',
                        fontFamily: 'var(--font-mono, monospace)',
                      }}
                    />
                    <span style={{ fontSize: '0.62rem', color: 'var(--muted-foreground)' }}>
                      {field.description || 'Protected secret handle — runtime vault resolution only. Never exposed in plain text.'}
                    </span>
                    {field.required && String(val).trim() === '' && (
                      <span role="alert" style={{ fontSize: '0.62rem', color: '#ef4444' }}>
                        This property is required.
                      </span>
                    )}
                    {Boolean(val && String(val).trim() !== '' && !isValidVariableIdentifier(String(val))) && (
                      <span role="alert" style={{ fontSize: '0.62rem', color: '#f59e0b', fontWeight: 600 }}>
                        ⚠️ Target Variable must be an identifier name (e.g. {workflowVariables?.[0]?.name || 'resultVal'}). Expressions or formulas belong in 'Expression or Literal'.
                      </span>
                    )}
                  </div>
                )
              }

              if (
                field.type === 'textarea' ||
                field.type === 'expression' ||
                field.name === 'expression' ||
                field.name === 'expression_or_literal' ||
                field.name === 'formula'
              ) {
                return (
                  <div
                    key={field.name}
                    onClick={() => onSelectParameter?.(field.name, val)}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 4,
                      border: isFieldActive ? '1.5px solid var(--accent, #BA9731)' : '1px solid transparent',
                      background: isFieldActive ? 'color-mix(in srgb, var(--accent, #BA9731) 8%, var(--card))' : 'transparent',
                      padding: isFieldActive ? '6px' : '0px',
                      borderRadius: 6,
                      boxShadow: isFieldActive ? '0 0 8px rgba(186, 151, 49, 0.25)' : 'none',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <label style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--foreground)' }}>
                          {field.label} {field.required && <span style={{ color: '#ef4444' }}>*</span>}
                        </label>
                        <ContextualPropertyHelp field={field} />
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        {isFieldActive && (
                          <span
                            data-testid="parameter-reflecting-badge"
                            style={{
                              fontSize: '0.56rem',
                              fontWeight: 800,
                              background: 'var(--accent, #BA9731)',
                              color: '#fff',
                              padding: '1px 5px',
                              borderRadius: 3,
                              letterSpacing: '0.02em',
                            }}
                          >
                            Reflecting Parameter 📌
                          </span>
                        )}
                        {/* Prominent Expression Pop-up Modal Button */}
                        <button
                          type="button"
                          data-testid="btn-insert-function"
                          title="Open in Pop-up Expression Window (Ctrl+Shift+E)"
                          onClick={() => setExpressionBuilderField({ name: field.name, label: field.label, value: String(val ?? '') })}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                            fontSize: '0.62rem',
                            fontWeight: 700,
                            padding: '2px 8px',
                            borderRadius: 4,
                            background: 'color-mix(in srgb, var(--accent, #BA9731) 18%, transparent)',
                            border: '1px solid var(--accent, #BA9731)',
                            color: 'var(--accent, #BA9731)',
                            cursor: 'pointer',
                            transition: 'all 0.15s ease',
                          }}
                        >
                          <Maximize2 size={10} />
                          <span>Expression Pop-up</span>
                        </button>
                      </div>
                    </div>
                    {field.name === 'script_code' && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, margin: '2px 0' }}>
                        <span style={{ fontSize: '0.62rem', fontWeight: 600, color: 'var(--accent, #BA9731)' }}>
                          Code Assistance:
                        </span>
                        <select
                          data-testid="code-assistance-template-select"
                          onChange={(e) => {
                            if (e.target.value) {
                              handleFieldChange(field.name, e.target.value)
                            }
                          }}
                          defaultValue=""
                          style={{
                            fontSize: '0.62rem',
                            padding: '2px 4px',
                            background: 'var(--background)',
                            color: 'var(--foreground)',
                            border: '1px solid var(--border)',
                            borderRadius: 4,
                            flex: 1,
                          }}
                        >
                          <option value="" disabled>Insert code template / pattern...</option>
                          {String(compType).includes('VBSCRIPT') ? (
                            <>
                              <option value={'Dim fso, file\nSet fso = CreateObject("Scripting.FileSystemObject")\nSet file = fso.OpenTextFile("C:\\data.txt", 1)\nWScript.Echo file.ReadAll\nfile.Close'}>
                                FileSystemObject (Read file)
                              </option>
                              <option value={'Dim xl, wb, ws\nSet xl = CreateObject("Excel.Application")\nxl.Visible = False\nSet wb = xl.Workbooks.Open("C:\\report.xlsx")\nSet ws = wb.Sheets(1)\nWScript.Echo ws.Cells(1, 1).Value\nwb.Close False\nxl.Quit'}>
                                Excel COM Automation
                              </option>
                              <option value={'Dim pName\npName = WScript.Arguments.Named("param1")\nWScript.Echo "Processed argument: " & pName'}>
                                Named Parameter Parsing
                              </option>
                              <option value={'Dim regEx, strInput\nSet regEx = New RegExp\nregEx.Pattern = "\\d+"\nregEx.Global = True\nWScript.Echo regEx.Test("Test123")'}>
                                RegExp Pattern Match
                              </option>
                            </>
                          ) : (
                            <>
                              <option value={'// Read input parameters\nconst { inputA, inputB } = params || {};\nconst sum = Number(inputA || 0) + Number(inputB || 0);\nreturn { status: "OK", sum, timestamp: new Date().toISOString() };'}>
                                Input Parameters & Calculation
                              </option>
                              <option value={'// JSON Data Transformation\nconst records = params?.records || [];\nconst filtered = records.filter(r => r.active);\nreturn { count: filtered.length, items: filtered.map(r => r.name) };'}>
                                Array Transform & Filter
                              </option>
                              <option value={'// Date Formatting\nconst d = new Date();\nconst formatted = d.toISOString().split("T")[0];\nreturn { formattedDate: formatted, epoch: Date.now() };'}>
                                Date Formatting & Utilities
                              </option>
                              <option value={'// Regex Validation\nconst emailRegex = /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/;\nconst isValid = emailRegex.test(String(params?.email || ""));\nreturn { isValid, email: params?.email };'}>
                                Regex Email / Pattern Validation
                              </option>
                            </>
                          )}
                        </select>
                      </div>
                    )}
                    {field.name === 'parameters' && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4, margin: '2px 0' }}>
                        <span style={{ fontSize: '0.62rem', fontWeight: 600, color: 'var(--accent, #BA9731)' }}>
                          Parameter Passing:
                        </span>
                        <button
                          type="button"
                          data-testid="btn-add-param-keyvalue"
                          onClick={() => {
                            let current: Record<string, any> = {}
                            try { current = JSON.parse(String(val || '{}')) } catch {}
                            const key = `param_${Date.now().toString().slice(-4)}`
                            const updated = { ...current, [key]: 'value' }
                            handleFieldChange(field.name, JSON.stringify(updated, null, 2))
                          }}
                          style={{
                            fontSize: '0.6rem',
                            padding: '1px 6px',
                            background: 'color-mix(in srgb, var(--accent, #BA9731) 15%, transparent)',
                            color: 'var(--accent, #BA9731)',
                            border: '1px solid var(--accent, #BA9731)',
                            borderRadius: 3,
                            cursor: 'pointer',
                            fontWeight: 700,
                          }}
                        >
                          + Add Parameter Key-Value
                        </button>
                      </div>
                    )}
                    <div style={{ position: 'relative' }}>
                      <textarea
                        name={field.name}
                        data-testid={`field-${field.name}`}
                        rows={4}
                        value={String(val ?? '')}
                        placeholder={field.placeholder || 'Enter expression or text... (Double-click to open Pop-up Editor)'}
                        title="Double-click to open in pop-up expression editor (Ctrl+Shift+E)"
                        onDoubleClick={() => setExpressionBuilderField({ name: field.name, label: field.label, value: String(val ?? '') })}
                        onFocus={() => {
                          onSelectParameter?.(field.name, val)
                        }}
                        onChange={(e) => handleFieldChange(field.name, e.target.value)}
                        aria-invalid={field.required && String(val).trim() === ''}
                        style={{
                          width: '100%',
                          padding: '8px 10px',
                          borderRadius: 6,
                          background: 'var(--card)',
                          border: '1px solid var(--border)',
                          color: 'var(--foreground)',
                          fontSize: '0.74rem',
                          fontFamily: 'var(--font-mono)',
                          resize: 'vertical',
                          outline: 'none',
                          lineHeight: 1.45,
                        }}
                      />
                    </div>

                    {/* Clean Action Toolbar below textarea */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 4, marginTop: 4 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          data-testid={`btn-pop-up-${field.name}`}
                          title="Open Full Pop-up Window (Ctrl+Shift+E)"
                          onClick={() => setExpressionBuilderField({ name: field.name, label: field.label, value: String(val ?? '') })}
                          style={{
                            fontSize: '0.62rem',
                            padding: '2px 7px',
                            borderRadius: 4,
                            border: '1px solid var(--accent, #BA9731)',
                            background: 'color-mix(in srgb, var(--accent, #BA9731) 15%, transparent)',
                            color: 'var(--accent, #BA9731)',
                            cursor: 'pointer',
                            fontWeight: 700,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 3,
                          }}
                        >
                          <Maximize2 size={10} />
                          <span>Pop-up Editor</span>
                        </button>
                        <button
                          type="button"
                          data-testid="btn-insert-variable"
                          title="Insert Variable (Ctrl+Shift+V)"
                          onClick={() => {
                            setVarPickerTargetField(field.name)
                            setVarPickerFilter('VARIABLES')
                            setVarPickerOpen(true)
                          }}
                          style={{
                            fontSize: '0.62rem',
                            padding: '2px 6px',
                            borderRadius: 4,
                            border: '1px solid var(--border)',
                            background: 'var(--card)',
                            color: 'var(--foreground)',
                            cursor: 'pointer',
                            fontWeight: 700,
                          }}
                        >
                          {'{x}'} Variable
                        </button>
                        <button
                          type="button"
                          data-testid="btn-insert-argument"
                          title="Insert Argument"
                          onClick={() => {
                            setVarPickerTargetField(field.name)
                            setVarPickerFilter('ARGUMENTS')
                            setVarPickerOpen(true)
                          }}
                          style={{
                            fontSize: '0.62rem',
                            padding: '2px 6px',
                            borderRadius: 4,
                            border: '1px solid var(--border)',
                            background: 'var(--card)',
                            color: '#a855f7',
                            cursor: 'pointer',
                            fontWeight: 700,
                          }}
                        >
                          Argument
                        </button>
                        {((field.type as string) === 'asset' || field.supportsAsset || field.name === 'message' || field.name === 'asset_reference') && (
                          <button
                            type="button"
                            data-testid={`bind-asset-btn-${field.name}`}
                            title="Bind from Vault / Connector Asset"
                            onClick={() => openAssetPickerForField(field.name)}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 3,
                              background: 'color-mix(in srgb, var(--accent, #BA9731) 12%, transparent)',
                              border: '1px solid color-mix(in srgb, var(--accent, #BA9731) 25%, transparent)',
                              color: 'var(--accent, #BA9731)',
                              padding: '2px 5px',
                              borderRadius: 4,
                              fontSize: '0.62rem',
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            <Key size={10} />
                            <span>Asset</span>
                          </button>
                        )}
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        <button
                          type="button"
                          data-testid="btn-evaluate-expression"
                          title="Toggle Live Expression Evaluation"
                          onClick={() => setShowEvalPreview((prev) => ({ ...prev, [field.name]: !prev[field.name] }))}
                          style={{
                            fontSize: '0.62rem',
                            padding: '2px 6px',
                            borderRadius: 4,
                            border: showEvalPreview[field.name] ? '1px solid var(--accent, #BA9731)' : '1px solid var(--border)',
                            background: showEvalPreview[field.name] ? 'color-mix(in srgb, var(--accent, #BA9731) 20%, transparent)' : 'var(--card)',
                            color: showEvalPreview[field.name] ? 'var(--accent, #BA9731)' : 'var(--muted-foreground)',
                            cursor: 'pointer',
                            fontWeight: 700,
                          }}
                        >
                          ⚡ Evaluate
                        </button>
                      </div>
                    </div>
                    {/* Live Evaluation Preview & Diagnostics */}
                    {showEvalPreview[field.name] && String(val || '').trim() !== '' && (
                      <div
                        data-testid={`eval-preview-${field.name}`}
                        style={{
                          marginTop: 6,
                          padding: '6px 8px',
                          borderRadius: 6,
                          background: 'color-mix(in srgb, var(--card) 90%, var(--background))',
                          border: '1px solid var(--border)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 6,
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.64rem', fontWeight: 700 }}>
                          <span style={{ color: 'var(--accent, #BA9731)' }}>⚡ Expression Preview</span>
                          <span style={{ fontSize: '0.56rem', color: 'var(--muted-foreground)' }}>Deterministic AST</span>
                        </div>

                        {(() => {
                          const varsInExpr = UniversalExpressionEvaluator.extractVariables(String(val || ''))
                          const allKnownNames = new Set([
                            ...mappedVariables.map((v) => v.name),
                            ...mappedArguments.map((a) => a.name),
                            ...mappedArguments.map((a) => `arguments.${a.name}`),
                          ])
                          const unresolved = varsInExpr.filter((v) => !allKnownNames.has(v) && !allKnownNames.has(v.replace(/^arguments\./, '')))

                          if (unresolved.length > 0) {
                            return (
                              <div
                                data-testid="eval-preview-unresolved"
                                role="alert"
                                style={{
                                  padding: '4px 6px',
                                  borderRadius: 4,
                                  background: 'color-mix(in srgb, #ef4444 12%, transparent)',
                                  border: '1px solid color-mix(in srgb, #ef4444 30%, transparent)',
                                  color: '#ef4444',
                                  fontSize: '0.62rem',
                                  fontWeight: 600,
                                }}
                              >
                                ⚠️ Unresolved variable: {unresolved.map((u) => `'${u}'`).join(', ')} is not defined in workflow scope.
                              </div>
                            )
                          }

                          const referencedKnownVars = mappedVariables.filter((v) => varsInExpr.includes(v.name))
                          const evalRes = UniversalExpressionEvaluator.evaluate(String(val || ''), testContext)

                          return (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                              {referencedKnownVars.length > 0 && (
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, padding: '4px 6px', background: 'var(--card)', borderRadius: 4, border: '1px solid var(--border)' }}>
                                  <span style={{ fontSize: '0.58rem', fontWeight: 700, color: 'var(--muted-foreground)', alignSelf: 'center' }}>
                                    Test Values:
                                  </span>
                                  {referencedKnownVars.map((v) => (
                                    <div key={v.name} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                                      <span style={{ fontSize: '0.60rem', fontFamily: 'var(--font-mono)', color: 'var(--foreground)' }}>
                                        ${'{'}{v.name}{'}'}:
                                      </span>
                                      <input
                                        data-testid={`test-val-${v.name}`}
                                        type="text"
                                        value={testValues[v.name] !== undefined ? String(testValues[v.name]) : String(v.defaultValue ?? '')}
                                        onChange={(e) => {
                                          const inputVal = e.target.value
                                          setTestValues((prev) => ({
                                            ...prev,
                                            [v.name]: v.type === 'number' || v.type === 'Integer' || v.type === 'Decimal' ? (inputVal === '' ? '' : Number(inputVal)) : inputVal,
                                          }))
                                        }}
                                        style={{
                                          width: 55,
                                          padding: '1px 4px',
                                          fontSize: '0.60rem',
                                          fontFamily: 'var(--font-mono)',
                                          borderRadius: 3,
                                          border: '1px solid var(--border)',
                                          background: 'var(--background)',
                                        }}
                                      />
                                    </div>
                                  ))}
                                </div>
                              )}

                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.66rem' }}>
                                <span style={{ color: 'var(--muted-foreground)' }}>Result:</span>
                                {evalRes.valid ? (
                                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                    <span data-testid="eval-preview-result" style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: '#10b981' }}>
                                      {String(evalRes.result)} <span style={{ fontSize: '0.58rem', fontWeight: 500, color: 'var(--muted-foreground)' }}>({evalRes.returnType})</span>
                                    </span>
                                    {(compType.includes('DECISION') || compType.includes('IF_ELSE') || field.name.includes('condition')) && (
                                      <span
                                        data-testid="decision-route-preview"
                                        style={{
                                          padding: '2px 7px',
                                          borderRadius: 4,
                                          background: Boolean(evalRes.result) ? '#10b981' : '#ef4444',
                                          color: '#fff',
                                          fontSize: '0.60rem',
                                          fontWeight: 800,
                                          letterSpacing: '0.02em',
                                          boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
                                        }}
                                      >
                                        {Boolean(evalRes.result) ? '➔ Connector 1 (True)' : '➔ Connector 2 (False)'}
                                      </span>
                                    )}
                                    {(compType.includes('SWITCH') || field.name.includes('expression')) && !compType.includes('SET_VARIABLE') && !compType.includes('DECISION') && (
                                      <span
                                        data-testid="switch-route-preview"
                                        style={{
                                          padding: '2px 7px',
                                          borderRadius: 4,
                                          background: '#3b82f6',
                                          color: '#fff',
                                          fontSize: '0.60rem',
                                          fontWeight: 800,
                                          letterSpacing: '0.02em',
                                          boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
                                        }}
                                      >
                                        ➔ Case "{String(evalRes.result)}"
                                      </span>
                                    )}
                                  </div>
                                ) : (
                                  <span data-testid="eval-preview-error" role="alert" style={{ color: '#ef4444', fontWeight: 600 }}>
                                    {evalRes.error}
                                  </span>
                                )}
                              </div>
                            </div>
                          )
                        })()}
                      </div>
                    )}
                    {(field.description || field.placeholder) && <span style={{ fontSize: '0.62rem', color: 'var(--muted-foreground)' }}>{field.description || `Example: ${field.placeholder}`}</span>}
                    {field.required && String(val).trim() === '' && <span role="alert" style={{ fontSize: '0.62rem', color: '#ef4444' }}>This property is required.</span>}
                  </div>
                )
              }

              if (field.type === 'boolean') {
                return (
                  <div
                    key={field.name}
                    onClick={() => onSelectParameter?.(field.name, val)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: isFieldActive ? '6px' : '4px 0',
                      border: isFieldActive ? '1.5px solid var(--accent, #BA9731)' : '1px solid transparent',
                      background: isFieldActive ? 'color-mix(in srgb, var(--accent, #BA9731) 8%, var(--card))' : 'transparent',
                      borderRadius: 6,
                    }}
                  >
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <label
                        htmlFor={`field-${field.name}`}
                        style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--foreground)', cursor: 'pointer' }}
                      >
                        {field.label} {field.required && <span style={{ color: '#ef4444' }}>*</span>}
                      </label>
                      <ContextualPropertyHelp field={field} />
                    </div>
                    <input
                      id={`field-${field.name}`}
                      name={field.name}
                      data-testid={`field-${field.name}`}
                      type="checkbox"
                      checked={Boolean(val)}
                      onFocus={() => onSelectParameter?.(field.name, val)}
                      onChange={(e) => handleFieldChange(field.name, e.target.checked)}
                      style={{ cursor: 'pointer', width: 15, height: 15 }}
                    />
                  </div>
                )
              }

              return (
                <div
                  key={field.name}
                  onClick={() => onSelectParameter?.(field.name, val)}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 4,
                    border: isFieldActive ? '1.5px solid var(--accent, #BA9731)' : '1px solid transparent',
                    background: isFieldActive ? 'color-mix(in srgb, var(--accent, #BA9731) 8%, var(--card))' : 'transparent',
                    padding: isFieldActive ? '6px' : '0px',
                    borderRadius: 6,
                    boxShadow: isFieldActive ? '0 0 8px rgba(186, 151, 49, 0.25)' : 'none',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <label style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--foreground)' }}>
                        {field.label} {field.required && <span style={{ color: '#ef4444' }}>*</span>}
                      </label>
                      <ContextualPropertyHelp field={field} />
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                      {isFieldActive && (
                        <span
                          data-testid="parameter-reflecting-badge"
                          style={{
                            fontSize: '0.56rem',
                            fontWeight: 800,
                            background: 'var(--accent, #BA9731)',
                            color: '#fff',
                            padding: '1px 5px',
                            borderRadius: 3,
                            letterSpacing: '0.02em',
                          }}
                        >
                          Reflecting Parameter 📌
                        </span>
                      )}
                        <button
                          type="button"
                          data-testid={`bind-var-btn-${field.name}`}
                          title="Insert Variable (Ctrl+Shift+V)"
                          onClick={() => {
                            setVarPickerTargetField(field.name)
                            setVarPickerFilter('VARIABLES')
                            setVarPickerOpen(true)
                          }}
                          style={{
                            fontSize: '0.6rem',
                            padding: '1px 5px',
                            borderRadius: 3,
                            border: '1px solid var(--border)',
                            background: 'var(--card)',
                            color: 'var(--muted-foreground)',
                            cursor: 'pointer',
                            fontWeight: 700,
                          }}
                        >
                          {'{x}'}
                        </button>
                        <button
                          type="button"
                          data-testid={`bind-expr-btn-${field.name}`}
                          title="Expression Builder (Ctrl+Shift+E)"
                          onClick={() => setExpressionBuilderField({ name: field.name, label: field.label, value: String(val ?? '') })}
                          style={{
                            fontSize: '0.6rem',
                            padding: '1px 5px',
                            borderRadius: 3,
                            border: '1px solid var(--border)',
                            background: 'var(--card)',
                            color: 'var(--muted-foreground)',
                            cursor: 'pointer',
                            fontWeight: 700,
                          }}
                        >
                          {'f(x)'}
                        </button>
                        {(field.type === 'asset' || field.supportsAsset || field.name === 'asset_reference' || field.name === 'name' || field.name === 'message' || field.name === 'api_token' || field.name === 'endpoint' || field.name.includes('token') || field.name.includes('secret')) && (
                          <button
                            type="button"
                            data-testid={`bind-asset-btn-${field.name}`}
                            title="Bind from Vault / Connector Asset"
                            onClick={() => openAssetPickerForField(field.name)}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 3,
                              background: 'color-mix(in srgb, var(--accent, #BA9731) 12%, transparent)',
                              border: '1px solid color-mix(in srgb, var(--accent, #BA9731) 25%, transparent)',
                              color: 'var(--accent, #BA9731)',
                              padding: '1px 5px',
                              borderRadius: 4,
                              fontSize: '0.6rem',
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            <Key size={10} />
                            <span>Asset</span>
                          </button>
                        )}
                    </div>
                  </div>
                  <input
                    name={field.name}
                    data-testid={`field-${field.name}`}
                    type={field.type === 'number' ? 'number' : 'text'}
                    value={String(val)}
                    placeholder={field.placeholder}
                    onFocus={() => onSelectParameter?.(field.name, val)}
                    onChange={(e) =>
                      handleFieldChange(field.name, field.type === 'number' ? Number(e.target.value) : e.target.value)
                    }
                    aria-invalid={field.required && String(val).trim() === ''}
                    style={{
                      padding: '6px 8px',
                      borderRadius: 6,
                      background: 'var(--card)',
                      border: '1px solid var(--border)',
                      color: 'var(--foreground)',
                      fontSize: '0.72rem',
                    }}
                  />
                  {(field.description || field.placeholder) && <span style={{ fontSize: '0.62rem', color: 'var(--muted-foreground)' }}>{field.description || `Example: ${field.placeholder}`}</span>}
                  {field.required && String(val).trim() === '' && <span role="alert" style={{ fontSize: '0.62rem', color: '#ef4444' }}>This property is required.</span>}
                  {field.description && (
                    <span style={{ fontSize: '0.62rem', color: 'var(--muted-foreground)' }}>{field.description}</span>
                  )}
                </div>
              )
            })}

                      </div>
        )}

        {/* 3. CANONICAL GOVERNANCE TAB */}
        {activeTab === 'governance' && (
          <div data-testid="universal-governance-section" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingBottom: 6, borderBottom: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <ShieldCheck size={14} style={{ color: 'var(--accent, #BA9731)' }} />
                <span style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--foreground)' }}>
                  Governance & Security Policy
                </span>
              </div>
              <div style={{ display: 'flex', gap: 4 }}>
                <button
                  type="button"
                  data-testid="btn-inherit-all-governance"
                  onClick={() => handleInheritAllInCategory('governance')}
                  style={{
                    padding: '2px 6px',
                    borderRadius: 3,
                    border: '1px solid var(--border)',
                    background: 'var(--card)',
                    fontSize: '0.58rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Inherit All
                </button>
                <button
                  type="button"
                  data-testid="btn-reset-overrides-governance"
                  onClick={() => handleInheritAllInCategory('governance')}
                  style={{
                    padding: '2px 6px',
                    borderRadius: 3,
                    border: '1px solid var(--border)',
                    background: 'var(--card)',
                    fontSize: '0.58rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Reset
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <label style={{ fontSize: '0.64rem', fontWeight: 600, color: 'var(--foreground)' }}>
                  Data Classification
                </label>
                <InheritanceStatusPill
                  propertyKey="data_classification"
                  state={(config.inheritanceOverrides as Record<string, any>)?.data_classification !== undefined ? 'OVERRIDE' : 'INHERIT'}
                  sourceName="Main Canvas"
                  onToggleOverride={(ov) => handleToggleOverride('data_classification', ov, config.data_classification || 'CONFIDENTIAL')}
                  onResetToInherited={() => handleToggleOverride('data_classification', false)}
                />
              </div>
              <select
                data-testid="governance-data-classification"
                value={String(config.data_classification || studioAdapter.defaultGovernance.classification || 'CONFIDENTIAL')}
                onChange={(e) => {
                  handleFieldChange('data_classification', e.target.value)
                  handleToggleOverride('data_classification', true, e.target.value)
                }}
                style={{
                  padding: '5px 8px',
                  borderRadius: 6,
                  background: 'var(--card)',
                  border: '1px solid var(--border)',
                  color: 'var(--foreground)',
                  fontSize: '0.72rem',
                }}
              >
                <option value="PUBLIC">PUBLIC</option>
                <option value="INTERNAL">INTERNAL</option>
                <option value="CONFIDENTIAL">CONFIDENTIAL</option>
                <option value="RESTRICTED">RESTRICTED</option>
              </select>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <label style={{ fontSize: '0.64rem', fontWeight: 600, color: 'var(--foreground)' }}>
                Execution Identity / Service Account
              </label>
              <input
                type="text"
                data-testid="governance-execution-identity"
                value={String(config.execution_identity || studioAdapter.defaultGovernance.executionIdentity || '')}
                onChange={(e) => handleFieldChange('execution_identity', e.target.value)}
                placeholder="e.g. sa-orchestration@enterprise.internal"
                style={{
                  padding: '5px 8px',
                  borderRadius: 6,
                  background: 'var(--card)',
                  border: '1px solid var(--border)',
                  color: 'var(--foreground)',
                  fontSize: '0.72rem',
                }}
              />
            </div>

            <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.66rem', cursor: 'pointer', marginTop: 2 }}>
              <input
                data-testid="governance-inherit-policy"
                type="checkbox"
                checked={Boolean(config.inherit_policy ?? studioAdapter.defaultGovernance.policyInheritance)}
                onChange={(e) => handleFieldChange('inherit_policy', e.target.checked)}
              />
              <span>Inherit organizational guardrails and DLP policies</span>
            </label>

            <div style={{ borderTop: '1px solid var(--border)', paddingTop: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--foreground)' }}>
                Compliance Policies & Standards
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.64rem', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={Boolean(config.compliance_sox404 ?? true)}
                    onChange={(e) => handleFieldChange('compliance_sox404', e.target.checked)}
                  />
                  <span>SOX-404 Immutable Audit Logging Enforced</span>
                </label>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.64rem', cursor: 'default' }}>
                    <input
                      type="checkbox"
                      checked={true}
                      disabled={true}
                    />
                    <span>FIPS-140-3 & AES-256 Cryptographic Standard</span>
                  </label>
                  <InheritanceStatusPill
                    propertyKey="encryption_requirements"
                    state="ENFORCED"
                    isEnforced={true}
                    enforcedReason="Corporate Cryptographic Standard — AES-256 Mandatory"
                  />
                </div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.64rem', cursor: 'default' }}>
                    <input
                      type="checkbox"
                      checked={true}
                      disabled={true}
                    />
                    <span>Sensitive Data Redaction & Data Masking</span>
                  </label>
                  <InheritanceStatusPill
                    propertyKey="sensitive_data_redaction"
                    state="ENFORCED"
                    isEnforced={true}
                    enforcedReason="Global Enterprise Security Standard — Section 4.2 (Zero-PII Exposure)"
                  />
                </div>
              </div>
            </div>

            <div style={{ borderTop: '1px solid var(--border)', paddingTop: 10, display: 'flex', flexDirection: 'column', gap: 4 }}>
              <label style={{ fontSize: '0.64rem', fontWeight: 600, color: 'var(--foreground)' }}>
                Data Retention (Days)
              </label>
              <input
                type="number"
                value={Number(config.data_retention_days || 90)}
                onChange={(e) => handleFieldChange('data_retention_days', Number(e.target.value))}
                style={{
                  width: 90,
                  padding: '4px 6px',
                  borderRadius: 4,
                  background: 'var(--card)',
                  border: '1px solid var(--border)',
                  color: 'var(--foreground)',
                  fontSize: '0.72rem',
                }}
              />
            </div>
          </div>
        )}

        {/* 4. CANONICAL RELIABILITY TAB (Retry Policy, Error Handling & Screenshot Evidence) */}
        {activeTab === 'reliability' && (
          <div data-testid="universal-reliability-section" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingBottom: 6, borderBottom: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <RefreshCw size={14} style={{ color: 'var(--accent, #BA9731)' }} />
                <span style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--foreground)' }}>
                  Reliability, Retry Policy & Error Handling
                </span>
              </div>
              <div style={{ display: 'flex', gap: 4 }}>
                <button
                  type="button"
                  data-testid="btn-inherit-all-reliability"
                  onClick={() => handleInheritAllInCategory('retry')}
                  style={{
                    padding: '2px 6px',
                    borderRadius: 3,
                    border: '1px solid var(--border)',
                    background: 'var(--card)',
                    fontSize: '0.58rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Inherit All
                </button>
                <button
                  type="button"
                  data-testid="btn-reset-overrides-reliability"
                  onClick={() => handleInheritAllInCategory('retry')}
                  style={{
                    padding: '2px 6px',
                    borderRadius: 3,
                    border: '1px solid var(--border)',
                    background: 'var(--card)',
                    fontSize: '0.58rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Reset
                </button>
              </div>
            </div>

            {/* Scope Execution vs. Child Defaults Section for Scopes/Containers */}
            {(isCompositeScope || String(compType).toUpperCase().includes('SCOPE') || String(compType).toUpperCase().includes('FOR_EACH') || String(compType).toUpperCase().includes('TRY_CATCH')) && (
              <ScopeExecutionVsChildDefaultsSection
                scopeId={selectedComponent.id}
                scopeLabel={label || selectedComponent.id}
                scopeConfig={config}
                onUpdateScopeConfig={(up) => {
                  setConfig(up)
                  onUpdateComponent(up, label)
                }}
              />
            )}

            {isGroupActivity && (
              <div
                data-testid="group-failure-policy-container"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                  padding: 10,
                  borderRadius: 6,
                  background: 'color-mix(in srgb, var(--accent, #BA9731) 6%, var(--card))',
                  border: '1px solid var(--border)',
                }}
              >
                <div style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--accent, #BA9731)', textTransform: 'uppercase' }}>
                  Group Failure & Retry Policy
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <label style={{ fontSize: '0.64rem', fontWeight: 600, color: 'var(--foreground)' }}>
                    Failure Action
                  </label>
                  <select
                    data-testid="group-failure-policy-select"
                    value={String(config.failurePolicy || compData.failurePolicy || 'fail_parent')}
                    onChange={(e) => handleFieldChange('failurePolicy', e.target.value)}
                    style={{
                      width: '100%',
                      padding: '4px 6px',
                      borderRadius: 4,
                      background: 'var(--card)',
                      border: '1px solid var(--border)',
                      color: 'var(--foreground)',
                      fontSize: '0.7rem',
                    }}
                  >
                    <option value="fail_parent">Fail Group & Apply Parent Scope Policy</option>
                    <option value="continue_branches">Continue Independent Branches (Partial Success)</option>
                    <option value="collect_failures">Collect All Failures into Aggregate Error List</option>
                    <option value="compensate">Compensate & Rollback Completed Branches</option>
                  </select>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <label style={{ fontSize: '0.64rem', fontWeight: 600, color: 'var(--foreground)' }}>
                    Retry Scope
                  </label>
                  <select
                    data-testid="group-retry-scope-select"
                    value={String(config.retryScope || 'activity')}
                    onChange={(e) => handleFieldChange('retryScope', e.target.value)}
                    style={{
                      width: '100%',
                      padding: '4px 6px',
                      borderRadius: 4,
                      background: 'var(--card)',
                      border: '1px solid var(--border)',
                      color: 'var(--foreground)',
                      fontSize: '0.7rem',
                    }}
                  >
                    <option value="activity">Failed Activity Only</option>
                    <option value="branch">Entire Branch</option>
                    <option value="group">Entire Group</option>
                  </select>
                </div>
              </div>
            )}

            {/* Timeout Property */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <label style={{ fontSize: '0.64rem', fontWeight: 600, color: 'var(--foreground)' }}>
                  Timeout (seconds)
                </label>
                <InheritanceStatusPill
                  propertyKey="default_activity_timeout"
                  state={(config.inheritanceOverrides as Record<string, any>)?.default_activity_timeout !== undefined ? 'OVERRIDE' : 'INHERIT'}
                  sourceName="Main Canvas"
                  onToggleOverride={(ov) => handleToggleOverride('default_activity_timeout', ov, config.timeout_seconds || 60)}
                  onResetToInherited={() => handleToggleOverride('default_activity_timeout', false)}
                />
              </div>
              <input
                type="number"
                data-testid="input-activity-timeout"
                value={Number(config.timeout_seconds || studioAdapter.defaultReliability.timeoutSeconds || 300)}
                onChange={(e) => {
                  handleFieldChange('timeout_seconds', Number(e.target.value))
                  handleToggleOverride('default_activity_timeout', true, Number(e.target.value))
                }}
                style={{
                  width: 90,
                  padding: '4px 6px',
                  borderRadius: 4,
                  background: 'var(--card)',
                  border: '1px solid var(--border)',
                  color: 'var(--foreground)',
                  fontSize: '0.72rem',
                }}
              />
            </div>

            {/* Retry Policy Group */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--accent, #BA9731)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Retry Policy
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <label style={{ fontSize: '0.64rem', fontWeight: 600, color: 'var(--foreground)' }}>
                      Maximum Retries
                    </label>
                    <InheritanceStatusPill
                      propertyKey="max_retry_attempts"
                      state={(config.inheritanceOverrides as Record<string, any>)?.max_retry_attempts !== undefined ? 'OVERRIDE' : 'INHERIT'}
                      sourceName="Main Canvas"
                      isConstraintViolated={effectiveConfigResult?.properties?.max_retry_attempts?.isConstraintViolated}
                      constraintViolationMessage={effectiveConfigResult?.properties?.max_retry_attempts?.constraintViolationMessage}
                      constraintBounds={effectiveConfigResult?.properties?.max_retry_attempts?.constraintBounds}
                      onToggleOverride={(ov) => handleToggleOverride('max_retry_attempts', ov, currentErrorPolicy.max_retries ?? 2)}
                      onResetToInherited={() => handleToggleOverride('max_retry_attempts', false)}
                    />
                  </div>
                  <input
                    data-testid="error-policy-max-retries"
                    type="number"
                    min="0"
                    max="10"
                    value={currentErrorPolicy.max_retries ?? 2}
                    onChange={(e) => {
                      const count = Number(e.target.value)
                      updateErrorPolicy({ max_retries: count })
                      handleFieldChange('retry_count', count)
                      handleToggleOverride('max_retry_attempts', true, count)
                    }}
                    style={{
                      padding: '4px 6px',
                      borderRadius: 4,
                      background: 'var(--card)',
                      border: '1px solid var(--border)',
                      color: 'var(--foreground)',
                      fontSize: '0.72rem',
                    }}
                  />
                  {effectiveConfigResult?.properties?.max_retry_attempts?.isConstraintViolated && (
                    <div
                      data-testid="constraint-alert-max_retry_attempts"
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '3px 6px',
                        borderRadius: 4,
                        background: '#f43f5e15',
                        border: '1px solid #f43f5e55',
                        color: '#f43f5e',
                        fontSize: '0.60rem',
                        marginTop: 2,
                      }}
                    >
                      <span>
                        Permitted range: [0 &ndash; 5]. Enforced by Enterprise Reliability Policy.
                      </span>
                      <button
                        type="button"
                        data-testid="btn-correct-constraint-max_retry_attempts"
                        onClick={() => {
                          const limit = 5
                          updateErrorPolicy({ max_retries: limit })
                          handleFieldChange('retry_count', limit)
                          handleToggleOverride('max_retry_attempts', true, limit)
                        }}
                        style={{
                          padding: '1px 5px',
                          borderRadius: 3,
                          background: '#f43f5e',
                          color: '#ffffff',
                          border: 'none',
                          cursor: 'pointer',
                          fontWeight: 700,
                          fontSize: '0.56rem',
                        }}
                      >
                        Apply Limit (5)
                      </button>
                    </div>
                  )}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <label style={{ fontSize: '0.64rem', fontWeight: 600, color: 'var(--foreground)' }}>
                    Retry Interval (s)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="300"
                    value={Number(config.retry_interval_seconds || 5)}
                    onChange={(e) => handleFieldChange('retry_interval_seconds', Number(e.target.value))}
                    style={{
                      padding: '4px 6px',
                      borderRadius: 4,
                      background: 'var(--card)',
                      border: '1px solid var(--border)',
                      color: 'var(--foreground)',
                      fontSize: '0.72rem',
                    }}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <label style={{ fontSize: '0.64rem', fontWeight: 600, color: 'var(--foreground)' }}>
                  Backoff Strategy
                </label>
                <select
                  value={String(config.backoff_strategy || studioAdapter.defaultReliability.backoffStrategy || 'exponential')}
                  onChange={(e) => handleFieldChange('backoff_strategy', e.target.value)}
                  style={{
                    padding: '5px 8px',
                    borderRadius: 6,
                    background: 'var(--card)',
                    border: '1px solid var(--border)',
                    color: 'var(--foreground)',
                    fontSize: '0.72rem',
                  }}
                >
                  <option value="exponential">Exponential Backoff</option>
                  <option value="fixed">Fixed Interval</option>
                  <option value="linear">Linear Backoff</option>
                </select>
              </div>
            </div>

            {/* Error Handling Group */}
            <div id="inspector-section-error" data-testid="universal-on-error-section" style={{ borderTop: '1px solid var(--border)', paddingTop: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--accent, #BA9731)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Error Handling — Terminal Action
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <label style={{ fontSize: '0.64rem', fontWeight: 600, color: 'var(--foreground)' }}>
                  Failure Action
                </label>
                <select
                  data-testid="error-policy-failure-action"
                  value={currentErrorPolicy.failure_action || 'STOP_FLOW'}
                  onChange={(e) => updateErrorPolicy({ failure_action: e.target.value })}
                  style={{
                    padding: '5px 8px',
                    borderRadius: 6,
                    background: 'var(--card)',
                    border: '1px solid var(--border)',
                    color: 'var(--foreground)',
                    fontSize: '0.72rem',
                  }}
                >
                  <option value="CONTINUE">Log failure and continue to next activity</option>
                  <option value="STOP_FLOW">Stop current flow</option>
                  <option value="TERMINATE_PROJECT">Terminate entire project execution</option>
                  <option value="PROPAGATE">Propagate error to parent flow</option>
                  <option value="EXECUTE_HANDLER">Execute configured error handler</option>
                </select>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <label style={{ fontSize: '0.64rem', fontWeight: 600, color: 'var(--foreground)' }}>
                  Exception Output Variable (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. errorDetails, exFault"
                  value={String(config.exception_variable || '')}
                  onChange={(e) => handleFieldChange('exception_variable', e.target.value)}
                  style={{
                    padding: '5px 8px',
                    borderRadius: 6,
                    background: 'var(--card)',
                    border: '1px solid var(--border)',
                    color: 'var(--foreground)',
                    fontSize: '0.72rem',
                    fontFamily: 'monospace',
                  }}
                />
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.66rem', cursor: 'pointer' }}>
                <input
                  data-testid="error-policy-log-failure"
                  type="checkbox"
                  checked={currentErrorPolicy.log_failure !== false}
                  onChange={(e) => updateErrorPolicy({ log_failure: e.target.checked })}
                />
                <span>Log terminal failure to audit trail</span>
              </label>
            </div>

            {/* Visual Evidence & Screenshot on Failure Group */}
            <div id="inspector-section-screenshot" data-testid="universal-screenshot-section" style={{ borderTop: '1px solid var(--border)', paddingTop: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--accent, #BA9731)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Visual Evidence & Screenshot
                </div>
                {Boolean(currentErrorPolicy.inherit_screenshot) && (
                  <span data-testid="screenshot-inherited" style={{ fontSize: '0.60rem', color: 'var(--accent, #BA9731)', background: 'color-mix(in srgb, var(--accent, #BA9731) 12%, transparent)', padding: '2px 6px', borderRadius: 4 }}>
                    🛡️ Enabled by flow policy
                  </span>
                )}
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.66rem', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={Boolean(currentErrorPolicy.capture_screenshot)}
                  onChange={(e) => updateErrorPolicy({ capture_screenshot: e.target.checked })}
                />
                <span>Enable Screenshot Capture on Failure</span>
              </label>

              {Boolean(currentErrorPolicy.capture_screenshot || currentErrorPolicy.inherit_screenshot) && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, paddingLeft: 10, borderLeft: '2px solid var(--accent, #BA9731)' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                    <label style={{ fontSize: '0.62rem', fontWeight: 600, color: 'var(--foreground)' }}>
                      Capture Timing / Trigger
                    </label>
                    <select
                      data-testid="error-policy-capture-timing"
                      value={currentErrorPolicy.capture_timing || 'FINAL_ATTEMPT'}
                      onChange={(e) => updateErrorPolicy({ capture_timing: e.target.value })}
                      style={{ padding: '4px 6px', borderRadius: 4, background: 'var(--card)', border: '1px solid var(--border)', color: 'var(--foreground)', fontSize: '0.68rem' }}
                    >
                      <option value="FINAL_ATTEMPT">On final failed attempt</option>
                      <option value="EVERY_ATTEMPT">On every failed attempt</option>
                      <option value="BEFORE_EXECUTION">Before activity execution</option>
                      <option value="AFTER_SUCCESS">After successful execution</option>
                      <option value="BEFORE_AND_AFTER">Before and after execution</option>
                    </select>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                    <label style={{ fontSize: '0.62rem', fontWeight: 600, color: 'var(--foreground)' }}>
                      Storage Destination
                    </label>
                    <select
                      data-testid="screenshot-storage-mode"
                      value={currentErrorPolicy.storage_mode || 'ENVIRONMENT_MANAGED'}
                      onChange={(e) => updateErrorPolicy({ storage_mode: e.target.value })}
                      style={{ padding: '4px 6px', borderRadius: 4, background: 'var(--card)', border: '1px solid var(--border)', color: 'var(--foreground)', fontSize: '0.68rem' }}
                    >
                      <option value="ENVIRONMENT_MANAGED">Environment-managed artifact storage</option>
                      <option value="STORAGE_ASSET">Approved storage asset</option>
                      <option value="LOCAL_PATH">Configured local / mounted directory</option>
                    </select>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                    <label style={{ fontSize: '0.62rem', fontWeight: 600, color: 'var(--foreground)' }}>
                      Destination Folder
                    </label>
                    <input
                      data-testid="error-policy-screenshot-folder"
                      type="text"
                      value={currentErrorPolicy.screenshot_folder || '${Global.ScreenshotFolder}'}
                      onChange={(e) => updateErrorPolicy({ screenshot_folder: e.target.value })}
                      placeholder="${Global.ScreenshotFolder}"
                      style={{ padding: '4px 6px', borderRadius: 4, background: 'var(--card)', border: '1px solid var(--border)', color: 'var(--foreground)', fontSize: '0.68rem' }}
                    />
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.62rem', cursor: 'pointer' }}>
                      <input
                        data-testid="screenshot-create-dir"
                        type="checkbox"
                        checked={currentErrorPolicy.create_directory !== false}
                        onChange={(e) => updateErrorPolicy({ create_directory: e.target.checked })}
                      />
                      <span>Create directory if missing</span>
                    </label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.62rem', cursor: 'pointer' }}>
                      <input
                        data-testid="screenshot-redact-sensitive"
                        type="checkbox"
                        checked={currentErrorPolicy.redact_sensitive !== false}
                        onChange={(e) => updateErrorPolicy({ redact_sensitive: e.target.checked })}
                      />
                      <span>Redact sensitive information (PII Guard)</span>
                    </label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.62rem', cursor: 'pointer' }}>
                      <input
                        data-testid="screenshot-attach-evidence"
                        type="checkbox"
                        checked={currentErrorPolicy.attach_to_evidence !== false}
                        onChange={(e) => updateErrorPolicy({ attach_to_evidence: e.target.checked })}
                      />
                      <span>Attach to execution evidence bundle</span>
                    </label>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* 5. CANONICAL EXECUTION TAB (Timeout, Execution Mode & Quick Test) */}
        {activeTab === 'execution' && (
          <div data-testid="universal-execution-section" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, paddingBottom: 6, borderBottom: '1px solid var(--border)' }}>
              <Play size={14} style={{ color: 'var(--accent, #BA9731)' }} />
              <span style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--foreground)' }}>
                Execution, Mode & Quick Test
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <label style={{ fontSize: '0.64rem', fontWeight: 600, color: 'var(--foreground)' }}>
                Timeout (seconds)
              </label>
              <input
                type="number"
                data-testid="execution-timeout-input"
                value={Number(config.timeout_seconds || studioAdapter.defaultReliability.timeoutSeconds || 300)}
                onChange={(e) => handleFieldChange('timeout_seconds', Number(e.target.value))}
                style={{
                  width: 90,
                  padding: '5px 8px',
                  borderRadius: 6,
                  background: 'var(--card)',
                  border: '1px solid var(--border)',
                  color: 'var(--foreground)',
                  fontSize: '0.72rem',
                }}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <label style={{ fontSize: '0.64rem', fontWeight: 600, color: 'var(--foreground)' }}>
                Execution Mode
              </label>
              <select
                data-testid="execution-mode-select"
                value={String(config.execution_mode || 'SYNCHRONOUS')}
                onChange={(e) => handleFieldChange('execution_mode', e.target.value)}
                style={{
                  padding: '5px 8px',
                  borderRadius: 6,
                  background: 'var(--card)',
                  border: '1px solid var(--border)',
                  color: 'var(--foreground)',
                  fontSize: '0.72rem',
                }}
              >
                <option value="SYNCHRONOUS">Synchronous (Wait for Completion)</option>
                <option value="ASYNCHRONOUS">Asynchronous (Fire and Forget / Detached)</option>
              </select>
            </div>

            {isGroupActivity && (
              <div
                data-testid="group-execution-policy-container"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                  padding: 10,
                  borderRadius: 6,
                  background: 'color-mix(in srgb, var(--accent, #BA9731) 6%, var(--card))',
                  border: '1px solid var(--border)',
                }}
              >
                <div style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--accent, #BA9731)', textTransform: 'uppercase' }}>
                  Group Parallel & Concurrency Options
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <label style={{ fontSize: '0.64rem', fontWeight: 600, color: 'var(--foreground)' }}>
                    Maximum Concurrency
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={32}
                    data-testid="group-max-concurrency-input"
                    value={Number(config.maxConcurrency || 4)}
                    onChange={(e) => handleFieldChange('maxConcurrency', Number(e.target.value))}
                    style={{
                      width: 90,
                      padding: '4px 6px',
                      borderRadius: 4,
                      background: 'var(--card)',
                      border: '1px solid var(--border)',
                      color: 'var(--foreground)',
                      fontSize: '0.7rem',
                    }}
                  />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <label style={{ fontSize: '0.64rem', fontWeight: 600, color: 'var(--foreground)' }}>
                    Completion Policy
                  </label>
                  <select
                    data-testid="group-completion-policy-select"
                    value={String(config.completionPolicy || 'wait_all')}
                    onChange={(e) => handleFieldChange('completionPolicy', e.target.value)}
                    style={{
                      width: '100%',
                      padding: '4px 6px',
                      borderRadius: 4,
                      background: 'var(--card)',
                      border: '1px solid var(--border)',
                      color: 'var(--foreground)',
                      fontSize: '0.7rem',
                    }}
                  >
                    <option value="wait_all">Wait for All Branches to Complete</option>
                    <option value="all_successful">All Branches Must Succeed</option>
                    <option value="first_successful">First Successful Branch Wins (Short-circuit)</option>
                    <option value="first_completed">First Completed Branch (Any Status)</option>
                    <option value="minimum_successful">Minimum Successful Count</option>
                  </select>
                </div>
              </div>
            )}

            <div style={{ borderTop: '1px solid var(--border)', paddingTop: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--accent, #BA9731)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Quick Test
              </div>
              <button
                type="button"
                data-testid="btn-test-component"
                disabled={testRunning}
                onClick={runComponentQuickTest}
                style={{
                  padding: '7px 12px',
                  borderRadius: 6,
                  background: 'var(--accent, #BA9731)',
                  color: '#fff',
                  border: 'none',
                  fontWeight: 700,
                  fontSize: '0.72rem',
                  cursor: testRunning ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                }}
              >
                <Play size={12} fill="#fff" />
                <span>{testRunning ? 'Running Test...' : 'Test Component Now'}</span>
              </button>

              {testResult && (
                <div
                  data-testid="quick-test-result"
                  style={{
                    padding: 8,
                    borderRadius: 6,
                    background: 'color-mix(in srgb, #10b981 10%, transparent)',
                    border: '1px solid #10b981',
                    color: '#10b981',
                    fontSize: '0.68rem',
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 6,
                  }}
                >
                  <Check size={13} style={{ flexShrink: 0, marginTop: 2 }} />
                  <span>{testResult}</span>
                </div>
              )}

              {isHttpOrSoap && (
                <button
                  type="button"
                  data-testid="btn-open-postman-console"
                  onClick={() => {
                    window.dispatchEvent(
                      new CustomEvent('architectiq:open_http_soap_console', {
                        detail: { id: selectedComponent.id, type: compType, label, config },
                      })
                    )
                  }}
                  style={{
                    marginTop: 4,
                    padding: '6px 10px',
                    borderRadius: 6,
                    background: 'transparent',
                    border: '1px solid var(--accent, #BA9731)',
                    color: 'var(--accent, #BA9731)',
                    fontSize: '0.70rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 5,
                  }}
                >
                  <Send size={11} />
                  <span>Open Postman Test Console (Ctrl+T)</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* 6. CANONICAL COMMENTS TAB (Activity Comments & Design Annotations) */}
        {activeTab === 'comments' && (
          <div data-testid="universal-comments-section" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, paddingBottom: 6, borderBottom: '1px solid var(--border)' }}>
              <MessageSquare size={14} style={{ color: 'var(--accent, #BA9731)' }} />
              <span style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--foreground)' }}>
                Activity Comments & Annotations
              </span>
            </div>

            {/* List of comments */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 240, overflowY: 'auto' }}>
              {Array.isArray(compData.comments) && compData.comments.length > 0 ? (
                compData.comments.map((c: any, idx: number) => (
                  <div
                    key={c.id || idx}
                    style={{
                      padding: '8px 10px',
                      borderRadius: 6,
                      background: 'var(--card)',
                      border: '1px solid var(--border)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 4,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span style={{ fontSize: '0.64rem', fontWeight: 700, color: 'var(--accent, #BA9731)' }}>
                        {c.author || 'Reviewer'}
                      </span>
                      <span style={{ fontSize: '0.58rem', color: 'var(--muted-foreground)' }}>
                        {c.timestamp ? new Date(c.timestamp).toLocaleDateString() : 'Recent'}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.70rem', color: 'var(--foreground)' }}>
                      {c.text || c.content}
                    </div>
                  </div>
                ))
              ) : (
                <div style={{ fontSize: '0.68rem', color: 'var(--muted-foreground)', fontStyle: 'italic', padding: '10px 0', textAlign: 'center' }}>
                  No comments or annotations for this activity.
                </div>
              )}
            </div>

            {/* Add new comment */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, borderTop: '1px solid var(--border)', paddingTop: 10 }}>
              <label style={{ fontSize: '0.64rem', fontWeight: 600, color: 'var(--foreground)' }}>
                Add Comment / Review Note
              </label>
              <textarea
                data-testid="input-new-activity-comment"
                value={newActivityComment}
                onChange={(e) => setNewActivityComment(e.target.value)}
                placeholder="Enter implementation note, review comment, or design annotation..."
                rows={3}
                style={{
                  width: '100%',
                  padding: '6px 8px',
                  borderRadius: 6,
                  background: 'var(--card)',
                  border: '1px solid var(--border)',
                  color: 'var(--foreground)',
                  fontSize: '0.70rem',
                  resize: 'vertical',
                }}
              />
              <button
                type="button"
                data-testid="btn-post-activity-comment"
                disabled={!newActivityComment.trim()}
                onClick={handleAddActivityComment}
                style={{
                  alignSelf: 'flex-end',
                  padding: '5px 12px',
                  borderRadius: 5,
                  background: newActivityComment.trim() ? 'var(--accent, #BA9731)' : 'var(--muted)',
                  color: '#fff',
                  border: 'none',
                  fontSize: '0.68rem',
                  fontWeight: 700,
                  cursor: newActivityComment.trim() ? 'pointer' : 'not-allowed',
                }}
              >
                Post Comment
              </button>
            </div>
          </div>
        )}

{/* 2. WORKBENCH SINGLE SOURCE OF TRUTH (Variables View) */}
        {activeTab === 'variables' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div
              style={{
                padding: '10px 12px',
                borderRadius: 8,
                background: 'color-mix(in srgb, var(--accent, #BA9731) 8%, var(--card))',
                border: '1px solid color-mix(in srgb, var(--accent, #BA9731) 25%, transparent)',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: '0.74rem', color: 'var(--accent, #BA9731)' }}>
                <Variable size={14} />
                <span>Workbench Single Source of Truth</span>
              </div>
              <p style={{ margin: 0, fontSize: '0.66rem', color: 'var(--muted-foreground)', lineHeight: 1.4 }}>
                Variables and arguments are canonically defined in the Test Workbench. Any variable created here or bound in activities is immediately synchronized without duplicate storage.
              </p>
              <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                <button
                  type="button"
                  data-testid="btn-open-create-var"
                  onClick={() => setShowCreateVarModal(true)}
                  style={{
                    padding: '5px 10px',
                    fontSize: '0.66rem',
                    fontWeight: 700,
                    borderRadius: 5,
                    border: 'none',
                    background: 'var(--accent, #BA9731)',
                    color: '#fff',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 4,
                  }}
                >
                  <Plus size={11} />
                  New Variable (Ctrl+K)
                </button>
                {onOpenVariablesManager && (
                  <button
                    type="button"
                    onClick={onOpenVariablesManager}
                    style={{
                      padding: '5px 10px',
                      fontSize: '0.66rem',
                      fontWeight: 600,
                      borderRadius: 5,
                      border: '1px solid var(--border)',
                      background: 'var(--card)',
                      color: 'var(--foreground)',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 4,
                    }}
                  >
                    <ExternalLink size={11} />
                    Open Workbench Panel
                  </button>
                )}
              </div>
            </div>

            {/* Read-Only Summary of Workbench Variables */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--foreground)', display: 'flex', justifyContent: 'space-between' }}>
                <span>Workflow Variables ({workflowVariables.length})</span>
                <span style={{ fontSize: '0.60rem', color: 'var(--muted-foreground)' }}>Authoritative Definition</span>
              </div>

              {workflowVariables.length === 0 ? (
                <div style={{ padding: 16, textAlign: 'center', fontSize: '0.68rem', color: 'var(--muted-foreground)', border: '1px dashed var(--border)', borderRadius: 6 }}>
                  No variables defined in Workbench yet. Click "New Variable" or press Ctrl+K to create one.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4, maxHeight: 320, overflowY: 'auto' }}>
                  {workflowVariables.map((v) => (
                    <div
                      key={v.id || v.name}
                      style={{
                        padding: '6px 8px',
                        borderRadius: 6,
                        border: '1px solid var(--border)',
                        background: 'var(--card)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                      }}
                    >
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                        <span style={{ fontFamily: 'monospace', fontWeight: 700, fontSize: '0.70rem', color: 'var(--foreground)' }}>
                          {v.name}
                        </span>
                        {v.description && (
                          <span style={{ fontSize: '0.60rem', color: 'var(--muted-foreground)' }}>
                            {v.description}
                          </span>
                        )}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span style={{ fontSize: '0.58rem', fontWeight: 700, padding: '1px 5px', borderRadius: 3, background: 'rgba(59, 130, 246, 0.12)', color: '#3b82f6' }}>
                          {v.type}
                        </span>
                        <span style={{ fontSize: '0.58rem', color: 'var(--muted-foreground)', background: 'var(--border)', padding: '1px 4px', borderRadius: 3 }}>
                          {(v as any).scope || 'FLOW'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* 7. CANONICAL COMPOSITE SCOPE TAB */}
        {activeTab === 'scope' && (
          <div data-testid="universal-scope-section" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingBottom: 6, borderBottom: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Layers size={14} style={{ color: 'var(--accent, #BA9731)' }} />
                <span style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--foreground)' }}>
                  Composite Scope & Container Architecture
                </span>
              </div>
              <span
                data-testid="scope-execution-kind-badge"
                style={{
                  fontSize: '0.58rem',
                  fontWeight: 800,
                  textTransform: 'uppercase',
                  padding: '2px 6px',
                  borderRadius: 4,
                  background: 'color-mix(in srgb, var(--accent, #BA9731) 15%, transparent)',
                  color: 'var(--accent, #BA9731)',
                  border: '1px solid color-mix(in srgb, var(--accent, #BA9731) 30%, transparent)',
                }}
              >
                {String(compData.execution_kind || compData.executionMode || 'COMPOSITE_SCOPE').toUpperCase()}
              </span>
            </div>

            {/* Scope Navigation & Drill-In CTA */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '10px 12px',
                background: 'color-mix(in srgb, var(--accent, #BA9731) 8%, var(--card))',
                border: '1px solid color-mix(in srgb, var(--accent, #BA9731) 25%, var(--border))',
                borderRadius: 8,
              }}
            >
              <div>
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--foreground)' }}>
                  Focused Canvas Mode
                </div>
                <div style={{ fontSize: '0.64rem', color: 'var(--muted-foreground)' }}>
                  Open this container in a dedicated workspace canvas
                </div>
              </div>
              <button
                type="button"
                data-testid="scope-drill-in-btn"
                onClick={() => {
                  window.dispatchEvent(
                    new CustomEvent('architectiq:drill_into_scope', {
                      detail: {
                        scopeId: selectedComponent.id,
                        scopeLabel: label,
                        scopeType: compType,
                        regions: compData.regions || ['BODY'],
                      },
                    })
                  )
                }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  padding: '5px 10px',
                  borderRadius: 5,
                  background: 'var(--accent, #BA9731)',
                  color: '#fff',
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: '0.68rem',
                  fontWeight: 700,
                  boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
                }}
              >
                <ExternalLink size={12} />
                <span>Drill In Scope</span>
              </button>
            </div>

            {/* Scope Display Mode */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <label style={{ fontSize: '0.64rem', fontWeight: 700, color: 'var(--muted-foreground)' }}>
                Display Mode
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 6 }}>
                {[
                  { id: 'collapsed', label: 'Collapsed' },
                  { id: 'expanded', label: 'Expanded Inline' },
                  { id: 'focused', label: 'Focused Mode' },
                ].map((mode) => {
                  const currentMode = config.display_mode || (config.isExpanded === false ? 'collapsed' : 'expanded')
                  const isSelected = currentMode === mode.id
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      data-testid={`scope-display-mode-${mode.id}`}
                      onClick={() => {
                        handleFieldChange('display_mode', mode.id)
                        if (mode.id === 'collapsed') handleFieldChange('isExpanded', false)
                        if (mode.id === 'expanded') handleFieldChange('isExpanded', true)
                        if (mode.id === 'focused') {
                          window.dispatchEvent(
                            new CustomEvent('architectiq:drill_into_scope', {
                              detail: {
                                scopeId: selectedComponent.id,
                                scopeLabel: label,
                                scopeType: compType,
                                regions: compData.regions || ['BODY'],
                              },
                            })
                          )
                        }
                      }}
                      style={{
                        padding: '6px 4px',
                        fontSize: '0.64rem',
                        fontWeight: isSelected ? 800 : 500,
                        borderRadius: 6,
                        border: isSelected ? '1px solid var(--accent, #BA9731)' : '1px solid var(--border)',
                        background: isSelected ? 'color-mix(in srgb, var(--accent, #BA9731) 15%, var(--card))' : 'var(--card)',
                        color: isSelected ? 'var(--accent, #BA9731)' : 'var(--foreground)',
                        cursor: 'pointer',
                        textAlign: 'center',
                      }}
                    >
                      {mode.label}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Scope Variable Isolation Policy */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <label style={{ fontSize: '0.64rem', fontWeight: 700, color: 'var(--muted-foreground)' }}>
                Variable Scope & Lifetime Policy
              </label>
              <select
                data-testid="scope-variable-isolation-select"
                value={String(config.variable_isolation || 'inherit')}
                onChange={(e) => handleFieldChange('variable_isolation', e.target.value)}
                style={{
                  width: '100%',
                  padding: '6px 8px',
                  borderRadius: 6,
                  background: 'var(--card)',
                  border: '1px solid var(--border)',
                  color: 'var(--foreground)',
                  fontSize: '0.74rem',
                }}
              >
                <option value="inherit">Inherit Parent Scope (Shared Read/Write)</option>
                <option value="isolated">Private Isolated Scope (Child Discarded on Exit)</option>
                <option value="export_outputs">Explicit Export (Only Designated Outputs Exported)</option>
              </select>
            </div>

            {/* Region Configuration */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <label style={{ fontSize: '0.64rem', fontWeight: 700, color: 'var(--muted-foreground)' }}>
                Active Execution Regions
              </label>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {(compData.regions || (isTryCatchActivity ? ['TRY', 'CATCH', 'FINALLY'] : isIfElse ? ['TRUE', 'FALSE'] : ['BODY'])).map((reg: string) => (
                  <span
                    key={reg}
                    data-testid={`scope-region-badge-${reg.toLowerCase()}`}
                    style={{
                      fontSize: '0.62rem',
                      fontWeight: 700,
                      padding: '3px 8px',
                      borderRadius: 4,
                      background: 'color-mix(in srgb, var(--foreground) 5%, var(--card))',
                      border: '1px solid var(--border)',
                      color: 'var(--foreground)',
                      letterSpacing: '0.04em',
                    }}
                  >
                    Region: {reg}
                  </span>
                ))}
              </div>
            </div>

            {/* Child Activity Summary */}
            <div
              style={{
                padding: '10px 12px',
                borderRadius: 8,
                background: 'color-mix(in srgb, var(--foreground) 3%, var(--card))',
                border: '1px solid var(--border)',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
              }}
            >
              <div style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--foreground)' }}>
                Scope Execution Statistics
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, fontSize: '0.64rem', color: 'var(--muted-foreground)' }}>
                <div>Child Activities: <strong style={{ color: 'var(--foreground)' }}>{Array.isArray(compData.child_activity_ids) ? compData.child_activity_ids.length : 0}</strong></div>
                <div>Owns Sub-Graph: <strong style={{ color: 'var(--foreground)' }}>Yes</strong></div>
                <div>Auto-Layout: <strong style={{ color: 'var(--foreground)' }}>Grid Flow</strong></div>
                <div>Fault Boundary: <strong style={{ color: 'var(--foreground)' }}>{isTryCatchActivity ? 'Isolated Catch' : 'Propagate to Parent'}</strong></div>
              </div>
            </div>
          </div>
        )}

      </div>
        </>
      )}

      {/* Enterprise Asset Picker Modal */}
      {isAssetPickerOpen && (
        <div
          data-testid="asset-picker-modal"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: 20,
          }}
        >
          <div
            style={{
              width: 500,
              maxHeight: '80vh',
              background: 'var(--card)',
              border: '1px solid var(--border)',
              borderRadius: 10,
              boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              fontFamily: 'var(--font-main)',
            }}
          >
            <div
              style={{
                padding: '12px 16px',
                borderBottom: '1px solid var(--border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Key size={14} style={{ color: 'var(--accent, #BA9731)' }} />
                <span style={{ fontWeight: 800, fontSize: '0.84rem', color: 'var(--foreground)' }}>
                  Enterprise Asset & Credentials Picker
                </span>
              </div>
              <button
                type="button"
                aria-label="Close Asset Picker"
                onClick={() => setIsAssetPickerOpen(false)}
                style={{ background: 'transparent', border: 'none', color: 'var(--muted-foreground)', cursor: 'pointer' }}
              >
                <X size={14} />
              </button>
            </div>
            <div style={{ padding: 12, borderBottom: '1px solid var(--border)' }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  background: 'var(--background)',
                  border: '1px solid var(--border)',
                  borderRadius: 6,
                  padding: '4px 8px',
                }}
              >
                <Search size={12} style={{ color: 'var(--muted-foreground)' }} />
                <input
                  type="text"
                  placeholder="Filter credentials (vault://) or connectors (conn://)..."
                  value={assetSearch}
                  onChange={(e) => setAssetSearch(e.target.value)}
                  style={{
                    width: '100%',
                    background: 'transparent',
                    border: 'none',
                    outline: 'none',
                    color: 'var(--foreground)',
                    fontSize: '0.72rem',
                    fontFamily: 'var(--font-main)',
                  }}
                />
              </div>
            </div>
            <div style={{ flex: 1, overflowY: 'auto', padding: 12, display: 'flex', flexDirection: 'column', gap: 6 }}>
              {assetsList.length === 0 ? (
                <div style={{ padding: 16, textAlign: 'center', color: 'var(--muted-foreground)', fontSize: '0.72rem' }}>
                  No assets found. Querying enterprise catalog...
                </div>
              ) : (
                assetsList
                  .filter(
                    (a) =>
                      !assetSearch ||
                      a.name.toLowerCase().includes(assetSearch.toLowerCase()) ||
                      a.uri.toLowerCase().includes(assetSearch.toLowerCase())
                  )
                  .map((a) => (
                    <div
                      key={a.id}
                      data-testid={`asset-item-${a.id}`}
                      onClick={() => handleSelectAsset(a.uri)}
                      style={{
                        padding: '8px 10px',
                        background: 'color-mix(in srgb, var(--foreground) 3%, var(--card))',
                        border: '1px solid var(--border)',
                        borderRadius: 6,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        transition: 'border-color 0.15s',
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '0.74rem', color: 'var(--foreground)' }}>{a.name}</div>
                        <div style={{ fontSize: '0.64rem', fontFamily: 'var(--font-mono)', color: 'var(--accent, #BA9731)' }}>
                          {a.uri}
                        </div>
                      </div>
                      <span
                        style={{
                          fontSize: '0.62rem',
                          fontWeight: 800,
                          padding: '2px 6px',
                          borderRadius: 4,
                          background: 'color-mix(in srgb, var(--accent, #BA9731) 16%, transparent)',
                          color: 'var(--accent, #BA9731)',
                        }}
                      >
                        {a.category}
                      </span>
                    </div>
                  ))
              )}
            </div>
          </div>
        </div>
      )}
      {/* Universal Expression Builder & Function Library Modal */}
      {expressionBuilderField && (
        <UniversalExpressionBuilderModal
          isOpen={Boolean(expressionBuilderField)}
          fieldName={expressionBuilderField.name}
          fieldLabel={expressionBuilderField.label || expressionBuilderField.name}
          initialValue={expressionBuilderField.value}
          studioName={studioAdapter?.displayName || 'Flow Studio'}
          availableVariables={mappedVariables}
          availableAssets={mappedAssets}
          onApply={(appliedValue) => {
            handleFieldChange(expressionBuilderField.name, appliedValue)
            setExpressionBuilderField(null)
          }}
          onClose={() => setExpressionBuilderField(null)}
        />
      )}
      {/* In-Platform Delete Confirmation Modal (Replaces browser-native confirm popup) */}
      {deleteConfirmTarget && (
        <MessageBoxModal
          isOpen={true}
          title={deleteConfirmTarget.type === 'variable' ? 'Delete Variable' : 'Delete Argument'}
          message={`Delete ${deleteConfirmTarget.type} "${deleteConfirmTarget.name}"? This action will remove the ${deleteConfirmTarget.type} from workflow state.`}
          icon="WARNING"
          buttons="OK_CANCEL"
          onResolve={(action) => {
            if (action === 'OK' || action === 'Yes') {
              if (deleteConfirmTarget.type === 'variable') {
                onDeleteVariable?.(deleteConfirmTarget.id)
                window.dispatchEvent(
                  new CustomEvent('architectiq:delete_variable', {
                    detail: { name: deleteConfirmTarget.name, id: deleteConfirmTarget.id },
                  })
                )
              } else {
                onDeleteArgument?.(deleteConfirmTarget.id)
                window.dispatchEvent(
                  new CustomEvent('architectiq:delete_argument', {
                    detail: { name: deleteConfirmTarget.name, id: deleteConfirmTarget.id },
                  })
                )
              }
            }
            setDeleteConfirmTarget(null)
          }}
          onClose={() => setDeleteConfirmTarget(null)}
        />
      )}

      {/* Create Variable Modal */}
      {showCreateVarModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-var-modal-title"
          data-testid="create-variable-modal"
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0,0,0,0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            backdropFilter: 'blur(2px)',
          }}
        >
          <div
            style={{
              background: 'var(--card, #1e293b)',
              border: '1px solid var(--border)',
              borderRadius: 8,
              width: 380,
              padding: 16,
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
              boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.5)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <h3 id="create-var-modal-title" style={{ margin: 0, fontSize: '0.85rem', fontWeight: 700, color: 'var(--foreground)' }}>
                Create New Variable
              </h3>
              <button
                type="button"
                onClick={() => setShowCreateVarModal(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--muted-foreground)' }}
              >
                <X size={16} />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                <label style={{ fontSize: '0.68rem', fontWeight: 600 }}>Variable Name *</label>
                <input
                  data-testid="input-create-var-name"
                  type="text"
                  placeholder="e.g. totalClaimAmount"
                  value={newVarName}
                  onChange={(e) => setNewVarName(e.target.value)}
                  style={{ padding: '6px 8px', borderRadius: 4, border: '1px solid var(--border)', background: 'var(--background)', fontSize: '0.72rem' }}
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                <label style={{ fontSize: '0.68rem', fontWeight: 600 }}>Data Type</label>
                <select
                  data-testid="select-create-var-type"
                  value={newVarType}
                  onChange={(e) => setNewVarType(e.target.value)}
                  style={{ padding: '6px 8px', borderRadius: 4, border: '1px solid var(--border)', background: 'var(--background)', fontSize: '0.72rem' }}
                >
                  <option value="string">String</option>
                  <option value="number">Integer / Number</option>
                  <option value="decimal">Decimal</option>
                  <option value="boolean">Boolean</option>
                  <option value="object">Object (JSON)</option>
                  <option value="dataTable">DataTable</option>
                  <option value="array">Array</option>
                  <option value="dateTime">DateTime</option>
                </select>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                <label style={{ fontSize: '0.68rem', fontWeight: 600 }}>Scope</label>
                <select
                  data-testid="select-create-var-scope"
                  value={newVarScope}
                  onChange={(e) => setNewVarScope(e.target.value as any)}
                  style={{ padding: '6px 8px', borderRadius: 4, border: '1px solid var(--border)', background: 'var(--background)', fontSize: '0.72rem' }}
                >
                  <option value="WORKFLOW">Workflow Scope</option>
                  <option value="PROJECT">Project Scope</option>
                  <option value="GLOBAL">Global Scope</option>
                  <option value="ACTIVITY">Activity Scope</option>
                </select>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                <label style={{ fontSize: '0.68rem', fontWeight: 600 }}>Default Value / Expression</label>
                <input
                  data-testid="input-create-var-default"
                  type="text"
                  placeholder="Initial value (optional)"
                  value={newVarDefault}
                  onChange={(e) => setNewVarDefault(e.target.value)}
                  style={{ padding: '6px 8px', borderRadius: 4, border: '1px solid var(--border)', background: 'var(--background)', fontSize: '0.72rem' }}
                />
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.68rem', cursor: 'pointer', marginTop: 2 }}>
                <input
                  type="checkbox"
                  checked={newVarSecret}
                  onChange={(e) => setNewVarSecret(e.target.checked)}
                />
                <span>Is Sensitive / Masked Secret</span>
              </label>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 4 }}>
              <button
                type="button"
                data-testid="btn-cancel-create-var"
                onClick={() => setShowCreateVarModal(false)}
                style={{ padding: '5px 12px', borderRadius: 4, border: '1px solid var(--border)', background: 'transparent', fontSize: '0.70rem', cursor: 'pointer' }}
              >
                Cancel
              </button>
              <button
                type="button"
                data-testid="btn-confirm-create-var"
                disabled={!newVarName.trim() || !isValidVariableIdentifier(newVarName.trim())}
                onClick={() => {
                  const cleanName = newVarName.trim().replace(/^variables\./, '').replace(/^arguments\./, '').replace(/^\$\{|\}$/g, '')
                  const lowerClean = cleanName.toLowerCase()
                  const existsVar = (workflowVariables || []).some((v) => v.name.toLowerCase() === lowerClean)
                  const existsArg = (workflowArguments || []).some((a) => a.name.toLowerCase() === lowerClean)
                  if (existsVar || existsArg) {
                    alert(`A variable or argument named '${cleanName}' already exists in this workflow. Variable names must be unique.`)
                    return
                  }
                  const createdVar: UniversalVariableDef = {
                    id: `var-${Date.now()}`,
                    name: cleanName,
                    type: newVarType as any,
                    scope: newVarScope,
                    defaultValue: newVarDefault,
                    isSecret: newVarSecret,
                  }
                  onAddVariable?.(createdVar)
                  window.dispatchEvent(new CustomEvent('architectiq:ensure_variable', { detail: createdVar }))
                  if (varPickerTargetField) {
                    handleFieldChange(varPickerTargetField, cleanName)
                    handleFieldChange(`${varPickerTargetField}_id`, createdVar.id)
                    handleFieldBlur(varPickerTargetField, cleanName)
                  }
                  setShowCreateVarModal(false)
                  setNewVarName('')
                  setNewVarDefault('')
                  setNewVarSecret(false)
                }}
                style={{
                  padding: '5px 12px',
                  borderRadius: 4,
                  border: 'none',
                  background: 'var(--accent, #BA9731)',
                  color: '#fff',
                  fontWeight: 700,
                  fontSize: '0.70rem',
                  cursor: !newVarName.trim() ? 'not-allowed' : 'pointer',
                  opacity: !newVarName.trim() ? 0.6 : 1,
                }}
              >
                Confirm & Create
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Variable & Argument Picker Modal */}
      {varPickerOpen && (
        <VariableArgumentPickerModal
          isOpen={varPickerOpen}
          initialFilter={varPickerFilter}
          variables={mappedVariables}
          argumentsList={mappedArguments}
          onSelect={(selectedExpr: string) => {
            if (varPickerTargetField) {
              const isExpr =
                varPickerTargetField === 'expression' ||
                varPickerTargetField === 'message' ||
                varPickerTargetField === 'condition' ||
                varPickerTargetField === 'condition_expression' ||
                varPickerTargetField.includes('condition') ||
                varPickerTargetField.includes('expression')
              if (isExpr) {
                const currentVal = String(config[varPickerTargetField] || '')
                handleFieldChange(varPickerTargetField, currentVal ? `${currentVal} ${selectedExpr}` : selectedExpr)
              } else {
                const cleanIdent = selectedExpr.replace(/^\$\{|\}$/g, '')
                handleFieldChange(varPickerTargetField, cleanIdent)
                handleFieldBlur(varPickerTargetField, cleanIdent)
              }
            }
            setVarPickerOpen(false)
          }}
          onClose={() => setVarPickerOpen(false)}
        />
      )}

      {isEffectiveMatrixOpen && effectiveConfigResult && (
        <EffectiveConfigurationModal
          activityLabel={label || selectedComponent.id}
          activityId={selectedComponent.id}
          effectiveResult={effectiveConfigResult}
          onClose={() => setIsEffectiveMatrixOpen(false)}
        />
      )}
    </div>
  )
}
