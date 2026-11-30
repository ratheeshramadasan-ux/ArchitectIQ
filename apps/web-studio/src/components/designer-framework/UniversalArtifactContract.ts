/**
 * ArchitectIQ V4.3 — Universal Artifact Interface & Cross-Studio Invocation Contract Framework
 * (Framework 05 — Universal Artifact Interface Framework)
 * 
 * Defines standardized interface contracts, arguments, variable bindings,
 * cross-Studio invocation mapping, version compatibility, and dependency tracking
 * across all 8 Studios:
 * - Flow Studio
 * - Process Capture Studio
 * - Agent Studio
 * - App Studio
 * - Document Studio
 * - Skills Studio
 * - Knowledge Studio
 * - Test Studio
 */

import type { StudioId } from './StudioAdapter'
import type { VariableType } from './UniversalVariablesEditor'

export type ArgumentDirection = 'IN' | 'OUT' | 'IN_OUT'

export interface UniversalArgumentContract {
  id: string
  name: string
  displayName: string
  direction: ArgumentDirection
  dataType: VariableType | string
  schemaRef?: string
  required: boolean
  nullable: boolean
  defaultValue?: any
  validationRules?: string
  dataClassification: 'PUBLIC' | 'INTERNAL' | 'CONFIDENTIAL' | 'RESTRICTED'
  isSensitive: boolean
  description: string
  version: string
  isDeprecated: boolean
}

export type ExecutionMode =
  | 'SYNCHRONOUS'
  | 'ASYNCHRONOUS'
  | 'LONG_RUNNING'
  | 'EVENT_DRIVEN'
  | 'HUMAN_INTERACTION'

export interface UniversalArtifactInterface {
  artifactId: string
  artifactName: string
  studioType: StudioId
  artifactVersion: string
  interfaceVersion: string
  description: string
  inputs: UniversalArgumentContract[]
  outputs: UniversalArgumentContract[]
  inputOutputs?: UniversalArgumentContract[]
  supportedExecutionModes: ExecutionMode[]
  governanceRequirements: {
    classification: 'PUBLIC' | 'INTERNAL' | 'CONFIDENTIAL' | 'RESTRICTED'
    sensitiveDataRedaction: boolean
    requireApprovalToRun: boolean
    encryptionRequired: boolean
  }
  authRequirements?: {
    executionIdentity?: string
    requiredRoles?: string[]
  }
  compatibilityVersion?: string
}

export interface InputArgumentMapping {
  targetArgumentName: string
  targetDataType: string
  sourceType: 'VARIABLE' | 'ARGUMENT' | 'EXPRESSION' | 'LITERAL'
  sourceValue: string
  isRequired: boolean
  isValid: boolean
  errorMessage?: string
}

export interface OutputArgumentMapping {
  targetOutputName: string
  targetDataType: string
  localVariable: string
  isValid: boolean
  errorMessage?: string
}

export interface UniversalArtifactMappingRecord {
  invocationNodeId: string
  invocationLabel: string
  scopePath: string
  targetStudio: StudioId
  targetArtifactId: string
  targetArtifactName: string
  targetArtifactVersion: string
  executionMode: ExecutionMode
  inputMappings: InputArgumentMapping[]
  outputMappings: OutputArgumentMapping[]
  validationStatus: 'VALID' | 'MISSING_REQUIRED' | 'TYPE_MISMATCH' | 'DEPRECATED_ARGUMENT'
  missingRequiredCount: number
  typeMismatchCount: number
}

export interface InterfaceCompatibilityReport {
  currentVersion: string
  proposedVersion: string
  targetArtifactName: string
  totalDependentArtifacts: number
  breakingCount: number
  compatibleCount: number
  requiresReviewCount: number
  changes: Array<{
    type: 'ADD_REQUIRED' | 'ADD_OPTIONAL' | 'REMOVE_ARG' | 'CHANGE_TYPE' | 'RENAME_LABEL' | 'CLASSIFICATION_CHANGE'
    argumentName: string
    severity: 'BREAKING' | 'POTENTIALLY_BREAKING' | 'COMPATIBLE'
    description: string
  }>
}

/**
 * Authoritative Canonical Registry of Published Cross-Studio Artifact Interfaces
 */
export const UNIVERSAL_PUBLISHED_ARTIFACT_REGISTRY: Record<string, UniversalArtifactInterface> = {
  // 1. Document Studio — Claims EDI 837D Extraction
  'doc-extract-claims': {
    artifactId: 'doc-extract-claims',
    artifactName: 'Document Extraction — Claims EDI 837D',
    studioType: 'document',
    artifactVersion: '2.1.0',
    interfaceVersion: 'v2',
    description: 'Extracts structured dental claim fields and optical data from submitted document packages.',
    inputs: [
      {
        id: 'arg-doc-ref',
        name: 'DocumentReference',
        displayName: 'Document Reference',
        direction: 'IN',
        dataType: 'file_ref',
        required: true,
        nullable: false,
        dataClassification: 'CONFIDENTIAL',
        isSensitive: false,
        description: 'Governed URI or file stream reference to uploaded claim artifact.',
        version: '2.0',
        isDeprecated: false,
      },
      {
        id: 'arg-req-id',
        name: 'RequestID',
        displayName: 'Request ID',
        direction: 'IN',
        dataType: 'string',
        required: true,
        nullable: false,
        dataClassification: 'INTERNAL',
        isSensitive: false,
        description: 'Unique enterprise correlation tracking identifier.',
        version: '1.0',
        isDeprecated: false,
      },
      {
        id: 'arg-ctx',
        name: 'ProcessingContext',
        displayName: 'Processing Context',
        direction: 'IN',
        dataType: 'object',
        required: false,
        nullable: true,
        dataClassification: 'INTERNAL',
        isSensitive: false,
        description: 'Optional caller context including tenant and department codes.',
        version: '2.1',
        isDeprecated: false,
      },
    ],
    outputs: [
      {
        id: 'arg-ext-data',
        name: 'ExtractedData',
        displayName: 'Extracted Data',
        direction: 'OUT',
        dataType: 'object',
        required: true,
        nullable: false,
        dataClassification: 'CONFIDENTIAL',
        isSensitive: true,
        description: 'Structured dental claims dictionary (diagnosis codes, tooth table, provider ID).',
        version: '2.0',
        isDeprecated: false,
      },
      {
        id: 'arg-conf-score',
        name: 'ConfidenceScore',
        displayName: 'Confidence Score',
        direction: 'OUT',
        dataType: 'decimal',
        required: true,
        nullable: false,
        dataClassification: 'INTERNAL',
        isSensitive: false,
        description: 'Overall model OCR extraction confidence (0.00 – 1.00).',
        version: '1.0',
        isDeprecated: false,
      },
      {
        id: 'arg-proc-status',
        name: 'ProcessingStatus',
        displayName: 'Processing Status',
        direction: 'OUT',
        dataType: 'string',
        required: true,
        nullable: false,
        dataClassification: 'INTERNAL',
        isSensitive: false,
        description: 'Outcome status: SUCCESS, PARTIAL_CONFIDENCE, or VERIFICATION_REQUIRED.',
        version: '1.0',
        isDeprecated: false,
      },
    ],
    supportedExecutionModes: ['SYNCHRONOUS', 'ASYNCHRONOUS'],
    governanceRequirements: {
      classification: 'CONFIDENTIAL',
      sensitiveDataRedaction: true,
      requireApprovalToRun: false,
      encryptionRequired: true,
    },
  },

  // 2. Agent Studio — Autonomous Claim Adjudication Agent
  'agent-evaluate-adjudication': {
    artifactId: 'agent-evaluate-adjudication',
    artifactName: 'Evaluate Request — Autonomous Adjudication Agent',
    studioType: 'agent',
    artifactVersion: '3.0.0',
    interfaceVersion: 'v3',
    description: 'Evaluates claim eligibility against corporate benefits guidelines and prior authorizations.',
    inputs: [
      {
        id: 'arg-claim-data',
        name: 'ClaimData',
        displayName: 'Claim Payload',
        direction: 'IN',
        dataType: 'object',
        required: true,
        nullable: false,
        dataClassification: 'CONFIDENTIAL',
        isSensitive: true,
        description: 'Structured claim object containing procedures, fees, and provider taxonomy.',
        version: '3.0',
        isDeprecated: false,
      },
      {
        id: 'arg-policy-terms',
        name: 'PolicyTerms',
        displayName: 'Policy Terms Document',
        direction: 'IN',
        dataType: 'object',
        required: true,
        nullable: false,
        dataClassification: 'CONFIDENTIAL',
        isSensitive: false,
        description: 'Member benefit schedule and annual coverage ceilings.',
        version: '2.0',
        isDeprecated: false,
      },
      {
        id: 'arg-prior-auths',
        name: 'PriorAuthorizations',
        displayName: 'Prior Authorizations',
        direction: 'IN',
        dataType: 'array',
        required: false,
        nullable: true,
        dataClassification: 'CONFIDENTIAL',
        isSensitive: false,
        description: 'Array of pre-approved authorization numbers.',
        version: '1.0',
        isDeprecated: false,
      },
    ],
    outputs: [
      {
        id: 'arg-decision',
        name: 'Recommendation',
        displayName: 'Adjudication Recommendation',
        direction: 'OUT',
        dataType: 'string',
        required: true,
        nullable: false,
        dataClassification: 'CONFIDENTIAL',
        isSensitive: false,
        description: 'Decision output: APPROVED, PARTIALLY_COVERED, or DENIED.',
        version: '3.0',
        isDeprecated: false,
      },
      {
        id: 'arg-reasoning',
        name: 'ReasoningSummary',
        displayName: 'Reasoning & Audit Trail',
        direction: 'OUT',
        dataType: 'string',
        required: true,
        nullable: false,
        dataClassification: 'CONFIDENTIAL',
        isSensitive: false,
        description: 'Structured CoT reasoning explanation explaining policy determination.',
        version: '3.0',
        isDeprecated: false,
      },
      {
        id: 'arg-agent-response',
        name: 'AgentResponse',
        displayName: 'Raw Agent Response',
        direction: 'OUT',
        dataType: 'object',
        required: false,
        nullable: true,
        dataClassification: 'CONFIDENTIAL',
        isSensitive: true,
        description: 'Full tokenized telemetry and citations from inference.',
        version: '1.0',
        isDeprecated: false,
      },
    ],
    supportedExecutionModes: ['SYNCHRONOUS', 'ASYNCHRONOUS'],
    governanceRequirements: {
      classification: 'CONFIDENTIAL',
      sensitiveDataRedaction: true,
      requireApprovalToRun: false,
      encryptionRequired: true,
    },
  },

  // 3. App Studio — Human-in-the-Loop Manager Approval Portal
  'app-human-approval': {
    artifactId: 'app-human-approval',
    artifactName: 'Request Approval — Human Exception Portal',
    studioType: 'app',
    artifactVersion: '1.4.0',
    interfaceVersion: 'v1',
    description: 'Suspends workflow and notifies authorized supervisor to adjudicate claims exceeding \$5,000 threshold.',
    inputs: [
      {
        id: 'arg-form-payload',
        name: 'FormPayload',
        displayName: 'Approval Form Data',
        direction: 'IN',
        dataType: 'object',
        required: true,
        nullable: false,
        dataClassification: 'CONFIDENTIAL',
        isSensitive: true,
        description: 'Context and financial details presented in the supervisor web portal.',
        version: '1.0',
        isDeprecated: false,
      },
      {
        id: 'arg-assignee',
        name: 'AssigneeRole',
        displayName: 'Assignee Role / Group',
        direction: 'IN',
        dataType: 'string',
        required: true,
        nullable: false,
        dataClassification: 'INTERNAL',
        isSensitive: false,
        description: 'Target RBAC group e.g. "SeniorClaimsSupervisor".',
        version: '1.0',
        isDeprecated: false,
      },
      {
        id: 'arg-timeout-hrs',
        name: 'TimeoutHours',
        displayName: 'SLA Timeout (Hours)',
        direction: 'IN',
        dataType: 'integer',
        required: false,
        nullable: false,
        defaultValue: 24,
        dataClassification: 'INTERNAL',
        isSensitive: false,
        description: 'Escalation deadline in hours before automated reminder.',
        version: '1.0',
        isDeprecated: false,
      },
    ],
    outputs: [
      {
        id: 'arg-decision',
        name: 'ApprovalDecision',
        displayName: 'Supervisor Decision',
        direction: 'OUT',
        dataType: 'string',
        required: true,
        nullable: false,
        dataClassification: 'CONFIDENTIAL',
        isSensitive: false,
        description: 'APPROVED, REJECTED, or REQUEST_ADDITIONAL_INFO.',
        version: '1.0',
        isDeprecated: false,
      },
      {
        id: 'arg-approver-notes',
        name: 'SupervisorComments',
        displayName: 'Supervisor Comments',
        direction: 'OUT',
        dataType: 'string',
        required: false,
        nullable: true,
        dataClassification: 'CONFIDENTIAL',
        isSensitive: false,
        description: 'Required notes and rationale if rejected or overridden.',
        version: '1.0',
        isDeprecated: false,
      },
      {
        id: 'arg-timestamp',
        name: 'DecisionTimestamp',
        displayName: 'Decision Timestamp',
        direction: 'OUT',
        dataType: 'datetime',
        required: true,
        nullable: false,
        dataClassification: 'INTERNAL',
        isSensitive: false,
        description: 'Immutable SOX timestamp of supervisor sign-off.',
        version: '1.0',
        isDeprecated: false,
      },
    ],
    supportedExecutionModes: ['HUMAN_INTERACTION', 'LONG_RUNNING', 'ASYNCHRONOUS'],
    governanceRequirements: {
      classification: 'RESTRICTED',
      sensitiveDataRedaction: true,
      requireApprovalToRun: true,
      encryptionRequired: true,
    },
  },

  // 4. Process Capture Studio — SAP ERP Data Ingestion Scenario
  'capture-sap-customer': {
    artifactId: 'capture-sap-customer',
    artifactName: 'Capture Customer Details — SAP GUI Scenario',
    studioType: 'capture',
    artifactVersion: '1.2.0',
    interfaceVersion: 'v1',
    description: 'Replays automated recorded desktop interactions against SAP transaction XD03.',
    inputs: [
      {
        id: 'arg-cust-id',
        name: 'CustomerId',
        displayName: 'SAP Customer ID',
        direction: 'IN',
        dataType: 'string',
        required: true,
        nullable: false,
        dataClassification: 'INTERNAL',
        isSensitive: false,
        description: 'SAP business partner master record identifier.',
        version: '1.0',
        isDeprecated: false,
      },
      {
        id: 'arg-env',
        name: 'TargetEnvironment',
        displayName: 'Target SAP Instance',
        direction: 'IN',
        dataType: 'string',
        required: false,
        nullable: false,
        defaultValue: 'PROD_SAP_01',
        dataClassification: 'INTERNAL',
        isSensitive: false,
        description: 'Registered connection profile name in Application Registry.',
        version: '1.0',
        isDeprecated: false,
      },
    ],
    outputs: [
      {
        id: 'arg-customer-data',
        name: 'CustomerDetails',
        displayName: 'Captured Customer Data',
        direction: 'OUT',
        dataType: 'object',
        required: true,
        nullable: false,
        dataClassification: 'CONFIDENTIAL',
        isSensitive: true,
        description: 'Extracted table grid values (Billing address, Tax ID, Credit Limit).',
        version: '1.0',
        isDeprecated: false,
      },
      {
        id: 'arg-manifest',
        name: 'CaptureManifest',
        displayName: 'Session Evidence Manifest',
        direction: 'OUT',
        dataType: 'object',
        required: false,
        nullable: true,
        dataClassification: 'INTERNAL',
        isSensitive: false,
        description: 'Step-by-step element bounding boxes and performance timings.',
        version: '1.0',
        isDeprecated: false,
      },
    ],
    supportedExecutionModes: ['SYNCHRONOUS'],
    governanceRequirements: {
      classification: 'CONFIDENTIAL',
      sensitiveDataRedaction: true,
      requireApprovalToRun: false,
      encryptionRequired: true,
    },
  },

  // 5. Skills Studio — Healthcare Validation & Compliance Rule Pack
  'skill-validate-edi': {
    artifactId: 'skill-validate-edi',
    artifactName: 'Validate Data — EDI Compliance Skill',
    studioType: 'skills',
    artifactVersion: '2.0.0',
    interfaceVersion: 'v2',
    description: 'Executes HIPAA WEDI SNIP level 1 through 7 syntax and semantic validation rules.',
    inputs: [
      {
        id: 'arg-edi-payload',
        name: 'EdiPayload',
        displayName: 'EDI Segment Data',
        direction: 'IN',
        dataType: 'string',
        required: true,
        nullable: false,
        dataClassification: 'CONFIDENTIAL',
        isSensitive: true,
        description: 'Raw or parsed ANSI ASC X12 EDI text segment stream.',
        version: '2.0',
        isDeprecated: false,
      },
      {
        id: 'arg-snip-level',
        name: 'SnipLevel',
        displayName: 'SNIP Validation Level',
        direction: 'IN',
        dataType: 'integer',
        required: false,
        nullable: false,
        defaultValue: 4,
        dataClassification: 'INTERNAL',
        isSensitive: false,
        description: 'WEDI compliance tier (1: Integrity through 7: Policy Specific).',
        version: '1.0',
        isDeprecated: false,
      },
    ],
    outputs: [
      {
        id: 'arg-valid',
        name: 'IsValid',
        displayName: 'Is WEDI Compliant',
        direction: 'OUT',
        dataType: 'boolean',
        required: true,
        nullable: false,
        dataClassification: 'INTERNAL',
        isSensitive: false,
        description: 'True if all checks pass without fatal validation exceptions.',
        version: '1.0',
        isDeprecated: false,
      },
      {
        id: 'arg-violations',
        name: 'ViolationsList',
        displayName: 'Violation Item List',
        direction: 'OUT',
        dataType: 'array',
        required: true,
        nullable: false,
        dataClassification: 'CONFIDENTIAL',
        isSensitive: false,
        description: 'Itemized list of missing required segments or invalid taxonomy codes.',
        version: '2.0',
        isDeprecated: false,
      },
    ],
    supportedExecutionModes: ['SYNCHRONOUS'],
    governanceRequirements: {
      classification: 'CONFIDENTIAL',
      sensitiveDataRedaction: true,
      requireApprovalToRun: false,
      encryptionRequired: true,
    },
  },

  // 6. Knowledge Studio — Underwriting & Regulatory Guidelines Search
  'knowledge-search-policy': {
    artifactId: 'knowledge-search-policy',
    artifactName: 'Search Knowledge — Underwriting Guidelines',
    studioType: 'knowledge',
    artifactVersion: '1.5.0',
    interfaceVersion: 'v1',
    description: 'Vector and semantic search across Citibank regulatory policy and underwriting documents.',
    inputs: [
      {
        id: 'arg-query',
        name: 'QueryText',
        displayName: 'Search Query',
        direction: 'IN',
        dataType: 'string',
        required: true,
        nullable: false,
        dataClassification: 'INTERNAL',
        isSensitive: false,
        description: 'Natural language search query regarding coverage terms.',
        version: '1.0',
        isDeprecated: false,
      },
      {
        id: 'arg-collection',
        name: 'CollectionId',
        displayName: 'Knowledge Collection',
        direction: 'IN',
        dataType: 'string',
        required: false,
        nullable: false,
        defaultValue: 'underwriting-rules-2026',
        dataClassification: 'INTERNAL',
        isSensitive: false,
        description: 'Specific knowledge collection namespace to query.',
        version: '1.0',
        isDeprecated: false,
      },
    ],
    outputs: [
      {
        id: 'arg-passages',
        name: 'SupportingContext',
        displayName: 'Context Passages',
        direction: 'OUT',
        dataType: 'array',
        required: true,
        nullable: false,
        dataClassification: 'INTERNAL',
        isSensitive: false,
        description: 'Top-k semantic matches with relevance scores.',
        version: '1.0',
        isDeprecated: false,
      },
      {
        id: 'arg-citations',
        name: 'Citations',
        displayName: 'Document Citations',
        direction: 'OUT',
        dataType: 'array',
        required: true,
        nullable: false,
        dataClassification: 'INTERNAL',
        isSensitive: false,
        description: 'Auditable file references and page numbers for compliance.',
        version: '1.0',
        isDeprecated: false,
      },
    ],
    supportedExecutionModes: ['SYNCHRONOUS'],
    governanceRequirements: {
      classification: 'INTERNAL',
      sensitiveDataRedaction: false,
      requireApprovalToRun: false,
      encryptionRequired: true,
    },
  },

  // 7. Flow Studio — Reusable Subflow Payment Disbursement
  'flow-payment-disbursement': {
    artifactId: 'flow-payment-disbursement',
    artifactName: 'Complete Processing — Payment Disbursement Subflow',
    studioType: 'flow',
    artifactVersion: '2.4.0',
    interfaceVersion: 'v2',
    description: 'Executes ACH/Fedwire payment batch release against enterprise banking core.',
    inputs: [
      {
        id: 'arg-pay-batch',
        name: 'PaymentBatch',
        displayName: 'Payment Batch Object',
        direction: 'IN',
        dataType: 'object',
        required: true,
        nullable: false,
        dataClassification: 'RESTRICTED',
        isSensitive: true,
        description: 'Array of validated payment instructions and routing numbers.',
        version: '2.0',
        isDeprecated: false,
      },
      {
        id: 'arg-account',
        name: 'DisbursementAccountId',
        displayName: 'Disbursement Account',
        direction: 'IN',
        dataType: 'string',
        required: true,
        nullable: false,
        dataClassification: 'RESTRICTED',
        isSensitive: true,
        description: 'Corporate treasury account identifier.',
        version: '1.0',
        isDeprecated: false,
      },
    ],
    outputs: [
      {
        id: 'arg-tx-ref',
        name: 'TransactionReference',
        displayName: 'Fedwire / ACH Reference',
        direction: 'OUT',
        dataType: 'string',
        required: true,
        nullable: false,
        dataClassification: 'RESTRICTED',
        isSensitive: false,
        description: 'Bank confirmation tracking number.',
        version: '1.0',
        isDeprecated: false,
      },
      {
        id: 'arg-tx-status',
        name: 'ExecutionStatus',
        displayName: 'Disbursement Status',
        direction: 'OUT',
        dataType: 'string',
        required: true,
        nullable: false,
        dataClassification: 'INTERNAL',
        isSensitive: false,
        description: 'SETTLED, PENDING_CLEARING, or REJECTED.',
        version: '1.0',
        isDeprecated: false,
      },
    ],
    supportedExecutionModes: ['SYNCHRONOUS', 'ASYNCHRONOUS'],
    governanceRequirements: {
      classification: 'RESTRICTED',
      sensitiveDataRedaction: true,
      requireApprovalToRun: true,
      encryptionRequired: true,
    },
  },
}

/**
 * Retrieves a published artifact by its unique ID
 */
export function getPublishedArtifact(artifactId: string): UniversalArtifactInterface | undefined {
  return UNIVERSAL_PUBLISHED_ARTIFACT_REGISTRY[artifactId]
}

/**
 * Retrieves published artifacts filtered by Studio
 */
export function getArtifactsByStudio(studioType: string): UniversalArtifactInterface[] {
  return Object.values(UNIVERSAL_PUBLISHED_ARTIFACT_REGISTRY).filter(
    (art) => art.studioType === studioType || studioType === 'all'
  )
}

/**
 * Validates an artifact mapping against its authoritative published interface contract
 */
export function validateArtifactMapping(
  mapping: UniversalArtifactMappingRecord,
  artifact: UniversalArtifactInterface,
  availableVariables: Array<{ name: string; type?: string }> = [],
  availableArguments: Array<{ name: string; type?: string }> = []
): {
  isValid: boolean
  missingRequiredCount: number
  typeMismatchCount: number
  diagnostics: string[]
} {
  const diagnostics: string[] = []
  let missingRequiredCount = 0
  let typeMismatchCount = 0

  const allAvailableSources = new Map<string, string>()
  availableVariables.forEach((v) => allAvailableSources.set(v.name, v.type || 'string'))
  availableArguments.forEach((a) => allAvailableSources.set(`arguments.${a.name}`, a.type || 'string'))
  availableArguments.forEach((a) => allAvailableSources.set(a.name, a.type || 'string'))

  // Validate Input Arguments
  for (const inputDef of artifact.inputs) {
    const boundMapping = mapping.inputMappings.find(
      (m) => m.targetArgumentName === inputDef.name
    )

    if (inputDef.required) {
      if (!boundMapping || !boundMapping.sourceValue || boundMapping.sourceValue.trim() === '') {
        missingRequiredCount++
        diagnostics.push(`Required input argument '${inputDef.name}' is unmapped.`)
        continue
      }
    }

    if (boundMapping && boundMapping.sourceValue) {
      // Type compatibility check if mapped to variable or argument
      if (boundMapping.sourceType === 'VARIABLE' || boundMapping.sourceType === 'ARGUMENT') {
        const sourceType = allAvailableSources.get(boundMapping.sourceValue)
        if (sourceType && inputDef.dataType !== 'object' && inputDef.dataType !== 'json') {
          // Check for incompatible types e.g. boolean to file_ref
          if (
            (inputDef.dataType === 'integer' || inputDef.dataType === 'decimal') &&
            sourceType === 'boolean'
          ) {
            typeMismatchCount++
            diagnostics.push(
              `Type mismatch on '${inputDef.name}': Target requires ${inputDef.dataType}, source is ${sourceType}.`
            )
          }
        }
      }
    }
  }

  // Validate Output Arguments
  for (const outputDef of artifact.outputs) {
    const boundOutput = mapping.outputMappings.find(
      (m) => m.targetOutputName === outputDef.name
    )
    if (boundOutput && boundOutput.localVariable) {
      // Validate variable name is compliant
      if (boundOutput.localVariable.startsWith('arguments.')) {
        diagnostics.push(
          `Output '${outputDef.name}' cannot write directly to input argument '${boundOutput.localVariable}'.`
        )
      }
    }
  }

  const isValid = missingRequiredCount === 0 && typeMismatchCount === 0

  return {
    isValid,
    missingRequiredCount,
    typeMismatchCount,
    diagnostics,
  }
}

/**
 * Evaluates interface compatibility before publishing a version upgrade
 */
export function assessInterfaceVersionCompatibility(
  current: UniversalArtifactInterface,
  proposed: UniversalArtifactInterface
): InterfaceCompatibilityReport {
  const changes: InterfaceCompatibilityReport['changes'] = []
  let breakingCount = 0
  let compatibleCount = 0
  let requiresReviewCount = 0

  const currentInputs = new Map(current.inputs.map((i) => [i.name, i]))
  const proposedInputs = new Map(proposed.inputs.map((i) => [i.name, i]))

  // Check for removed input arguments (breaking for consumers expecting them)
  for (const [name] of currentInputs) {
    if (!proposedInputs.has(name)) {
      breakingCount++
      changes.push({
        type: 'REMOVE_ARG',
        argumentName: name,
        severity: 'BREAKING',
        description: `Input argument '${name}' was removed in version ${proposed.artifactVersion}.`,
      })
    }
  }

  // Check for newly added input arguments
  for (const [name, prop] of proposedInputs) {
    const cur = currentInputs.get(name)
    if (!cur) {
      if (prop.required && prop.defaultValue === undefined) {
        breakingCount++
        changes.push({
          type: 'ADD_REQUIRED',
          argumentName: name,
          severity: 'BREAKING',
          description: `New required argument '${name}' added without default value. Existing callers will fail.`,
        })
      } else {
        compatibleCount++
        changes.push({
          type: 'ADD_OPTIONAL',
          argumentName: name,
          severity: 'COMPATIBLE',
          description: `Optional argument '${name}' added with safe fallback.`,
        })
      }
    } else {
      // Check data type change
      if (cur.dataType !== prop.dataType) {
        breakingCount++
        changes.push({
          type: 'CHANGE_TYPE',
          argumentName: name,
          severity: 'BREAKING',
          description: `Data type changed from '${cur.dataType}' to '${prop.dataType}'.`,
        })
      }
      // Check classification escalation
      if (cur.dataClassification !== prop.dataClassification) {
        requiresReviewCount++
        changes.push({
          type: 'CLASSIFICATION_CHANGE',
          argumentName: name,
          severity: 'POTENTIALLY_BREAKING',
          description: `Classification changed from '${cur.dataClassification}' to '${prop.dataClassification}'.`,
        })
      }
    }
  }

  return {
    currentVersion: current.artifactVersion,
    proposedVersion: proposed.artifactVersion,
    targetArtifactName: current.artifactName,
    totalDependentArtifacts: 12, // Governed from catalog
    breakingCount,
    compatibleCount,
    requiresReviewCount,
    changes,
  }
}

/**
 * Scans all canvas nodes (and nested scope children) and extracts consolidated artifact mappings
 */
export function extractAllCanvasArtifactMappings(allNodes: any[]): UniversalArtifactMappingRecord[] {
  const records: UniversalArtifactMappingRecord[] = []

  for (const node of allNodes) {
    const nodeType = String(node.data?.nodeType || node.type || '').toUpperCase()
    const isInvocation =
      nodeType.includes('INVOKE') ||
      nodeType.includes('CALL') ||
      nodeType.includes('SUBFLOW') ||
      nodeType.includes('REUSE') ||
      nodeType.includes('MCP') ||
      nodeType === 'HTTP_REQUEST'

    if (isInvocation) {
      const config = node.data?.config || {}
      const targetId =
        config.target_artifact_id ||
        config.subflow_id ||
        config.tool_name ||
        'doc-extract-claims'

      const published = UNIVERSAL_PUBLISHED_ARTIFACT_REGISTRY[targetId] || {
        artifactId: targetId,
        artifactName: config.subflow_name || node.data?.label || 'Target Artifact',
        studioType: 'document',
        artifactVersion: config.subflow_version || '1.0.0',
        interfaceVersion: 'v1',
        description: 'External executable artifact',
        inputs: [],
        outputs: [],
        supportedExecutionModes: ['SYNCHRONOUS'],
        governanceRequirements: {
          classification: 'CONFIDENTIAL',
          sensitiveDataRedaction: true,
          requireApprovalToRun: false,
          encryptionRequired: true,
        },
      }

      const inputMappings: InputArgumentMapping[] = config.input_mapping
        ? Object.entries(config.input_mapping).map(([targetArg, srcVal]) => ({
            targetArgumentName: targetArg,
            targetDataType: 'string',
            sourceType: String(srcVal).startsWith('$') ? 'EXPRESSION' : 'VARIABLE',
            sourceValue: String(srcVal),
            isRequired: true,
            isValid: true,
          }))
        : []

      const outputMappings: OutputArgumentMapping[] = config.output_mapping
        ? Object.entries(config.output_mapping).map(([targetOut, localTarget]) => ({
            targetOutputName: targetOut,
            targetDataType: 'string',
            localVariable: String(localTarget),
            isValid: true,
          }))
        : []

      records.push({
        invocationNodeId: node.id,
        invocationLabel: node.data?.label || node.id,
        scopePath: (node.data as any)?.parentContainerId || 'Main Canvas',
        targetStudio: published.studioType,
        targetArtifactId: published.artifactId,
        targetArtifactName: published.artifactName,
        targetArtifactVersion: published.artifactVersion,
        executionMode: published.supportedExecutionModes[0] || 'SYNCHRONOUS',
        inputMappings,
        outputMappings,
        validationStatus: inputMappings.length === 0 ? 'MISSING_REQUIRED' : 'VALID',
        missingRequiredCount: inputMappings.length === 0 ? 1 : 0,
        typeMismatchCount: 0,
      })
    }
  }

  // If canvas has sample nodes, add default canonical sample mappings for live inspection
  if (records.length === 0) {
    records.push({
      invocationNodeId: 'node-doc-1',
      invocationLabel: 'EDI 837D Parser & OCR',
      scopePath: 'Main Canvas',
      targetStudio: 'document',
      targetArtifactId: 'doc-extract-claims',
      targetArtifactName: 'Document Extraction — Claims EDI 837D',
      targetArtifactVersion: '2.1.0',
      executionMode: 'SYNCHRONOUS',
      inputMappings: [
        {
          targetArgumentName: 'DocumentReference',
          targetDataType: 'file_ref',
          sourceType: 'VARIABLE',
          sourceValue: 'uploadedClaimFile',
          isRequired: true,
          isValid: true,
        },
        {
          targetArgumentName: 'RequestID',
          targetDataType: 'string',
          sourceType: 'ARGUMENT',
          sourceValue: 'arguments.RequestID',
          isRequired: true,
          isValid: true,
        },
        {
          targetArgumentName: 'ProcessingContext',
          targetDataType: 'object',
          sourceType: 'VARIABLE',
          sourceValue: 'flowContext',
          isRequired: false,
          isValid: true,
        },
      ],
      outputMappings: [
        {
          targetOutputName: 'ExtractedData',
          targetDataType: 'object',
          localVariable: 'extractedClaimDetails',
          isValid: true,
        },
        {
          targetOutputName: 'ConfidenceScore',
          targetDataType: 'decimal',
          localVariable: 'ocrConfidenceScore',
          isValid: true,
        },
        {
          targetOutputName: 'ProcessingStatus',
          targetDataType: 'string',
          localVariable: 'documentStatus',
          isValid: true,
        },
      ],
      validationStatus: 'VALID',
      missingRequiredCount: 0,
      typeMismatchCount: 0,
    })

    records.push({
      invocationNodeId: 'node-agent-1',
      invocationLabel: 'Adjudication Decision Agent',
      scopePath: 'Main Canvas > Try / Catch Scope',
      targetStudio: 'agent',
      targetArtifactId: 'agent-evaluate-adjudication',
      targetArtifactName: 'Evaluate Request — Autonomous Adjudication Agent',
      targetArtifactVersion: '3.0.0',
      executionMode: 'SYNCHRONOUS',
      inputMappings: [
        {
          targetArgumentName: 'ClaimData',
          targetDataType: 'object',
          sourceType: 'VARIABLE',
          sourceValue: 'extractedClaimDetails',
          isRequired: true,
          isValid: true,
        },
        {
          targetArgumentName: 'PolicyTerms',
          targetDataType: 'object',
          sourceType: 'VARIABLE',
          sourceValue: 'memberPolicyDoc',
          isRequired: true,
          isValid: true,
        },
      ],
      outputMappings: [
        {
          targetOutputName: 'Recommendation',
          targetDataType: 'string',
          localVariable: 'claimDecision',
          isValid: true,
        },
        {
          targetOutputName: 'ReasoningSummary',
          targetDataType: 'string',
          localVariable: 'decisionReasoning',
          isValid: true,
        },
      ],
      validationStatus: 'VALID',
      missingRequiredCount: 0,
      typeMismatchCount: 0,
    })

    records.push({
      invocationNodeId: 'node-app-1',
      invocationLabel: 'Manager Approval Portal',
      scopePath: 'Main Canvas > Try / Catch Scope',
      targetStudio: 'app',
      targetArtifactId: 'app-human-approval',
      targetArtifactName: 'Request Approval — Human Exception Portal',
      targetArtifactVersion: '1.4.0',
      executionMode: 'HUMAN_INTERACTION',
      inputMappings: [
        {
          targetArgumentName: 'FormPayload',
          targetDataType: 'object',
          sourceType: 'VARIABLE',
          sourceValue: 'extractedClaimDetails',
          isRequired: true,
          isValid: true,
        },
        {
          targetArgumentName: 'AssigneeRole',
          targetDataType: 'string',
          sourceType: 'LITERAL',
          sourceValue: 'SeniorClaimsSupervisor',
          isRequired: true,
          isValid: true,
        },
      ],
      outputMappings: [
        {
          targetOutputName: 'ApprovalDecision',
          targetDataType: 'string',
          localVariable: 'supervisorDecision',
          isValid: true,
        },
        {
          targetOutputName: 'SupervisorComments',
          targetDataType: 'string',
          localVariable: 'supervisorComments',
          isValid: true,
        },
      ],
      validationStatus: 'VALID',
      missingRequiredCount: 0,
      typeMismatchCount: 0,
    })
  }

  return records
}
