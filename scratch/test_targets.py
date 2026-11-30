with open('apps/web-studio/src/components/designer-framework/UniversalPropertiesInspector.tsx', 'r', encoding='utf-8') as f:
    text = f.read()

target1 = """                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <label style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--foreground)' }}>
                        {field.label} {field.required && <span style={{ color: '#ef4444' }}>*</span>}
                      </label>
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
                    {field.name === 'script_code' && ("""

print("target1 occurrences:", text.count(target1))

target2 = """                      <button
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
                      </button>"""

print("target2 occurrences:", text.count(target2))
