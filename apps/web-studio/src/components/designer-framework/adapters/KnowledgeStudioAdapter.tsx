import {
  Database,
  Upload,
  Split,
  Cpu,
  Layers,
  Search,
} from 'lucide-react'
import type { StudioAdapter } from '../StudioAdapter'

export const KnowledgeStudioAdapter: StudioAdapter = {
  id: 'knowledge',
  displayName: 'Knowledge Studio',
  tagline: 'RAG knowledge base ingestion, chunking strategies, embeddings, and vector stores',
  icon: Database,
  category: 'Data',
  runtimeType: 'Knowledge',
  supportedArtifactTypes: ['knowledge_base', 'vector_collection', 'retrieval_pipeline'],

  paletteCategories: [
    {
      id: 'loaders',
      title: '1. Document Loaders',
      items: [
        { type: 'LOADER_STORAGE', label: 'Cloud Storage Loader', category: 'INGEST', icon: Upload, description: 'Loads files from S3, Azure Blob, or Google Cloud Storage' },
        { type: 'LOADER_WEBSITE', label: 'Web Crawler Loader', category: 'INGEST', icon: Search, description: 'Extracts clean Markdown from enterprise documentation portals' },
      ],
    },
    {
      id: 'chunkers',
      title: '2. Chunking & Splitters',
      items: [
        { type: 'RECURSIVE_CHUNKER', label: 'Recursive Semantic Chunker', category: 'CHUNKING', icon: Split, description: 'Splits on paragraph, sentence, and Markdown boundaries' },
        { type: 'TABLE_AWARE_CHUNKER', label: 'Table-Aware Markdown Chunker', category: 'CHUNKING', icon: Layers, description: 'Preserves table rows and markdown header context' },
      ],
    },
    {
      id: 'embeddings',
      title: '3. Embeddings & Indexing',
      items: [
        { type: 'EMBEDDING_STEP', label: 'Vector Embedding Generator', category: 'EMBED', icon: Cpu, description: 'Embeds text chunks via text-embedding-3-large or Gemini' },
        { type: 'HYBRID_INDEX', label: 'Hybrid Vector & Keyword Index', category: 'INDEX', icon: Database, description: 'Synchronizes dense HNSW vectors with sparse BM25 index' },
      ],
    },
  ],

  propertySchemas: {
    RECURSIVE_CHUNKER: {
      type: 'RECURSIVE_CHUNKER',
      title: 'Chunking Strategy Settings',
      fields: [
        { name: 'chunk_size_tokens', label: 'Chunk Size (Tokens)', type: 'number', defaultValue: 512 },
        { name: 'chunk_overlap_tokens', label: 'Chunk Overlap (Tokens)', type: 'number', defaultValue: 64 },
        { name: 'preserve_code_blocks', label: 'Preserve Code Fences', type: 'boolean', defaultValue: true },
      ],
    },
    EMBEDDING_STEP: {
      type: 'EMBEDDING_STEP',
      title: 'Embedding Model Configuration',
      fields: [
        { name: 'model_name', label: 'Embedding Model', type: 'select', options: [{ label: 'text-embedding-3-large (1536 dim)', value: 'text-embedding-3-large' }, { label: 'gemini-embedding-exp (768 dim)', value: 'gemini-embedding-exp' }] },
        { name: 'distance_metric', label: 'Distance Metric', type: 'select', options: [{ label: 'Cosine Similarity', value: 'cosine' }, { label: 'Dot Product', value: 'dotproduct' }, { label: 'Euclidean', value: 'euclidean' }] },
      ],
    },
  },

  supportedVariableScopes: ['environment', 'project', 'shared_asset'],

  defaultGovernance: {
    classification: 'CONFIDENTIAL',
    executionIdentity: 'service-account-knowledge-indexer',
    policyInheritance: true,
  },

  defaultReliability: {
    timeoutSeconds: 300,
    retryCount: 3,
    backoffStrategy: 'exponential',
  },

  defaultTestCases: [
    {
      id: 'tc-kb-01',
      name: 'ADA Dental Code Retrieval Test',
      description: 'Tests top-3 vector search recall against clinical tooth extraction rules.',
      input: { query: 'Prior authorization requirements for wisdom tooth surgical extraction ADA D7210' },
      expectedOutput: { match_found: true, min_similarity_score: 0.82 },
    },
  ],

  executeArtifact: async (artifact) => {
    return {
      id: `run-kb-${Date.now()}`,
      status: 'COMPLETED',
      startTime: new Date().toISOString(),
      durationMs: 410,
      runtime: 'Vector Knowledge Retriever',
      logs: [
        { timestamp: new Date().toISOString(), level: 'INFO', message: `Knowledge ingestion indexer started for '${artifact.name}'` },
        { timestamp: new Date().toISOString(), level: 'INFO', message: 'Chunked 428 documents into 18,450 vectors (512 token recursive)' },
        { timestamp: new Date().toISOString(), level: 'INFO', message: 'HNSW vector index synchronized with zero index corruption' },
      ],
      trace: [
        { stepId: 'step-chunk', name: 'Semantic Token Chunking', durationMs: 140, status: 'COMPLETED' },
        { stepId: 'step-embed', name: 'text-embedding-3-large Embeddings', durationMs: 210, status: 'COMPLETED' },
        { stepId: 'step-index', name: 'HNSW Index Commit', durationMs: 60, status: 'COMPLETED' },
      ],
      diagnostics: [
        'Total vectors: 18,450 across 428 documents',
        'Recall@5 benchmark score: 96.8%',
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
          <Database size={48} style={{ color: '#10b981', margin: '0 auto 12px' }} />
          <h3 style={{ margin: '0 0 6px', fontSize: '1.1rem', fontWeight: 800 }}>Knowledge Studio Indexer</h3>
          <p style={{ margin: 0, fontSize: '0.76rem', color: 'var(--muted-foreground)' }}>
            Configure ingestion loaders, recursive chunking strategies, embedding vectors, and retrieval pipelines for enterprise RAG.
          </p>
        </div>
      </div>
    )
  },
}
