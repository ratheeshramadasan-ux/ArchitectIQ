import {
  FileText,
  Scan,
  Table,
  CheckCircle,
  EyeOff,
  UploadCloud,
} from 'lucide-react'
import type { StudioAdapter } from '../StudioAdapter'

export const DocumentStudioAdapter: StudioAdapter = {
  id: 'document',
  displayName: 'Document Studio',
  tagline: 'Intelligent document processing pipelines, OCR, and table extraction schemas',
  icon: FileText,
  category: 'Content',
  runtimeType: 'DocAI',
  supportedArtifactTypes: ['document_schema', 'extraction_pipeline', 'annotation_set'],

  paletteCategories: [
    {
      id: 'pipeline_steps',
      title: '1. Ingestion & Preprocessing',
      items: [
        { type: 'DOC_INGESTION', label: 'Multi-Format Ingestion', category: 'INGEST', icon: UploadCloud, description: 'Accepts PDF, TIFF, JPEG, and scanned images' },
        { type: 'OCR_PREPROCESSOR', label: 'Advanced OCR Normalizer', category: 'PREPROCESS', icon: Scan, description: 'Deskew, despeckle, and contrast enhancement' },
      ],
    },
    {
      id: 'extractors',
      title: '2. Extraction Models',
      items: [
        { type: 'FORM_KEY_VALUE', label: 'Form Key-Value Extractor', category: 'EXTRACT', icon: FileText, description: 'Extracts structured key-value pairs from forms' },
        { type: 'TABLE_EXTRACTOR', label: 'Table & Line-Item Parser', category: 'EXTRACT', icon: Table, description: 'Identifies grid headers, rows, and totals' },
        { type: 'PII_REDACTOR', label: 'PII / HIPAA Redaction Mask', category: 'SECURITY', icon: EyeOff, description: 'Masks SSNs, dates of birth, and health identifiers' },
      ],
    },
    {
      id: 'validation',
      title: '3. Rules & Confidence Gate',
      items: [
        { type: 'CONFIDENCE_THRESHOLD_GATE', label: 'Confidence Threshold Gate', category: 'VALIDATE', icon: CheckCircle, description: 'Routes to human review if entity confidence < threshold' },
      ],
    },
  ],

  propertySchemas: {
    DOC_INGESTION: {
      type: 'DOC_INGESTION',
      title: 'Document Ingestion Settings',
      fields: [
        { name: 'name', label: 'Step Name', type: 'string', required: true },
        { name: 'max_file_size_mb', label: 'Max File Size (MB)', type: 'number', defaultValue: 25 },
        { name: 'allowed_mime_types', label: 'Allowed Formats', type: 'string', defaultValue: 'application/pdf, image/tiff, image/jpeg' },
      ],
    },
    FORM_KEY_VALUE: {
      type: 'FORM_KEY_VALUE',
      title: 'Entity Extraction Schema',
      fields: [
        { name: 'schema_id', label: 'Schema Reference', type: 'string', defaultValue: 'doc-schema-edi-837d' },
        { name: 'confidence_threshold', label: 'Acceptance Confidence (0.0 - 1.0)', type: 'number', defaultValue: 0.85 },
      ],
    },
  },

  supportedVariableScopes: ['workflow', 'activity', 'environment', 'project'],

  defaultGovernance: {
    classification: 'RESTRICTED',
    executionIdentity: 'service-account-docai-runner',
    policyInheritance: true,
  },

  defaultReliability: {
    timeoutSeconds: 120,
    retryCount: 3,
    backoffStrategy: 'exponential',
  },

  defaultTestCases: [
    {
      id: 'tc-doc-01',
      name: 'EDI 837D Dental Form Benchmark',
      description: 'Tests OCR extraction accuracy against gold-standard claim forms.',
      input: { document_id: '' },
      expectedOutput: { overall_confidence: 0.94, extracted_fields_count: 14 },
    },
  ],

  executeArtifact: async (artifact) => {
    return {
      id: `run-doc-${Date.now()}`,
      status: 'COMPLETED',
      startTime: new Date().toISOString(),
      durationMs: 640,
      runtime: 'DocAI Extraction Engine',
      logs: [
        { timestamp: new Date().toISOString(), level: 'INFO', message: `DocAI pipeline started for '${artifact.name}'` },
        { timestamp: new Date().toISOString(), level: 'INFO', message: 'OCR Normalization complete: 2 pages processed' },
        { timestamp: new Date().toISOString(), level: 'INFO', message: 'Extracted 14 entities with mean confidence score 0.93' },
      ],
      trace: [
        { stepId: 'step-ocr', name: 'OCR & Deskewing', durationMs: 240, status: 'COMPLETED' },
        { stepId: 'step-schema', name: 'Entity Key-Value Extraction', durationMs: 310, status: 'COMPLETED' },
        { stepId: 'step-redact', name: 'HIPAA Masking', durationMs: 90, status: 'COMPLETED' },
      ],
      diagnostics: [
        'Mean confidence: 0.93 (threshold: 0.85)',
        'Zero manual intervention escalations required',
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
          <FileText size={48} style={{ color: '#3b82f6', margin: '0 auto 12px' }} />
          <h3 style={{ margin: '0 0 6px', fontSize: '1.1rem', fontWeight: 800 }}>Document Studio Pipeline</h3>
          <p style={{ margin: 0, fontSize: '0.76rem', color: 'var(--muted-foreground)' }}>
            Configure document ingestion stages, extraction schemas, and confidence threshold gates with the universal property inspector.
          </p>
        </div>
      </div>
    )
  },
}
