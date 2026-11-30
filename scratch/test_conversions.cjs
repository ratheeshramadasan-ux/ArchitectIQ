const path = require('path')

// Let's test the functions via node
function executeFunction(fn, args) {
  switch (fn.toUpperCase()) {
    // Type Conversion
    case 'TO_INT':
    case 'TO_INTEGER':
    case 'INT':
    case 'CINT':
    case 'PARSE_INT': {
      const raw = args[0]
      if (raw === null || raw === undefined || raw === '') return 0
      const parsed = parseInt(String(raw).trim(), 10)
      return isNaN(parsed) ? 0 : parsed
    }
    case 'TO_DECIMAL':
    case 'TO_FLOAT':
    case 'TO_NUMBER':
    case 'FLOAT':
    case 'DECIMAL':
    case 'CDBL':
    case 'PARSE_FLOAT': {
      const raw = args[0]
      if (raw === null || raw === undefined || raw === '') return 0
      const parsed = parseFloat(String(raw).trim())
      return isNaN(parsed) ? 0 : parsed
    }
    case 'TO_STRING':
    case 'CSTR':
    case 'STR':
    case 'STRING': {
      const raw = args[0]
      if (raw === null || raw === undefined) return ''
      if (typeof raw === 'object') return JSON.stringify(raw)
      return String(raw)
    }
    case 'TO_BOOLEAN':
    case 'TO_BOOL':
    case 'BOOL':
    case 'CBOOL': {
      const raw = args[0]
      if (typeof raw === 'boolean') return raw
      if (typeof raw === 'number') return raw !== 0
      const str = String(raw ?? '').trim().toLowerCase()
      return str === 'true' || str === '1' || str === 'yes' || str === 'y' || str === 't'
    }
    case 'TO_DATE':
    case 'TO_DATETIME':
    case 'CDATE':
    case 'PARSE_DATE': {
      const d = new Date(args[0])
      return isNaN(d.getTime()) ? String(args[0] ?? '') : d.toISOString()
    }
    case 'CAST': {
      const val = args[0]
      const targetType = String(args[1] ?? '').trim().toUpperCase()
      switch (targetType) {
        case 'INT':
        case 'INTEGER':
          return isNaN(parseInt(String(val).trim(), 10)) ? 0 : parseInt(String(val).trim(), 10)
        case 'DECIMAL':
        case 'FLOAT':
        case 'NUMBER':
          return isNaN(parseFloat(String(val).trim())) ? 0 : parseFloat(String(val).trim())
        case 'STRING':
        case 'TEXT':
          return val === null || val === undefined ? '' : typeof val === 'object' ? JSON.stringify(val) : String(val)
        case 'BOOLEAN':
        case 'BOOL': {
          if (typeof val === 'boolean') return val
          if (typeof val === 'number') return val !== 0
          const str = String(val ?? '').trim().toLowerCase()
          return str === 'true' || str === '1' || str === 'yes' || str === 'y' || str === 't'
        }
        case 'DATE':
        case 'DATETIME': {
          const d = new Date(val)
          return isNaN(d.getTime()) ? String(val ?? '') : d.toISOString()
        }
        default:
          return val
      }
    }
    case 'TRY_CAST': {
      try {
        const val = args[0]
        const targetType = String(args[1] ?? '').trim().toUpperCase()
        const fallback = args[2] !== undefined ? args[2] : null
        const castRes = executeFunction('CAST', [val, targetType])
        return castRes !== null && castRes !== undefined ? castRes : fallback
      } catch {
        return args[2] !== undefined ? args[2] : null
      }
    }
    default:
      return null
  }
}

console.log('Testing Conversion Functions:')
console.log('TO_INT("125"):', executeFunction('TO_INT', ['125']), '=== 125:', executeFunction('TO_INT', ['125']) === 125)
console.log('TO_INT("42.9"):', executeFunction('TO_INT', ['42.9']), '=== 42:', executeFunction('TO_INT', ['42.9']) === 42)
console.log('CINT("789"):', executeFunction('CINT', ['789']), '=== 789:', executeFunction('CINT', ['789']) === 789)
console.log('INT("500"):', executeFunction('INT', ['500']), '=== 500:', executeFunction('INT', ['500']) === 500)
console.log('TO_DECIMAL("99.95"):', executeFunction('TO_DECIMAL', ['99.95']), '=== 99.95:', executeFunction('TO_DECIMAL', ['99.95']) === 99.95)
console.log('TO_STRING(12345):', executeFunction('TO_STRING', [12345]), '=== "12345":', executeFunction('TO_STRING', [12345]) === '12345')
console.log('TO_BOOLEAN("true"):', executeFunction('TO_BOOLEAN', ['true']), '=== true:', executeFunction('TO_BOOLEAN', ['true']) === true)
console.log('TO_BOOLEAN("0"):', executeFunction('TO_BOOLEAN', ['0']), '=== false:', executeFunction('TO_BOOLEAN', ['0']) === false)
console.log('CAST("450", "INT"):', executeFunction('CAST', ['450', 'INT']), '=== 450:', executeFunction('CAST', ['450', 'INT']) === 450)
console.log('TRY_CAST("invalid", "INT", 0):', executeFunction('TRY_CAST', ['invalid', 'INT', 0]), '=== 0:', executeFunction('TRY_CAST', ['invalid', 'INT', 0]) === 0)
