import React, { useState, useMemo } from 'react'
import {
  Code,
  Calculator,
  CheckCircle2,
  AlertCircle,
  Variable as VarIcon,
} from 'lucide-react'
import { UniversalExpressionEvaluator } from './UniversalExpressionEvaluator'

export interface ExpressionEditorProps {
  expression: string
  onChange: (expression: string) => void
  availableVariables?: Array<{ id: string; name: string; type: string; isSecret?: boolean }>
  onClose?: () => void
  label?: string
}

const APPROVED_FUNCTIONS = [
  { name: 'decimal(val)', desc: 'Converts value to deterministic high-precision Decimal', category: 'Math' },
  { name: 'round(val, decimals)', desc: 'Rounds number to fixed decimal places (default: 2)', category: 'Math' },
  { name: 'abs(val)', desc: 'Computes absolute magnitude', category: 'Math' },
  { name: 'min(a, b)', desc: 'Returns smaller of two values', category: 'Math' },
  { name: 'max(a, b)', desc: 'Returns larger of two values', category: 'Math' },
  { name: 'concat(s1, s2, ...)', desc: 'Concatenates strings safely', category: 'String' },
  { name: 'upper(str)', desc: 'Converts text to uppercase', category: 'String' },
  { name: 'lower(str)', desc: 'Converts text to lowercase', category: 'String' },
  { name: 'trim(str)', desc: 'Removes leading and trailing whitespace', category: 'String' },
  { name: 'contains(str, substr)', desc: 'Tests if substring exists in text', category: 'String' },
  { name: 'coalesce(v1, v2, ...)', desc: 'Returns first non-null, non-empty value', category: 'Logic' },
  { name: 'isNull(val)', desc: 'Tests if value is null or undefined', category: 'Logic' },
  { name: 'ifThenElse(cond, trueVal, falseVal)', desc: 'Short-circuit conditional ternary', category: 'Logic' },
  { name: 'now()', desc: 'Current UTC timestamp in ISO 8601 format', category: 'Date' },
  { name: 'formatDate(dt, fmt)', desc: 'Formats ISO timestamp to formatted string', category: 'Date' },
  { name: 'addDays(dt, n)', desc: 'Adds integer days to ISO date', category: 'Date' },
  { name: 'length(col)', desc: 'Returns length of string or array', category: 'Collection' },
  { name: 'first(arr)', desc: 'Returns first element of array', category: 'Collection' },
  { name: 'last(arr)', desc: 'Returns last element of array', category: 'Collection' },
  { name: 'merge(obj1, obj2)', desc: 'Deep merges two objects', category: 'Collection' },
  { name: 'toInt(val)', desc: 'Converts string or float to integer (truncates decimal)', category: 'Conversion' },
  { name: 'toDecimal(val)', desc: 'Converts string to high-precision Decimal / Float', category: 'Conversion' },
  { name: 'toString(val)', desc: 'Converts any value to its string representation', category: 'Conversion' },
  { name: 'toBoolean(val)', desc: 'Parses string, number, or object into boolean', category: 'Conversion' },
  { name: 'toDate(val)', desc: 'Parses date string to ISO timestamp', category: 'Conversion' },
  { name: 'cast(val, targetType)', desc: 'Explicitly casts value to targetType (int, decimal, string, boolean)', category: 'Conversion' },
  { name: 'tryCast(val, targetType, fallback)', desc: 'Safely attempts casting with fallback on error', category: 'Conversion' },
]

export const UniversalExpressionEditor: React.FC<ExpressionEditorProps> = ({
  expression,
  onChange,
  availableVariables = [],
  label = 'Formula & Calculation Expression',
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('All')

  // Live client-side deterministic evaluation simulation
  const { previewResult, isValid, errorMessage } = useMemo(() => {
    if (!expression || !expression.trim()) {
      return { previewResult: null, isValid: true, errorMessage: null }
    }

    try {
      const testVars: Record<string, any> = {
        claimAmount: 1400.50,
        adjustment: 25.25,
        'variables.claimAmount': 1400.50,
        'variables.adjustment': 25.25,
        claimId: 'CLM-1001',
        'variables.claimId': 'CLM-1001',
      }
      availableVariables.forEach((v) => {
        let defVal: any = (v as any).defaultValue
        if (defVal === undefined || defVal === null || defVal === '') {
          if (v.type === 'number') defVal = 0
          else if (v.type === 'boolean') defVal = false
          else defVal = ''
        } else if (v.type === 'number' && !isNaN(Number(defVal))) {
          defVal = Number(defVal)
        }
        testVars[v.name] = defVal
        testVars[`variables.${v.name}`] = defVal
        testVars[`arguments.${v.name}`] = defVal
      })

      const evaluator = new UniversalExpressionEvaluator(testVars)
      const evalRes = evaluator.evaluate(expression)
      if (evalRes.valid) {
        return {
          previewResult: evalRes.formattedResult || String(evalRes.result),
          isValid: true,
          errorMessage: null,
        }
      } else {
        return {
          previewResult: null,
          isValid: false,
          errorMessage: evalRes.error || 'Syntax evaluation error',
        }
      }
    } catch (err: any) {
      return {
        previewResult: null,
        isValid: false,
        errorMessage: err.message || 'Syntax evaluation error',
      }
    }
  }, [expression, availableVariables])

  const insertToken = (token: string) => {
    onChange(expression ? `${expression} ${token}` : token)
  }

  const filteredFunctions = useMemo(() => {
    if (selectedCategory === 'All') return APPROVED_FUNCTIONS
    return APPROVED_FUNCTIONS.filter((f) => f.category === selectedCategory)
  }, [selectedCategory])

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
        background: 'color-mix(in srgb, var(--card, #1A1A1A) 90%, black)',
        border: '1px solid var(--border, #333)',
        borderRadius: '8px',
        padding: '14px',
        color: 'var(--foreground, #E0E0E0)',
        fontFamily: 'var(--font-main)',
      }}
      data-testid="universal-expression-editor"
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <label
          style={{
            fontSize: '0.8rem',
            fontWeight: 700,
            color: 'var(--accent, #BA9731)',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            textTransform: 'uppercase',
            letterSpacing: '0.05em',
          }}
        >
          <Code size={14} />
          {label}
        </label>
        <span style={{ fontSize: '0.72rem', color: 'var(--muted-foreground, #888)' }}>
          Deterministic AST Engine
        </span>
      </div>

      {/* Main expression input area */}
      <div style={{ position: 'relative' }}>
        <textarea
          value={expression}
          onChange={(e) => onChange(e.target.value)}
          placeholder='Enter expression or formula (e.g. SUM(val1, val2) or val1 + val2)...'
          rows={3}
          style={{
            width: '100%',
            background: 'var(--background, #121212)',
            color: 'var(--foreground, #FFF)',
            border: `1px solid ${isValid ? 'var(--border, #444)' : 'var(--destructive, #E53935)'}`,
            borderRadius: '6px',
            padding: '10px 12px',
            fontSize: '0.85rem',
            fontFamily: 'var(--font-mono)',
            resize: 'vertical',
            outline: 'none',
          }}
          data-testid="expression-textarea"
        />
      </div>

      {/* Live Preview Box */}
      <div
        style={{
          background: isValid
            ? 'color-mix(in srgb, var(--accent, #BA9731) 10%, var(--background, #121212))'
            : 'color-mix(in srgb, var(--destructive, #E53935) 12%, var(--background, #121212))',
          border: `1px solid ${isValid ? 'color-mix(in srgb, var(--accent, #BA9731) 40%, transparent)' : 'var(--destructive, #E53935)'}`,
          borderRadius: '6px',
          padding: '10px 12px',
          display: 'flex',
          flexDirection: 'column',
          gap: '4px',
        }}
        data-testid="expression-preview-box"
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span
            style={{
              fontSize: '0.72rem',
              fontWeight: 700,
              textTransform: 'uppercase',
              color: isValid ? 'var(--accent, #BA9731)' : 'var(--destructive, #E53935)',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            {isValid ? <CheckCircle2 size={13} /> : <AlertCircle size={13} />}
            {isValid ? 'Evaluated Result Preview' : 'Syntax Validation Error'}
          </span>
          <span style={{ fontSize: '0.7rem', color: 'var(--muted-foreground, #888)' }}>
            High-Precision Decimal
          </span>
        </div>
        <div
          style={{
            fontSize: '1.05rem',
            fontWeight: 800,
            color: isValid ? 'var(--foreground, #FFF)' : 'var(--destructive, #FF5252)',
            fontFamily: 'var(--font-mono)',
          }}
          data-testid="expression-preview-result"
        >
          {isValid ? previewResult || '(Empty expression)' : errorMessage}
        </div>
      </div>

      {/* Quick Token Pickers */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
        {/* Variables Picker */}
        <div
          style={{
            background: 'var(--background, #121212)',
            border: '1px solid var(--border, #333)',
            borderRadius: '6px',
            padding: '8px',
          }}
        >
          <div
            style={{
              fontSize: '0.72rem',
              fontWeight: 700,
              color: 'var(--muted-foreground, #AAA)',
              marginBottom: '6px',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
            }}
          >
            <VarIcon size={12} />
            Insert Variable
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', maxHeight: '110px', overflowY: 'auto' }}>
            {availableVariables.map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => insertToken(`variables.${v.name}`)}
                title={`Type: ${v.type} | ID: ${v.id}`}
                style={{
                  background: 'color-mix(in srgb, var(--accent, #BA9731) 15%, var(--card, #222))',
                  border: '1px solid color-mix(in srgb, var(--accent, #BA9731) 35%, transparent)',
                  color: 'var(--foreground, #FFF)',
                  borderRadius: '4px',
                  padding: '3px 7px',
                  fontSize: '0.7rem',
                  fontFamily: 'var(--font-mono)',
                  cursor: 'pointer',
                }}
              >
                {v.name}
              </button>
            ))}
          </div>
        </div>

        {/* Safe Functions Picker */}
        <div
          style={{
            background: 'var(--background, #121212)',
            border: '1px solid var(--border, #333)',
            borderRadius: '6px',
            padding: '8px',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '6px',
            }}
          >
            <span
              style={{
                fontSize: '0.72rem',
                fontWeight: 700,
                color: 'var(--muted-foreground, #AAA)',
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
              }}
            >
              <Calculator size={12} />
              Functions
            </span>
            <select
              data-testid="expression-function-category-select"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              style={{
                background: 'transparent',
                color: 'var(--accent, #BA9731)',
                border: 'none',
                fontSize: '0.68rem',
                fontWeight: 700,
                cursor: 'pointer',
                outline: 'none',
              }}
            >
              <option value="All">All Categories</option>
              <option value="Math">Math</option>
              <option value="String">String</option>
              <option value="Conversion">Conversion</option>
              <option value="Logic">Logic</option>
              <option value="Date">Date</option>
              <option value="Collection">Collection</option>
            </select>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', maxHeight: '110px', overflowY: 'auto' }}>
            {filteredFunctions.map((fn) => (
              <button
                key={fn.name}
                type="button"
                onClick={() => insertToken(fn.name.split('(')[0] + '()')}
                title={fn.desc}
                style={{
                  background: 'color-mix(in srgb, var(--foreground, #FFF) 6%, var(--card, #222))',
                  border: '1px solid var(--border, #444)',
                  color: 'var(--foreground, #DDD)',
                  borderRadius: '4px',
                  padding: '3px 7px',
                  fontSize: '0.7rem',
                  fontFamily: 'var(--font-mono)',
                  cursor: 'pointer',
                }}
              >
                {fn.name.split('(')[0]}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
