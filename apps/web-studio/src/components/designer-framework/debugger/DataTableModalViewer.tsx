import React, { useState, useMemo } from 'react'
import {
  X,
  Search,
  Download,
  ShieldAlert,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  Table,
} from 'lucide-react'

export interface DataTableModalViewerProps {
  isOpen: boolean
  tableName: string
  data: any[]
  onClose: () => void
}

export const DataTableModalViewer: React.FC<DataTableModalViewerProps> = ({
  isOpen,
  tableName,
  data,
  onClose,
}) => {
  const [searchQuery, setSearchQuery] = useState('')
  const [maskPii, setMaskPii] = useState(false)
  const [pageSize, setPageSize] = useState(10)
  const [currentPage, setCurrentPage] = useState(1)

  // Extract columns dynamically from records
  const columns = useMemo(() => {
    if (!Array.isArray(data) || data.length === 0) return []
    const colSet = new Set<string>()
    data.slice(0, 50).forEach((row) => {
      if (row && typeof row === 'object') {
        Object.keys(row).forEach((k) => colSet.add(k))
      }
    })
    return Array.from(colSet)
  }, [data])

  // PII masking helper
  const maskValue = (val: any, colName: string): string => {
    if (val === null || val === undefined) return '—'
    const str = String(val)
    if (!maskPii) return str

    const lowerCol = colName.toLowerCase()
    // Email masking
    if (lowerCol.includes('email') || str.includes('@')) {
      const parts = str.split('@')
      if (parts.length === 2) {
        return `${parts[0].slice(0, 2)}***@${parts[1]}`
      }
    }
    // SSN / ID masking
    if (lowerCol.includes('ssn') || lowerCol.includes('tin') || lowerCol.includes('tax')) {
      return `***-**-${str.slice(-4)}`
    }
    // Card / Account masking
    if (lowerCol.includes('card') || lowerCol.includes('account') || lowerCol.includes('iban')) {
      return `**** **** **** ${str.slice(-4)}`
    }
    // Phone masking
    if (lowerCol.includes('phone') || lowerCol.includes('mobile')) {
      return `(***) ***-${str.slice(-4)}`
    }
    return str
  }

  // Filtered dataset
  const filteredData = useMemo(() => {
    if (!Array.isArray(data)) return []
    if (!searchQuery.trim()) return data
    const q = searchQuery.toLowerCase()
    return data.filter((row) => {
      if (!row || typeof row !== 'object') return String(row).toLowerCase().includes(q)
      return Object.values(row).some((v) => String(v).toLowerCase().includes(q))
    })
  }, [data, searchQuery])

  // Pagination calculation
  const totalPages = Math.max(1, Math.ceil(filteredData.length / pageSize))
  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * pageSize
    return filteredData.slice(start, start + pageSize)
  }, [filteredData, currentPage, pageSize])

  // Export CSV
  const handleExportCsv = () => {
    if (filteredData.length === 0 || columns.length === 0) return
    const header = columns.join(',')
    const rows = filteredData.map((row) =>
      columns
        .map((col) => {
          const raw = row?.[col] ?? ''
          const escaped = String(raw).replace(/"/g, '""')
          return `"${escaped}"`
        })
        .join(',')
    )
    const csvContent = [header, ...rows].join('\n')
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.setAttribute('download', `${tableName || 'export'}_${Date.now()}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  if (!isOpen) return null

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        background: 'rgba(0, 0, 0, 0.65)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backdropFilter: 'blur(4px)',
      }}
      onClick={onClose}
    >
      <div
        data-testid="data-table-modal"
        style={{
          width: '88vw',
          maxWidth: 960,
          maxHeight: '85vh',
          background: 'var(--card, #1A1A1A)',
          border: '1.5px solid var(--accent, #BA9731)',
          borderRadius: 8,
          boxShadow: '0 16px 48px rgba(0,0,0,0.6)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          color: 'var(--foreground)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* HEADER */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '10px 16px',
            borderBottom: '1px solid var(--border)',
            background: 'color-mix(in srgb, var(--card) 85%, #000)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Table size={16} style={{ color: 'var(--accent, #BA9731)' }} />
            <div>
              <div style={{ fontSize: '0.82rem', fontWeight: 800 }}>
                {tableName} — Runtime DataTable Viewer
              </div>
              <div style={{ fontSize: '0.62rem', color: 'var(--muted-foreground)' }}>
                {filteredData.length} records • {columns.length} columns
              </div>
            </div>
          </div>
          <button
            type="button"
            data-testid="close-datatable-modal-btn"
            onClick={onClose}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--muted-foreground)',
              cursor: 'pointer',
              padding: 4,
            }}
          >
            <X size={16} />
          </button>
        </div>

        {/* TOOLBAR: Search, PII Masking, Export */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '8px 16px',
            borderBottom: '1px solid var(--border)',
            gap: 12,
          }}
        >
          {/* Search Input */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              background: 'color-mix(in srgb, var(--foreground) 5%, transparent)',
              border: '1px solid var(--border)',
              borderRadius: 4,
              padding: '4px 8px',
              flex: 1,
              maxWidth: 320,
            }}
          >
            <Search size={12} style={{ color: 'var(--muted-foreground)' }} />
            <input
              type="text"
              placeholder="Search table values..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value)
                setCurrentPage(1)
              }}
              data-testid="datatable-search-input"
              style={{
                background: 'transparent',
                border: 'none',
                outline: 'none',
                color: 'var(--foreground)',
                fontSize: '0.68rem',
                width: '100%',
              }}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {/* PII Masking Toggle */}
            <button
              type="button"
              data-testid="toggle-pii-masking-btn"
              onClick={() => setMaskPii(!maskPii)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                padding: '4px 8px',
                borderRadius: 4,
                background: maskPii
                  ? 'color-mix(in srgb, var(--accent, #BA9731) 20%, transparent)'
                  : 'transparent',
                border: '1px solid',
                borderColor: maskPii ? 'var(--accent, #BA9731)' : 'var(--border)',
                color: maskPii ? 'var(--accent, #BA9731)' : 'var(--foreground)',
                fontSize: '0.66rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {maskPii ? <ShieldCheck size={12} /> : <ShieldAlert size={12} />}
              <span>{maskPii ? 'PII Masking: ON' : 'Mask PII Data'}</span>
            </button>

            {/* Export CSV */}
            <button
              type="button"
              data-testid="export-csv-btn"
              onClick={handleExportCsv}
              disabled={filteredData.length === 0}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                padding: '4px 8px',
                borderRadius: 4,
                background: 'var(--accent, #BA9731)',
                border: 'none',
                color: '#000',
                fontSize: '0.66rem',
                fontWeight: 800,
                cursor: filteredData.length === 0 ? 'not-allowed' : 'pointer',
              }}
            >
              <Download size={12} />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {/* TABLE CONTENT */}
        <div style={{ flex: 1, overflow: 'auto', padding: 0 }}>
          {columns.length === 0 || paginatedData.length === 0 ? (
            <div
              style={{
                padding: '40px 16px',
                textAlign: 'center',
                color: 'var(--muted-foreground)',
                fontSize: '0.74rem',
              }}
            >
              No table rows available matching query.
            </div>
          ) : (
            <table
              data-testid="datatable-records-table"
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                fontSize: '0.68rem',
                textAlign: 'left',
              }}
            >
              <thead>
                <tr
                  style={{
                    position: 'sticky',
                    top: 0,
                    background: 'var(--card)',
                    borderBottom: '1px solid var(--border)',
                    zIndex: 2,
                  }}
                >
                  <th
                    style={{
                      padding: '6px 10px',
                      color: 'var(--muted-foreground)',
                      fontWeight: 800,
                      width: 40,
                    }}
                  >
                    #
                  </th>
                  {columns.map((col) => (
                    <th
                      key={col}
                      style={{
                        padding: '6px 12px',
                        color: 'var(--foreground)',
                        fontWeight: 800,
                        borderRight: '1px solid color-mix(in srgb, var(--border) 50%, transparent)',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {paginatedData.map((row, rIdx) => {
                  const absoluteIdx = (currentPage - 1) * pageSize + rIdx + 1
                  return (
                    <tr
                      key={rIdx}
                      style={{
                        borderBottom: '1px solid color-mix(in srgb, var(--border) 60%, transparent)',
                        background:
                          rIdx % 2 === 0
                            ? 'transparent'
                            : 'color-mix(in srgb, var(--foreground) 2.5%, transparent)',
                      }}
                    >
                      <td
                        style={{
                          padding: '6px 10px',
                          color: 'var(--muted-foreground)',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.62rem',
                        }}
                      >
                        {absoluteIdx}
                      </td>
                      {columns.map((col) => {
                        const val = row?.[col]
                        const isNum = typeof val === 'number'
                        return (
                          <td
                            key={col}
                            style={{
                              padding: '6px 12px',
                              fontFamily: isNum ? 'var(--font-mono)' : 'inherit',
                              color: isNum ? 'var(--accent, #BA9731)' : 'var(--foreground)',
                              borderRight:
                                '1px solid color-mix(in srgb, var(--border) 30%, transparent)',
                              whiteSpace: 'nowrap',
                              maxWidth: 240,
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                            title={String(val ?? '')}
                          >
                            {maskValue(val, col)}
                          </td>
                        )
                      })}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* FOOTER: Pagination */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '8px 16px',
            borderTop: '1px solid var(--border)',
            background: 'color-mix(in srgb, var(--card) 90%, #000)',
            fontSize: '0.66rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ color: 'var(--muted-foreground)' }}>Rows per page:</span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value))
                setCurrentPage(1)
              }}
              data-testid="datatable-page-size-select"
              style={{
                background: 'var(--card)',
                color: 'var(--foreground)',
                border: '1px solid var(--border)',
                borderRadius: 4,
                padding: '1px 4px',
                fontSize: '0.64rem',
                cursor: 'pointer',
              }}
            >
              {[10, 25, 50, 100].map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ color: 'var(--muted-foreground)' }}>
              Page {currentPage} of {totalPages}
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <button
                type="button"
                data-testid="datatable-prev-page"
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                style={{
                  padding: '2px 5px',
                  borderRadius: 3,
                  background: 'var(--card)',
                  border: '1px solid var(--border)',
                  color: currentPage <= 1 ? 'var(--muted-foreground)' : 'var(--foreground)',
                  cursor: currentPage <= 1 ? 'not-allowed' : 'pointer',
                }}
              >
                <ChevronLeft size={12} />
              </button>
              <button
                type="button"
                data-testid="datatable-next-page"
                disabled={currentPage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                style={{
                  padding: '2px 5px',
                  borderRadius: 3,
                  background: 'var(--card)',
                  border: '1px solid var(--border)',
                  color: currentPage >= totalPages ? 'var(--muted-foreground)' : 'var(--foreground)',
                  cursor: currentPage >= totalPages ? 'not-allowed' : 'pointer',
                }}
              >
                <ChevronRight size={12} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
