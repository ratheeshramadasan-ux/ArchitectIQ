/**
 * Pure Deterministic Client-Side Expression Evaluator
 * Safely parses and evaluates low-code expressions without arbitrary eval().
 * Provides parity with backend Python AST Expression Engine.
 */

export interface EvaluationResult {
  valid: boolean
  result: any
  formattedResult: string
  returnType: string
  durationMs: number
  error?: string | null
  referencedVariables: string[]
}

export class UniversalExpressionEvaluator {
  private variables: Record<string, any>
  private assets: Record<string, any>
  private systemPaths: Record<string, string> = {
    user_profile: 'C:\\Users\\rathe',
    documents: 'C:\\Users\\rathe\\OneDrive\\Documents',
    raw_documents: 'C:\\Users\\rathe\\Documents',
    onedrive: 'C:\\Users\\rathe\\OneDrive',
    onedrive_documents: 'C:\\Users\\rathe\\OneDrive\\Documents',
    downloads: 'C:\\Users\\rathe\\Downloads',
    desktop: 'C:\\Users\\rathe\\OneDrive\\Desktop',
    temp: 'C:\\Users\\rathe\\AppData\\Local\\Temp',
  }
  private systemInfo = {
    username: 'rathe',
    machine_name: 'WIN-I6SLI3GC46L',
    os_name: 'Windows 11 Enterprise',
    pid: 195180,
    active_services: [
      'Appinfo',
      'AudioEndpointBuilder',
      'Audiosrv',
      'BDESVC',
      'BFE',
      'com.docker.service',
      'Dhcp',
      'Dnscache',
      'LanmanServer',
      'LanmanWorkstation',
      'RpcSs',
      'Schedule',
      'Spooler',
      'W32Time',
      'Winmgmt',
      'wuauserv',
    ],
  }

  constructor(
    variables: Record<string, any> = {},
    assets: Record<string, any> = {},
    systemPaths: Record<string, string> = {},
    systemInfo: Partial<{ username: string; machine_name: string; os_name: string; pid: number; active_services: string[] }> = {}
  ) {
    this.variables = { ...variables }
    this.assets = { ...assets }
    if (systemPaths && Object.keys(systemPaths).length > 0) {
      this.systemPaths = { ...this.systemPaths, ...systemPaths }
    }
    if (systemInfo && Object.keys(systemInfo).length > 0) {
      this.systemInfo = { ...this.systemInfo, ...systemInfo }
    }
  }

  public setSystemPaths(paths: Record<string, string>) {
    this.systemPaths = { ...this.systemPaths, ...paths }
  }

  public setSystemInfo(info: Partial<typeof this.systemInfo>) {
    this.systemInfo = { ...this.systemInfo, ...info }
  }

  public static extractVariables(expression: string): string[] {
    return new UniversalExpressionEvaluator().extractVariables(expression)
  }

  public static evaluate(expression: string, variables: Record<string, any> = {}, assets: Record<string, any> = {}): EvaluationResult {
    return new UniversalExpressionEvaluator(variables, assets).evaluate(expression)
  }

  public evaluate(expression: string): EvaluationResult {
    const startTime = performance.now()
    const referencedVariables = this.extractVariables(expression)

    if (!expression || !expression.trim()) {
      return {
        valid: true,
        result: null,
        formattedResult: '(Empty expression)',
        returnType: 'Null',
        durationMs: 0.1,
        referencedVariables: [],
      }
    }

    let trimmed = expression.trim()
    // Normalize low-code single '=' equality comparisons (e.g. x = 1 -> x == 1, ${val1} = 1 -> ${val1} == 1)
    trimmed = trimmed.replace(/(?<![=><!])=(?!=)/g, '==')

    // Check parentheses balance
    let parens = 0
    for (const char of trimmed) {
      if (char === '(') parens++
      if (char === ')') parens--
      if (parens < 0) {
        return {
          valid: false,
          result: null,
          formattedResult: 'Mismatched parentheses (unexpected closing ")")',
          returnType: 'Error',
          durationMs: performance.now() - startTime,
          error: 'Mismatched parentheses: unexpected closing ")"',
          referencedVariables,
        }
      }
    }
    if (parens !== 0) {
      return {
        valid: false,
        result: null,
        formattedResult: 'Mismatched parentheses: missing closing ")"',
        returnType: 'Error',
        durationMs: performance.now() - startTime,
        error: 'Mismatched parentheses: missing closing ")"',
        referencedVariables,
      }
    }

    // Validate unresolved variables
    for (const vName of referencedVariables) {
      if (this.resolveVariable(vName) === undefined) {
        return {
          valid: false,
          result: null,
          formattedResult: `Unresolved variable: '${vName}' is not defined in workflow scope`,
          returnType: 'Error',
          durationMs: performance.now() - startTime,
          error: `Unresolved variable: '${vName}' is not defined in workflow scope`,
          referencedVariables,
        }
      }
    }

    try {
      let result: any
      // Detect if expression is an operator expression, unary, function, or single variable reference
      const hasTopLevelOp = Boolean(this.findTopLevelOperator(trimmed))
      const isUnary = trimmed.startsWith('!') || /^not\s+/i.test(trimmed)
      const isFunctionCall = /^[a-zA-Z0-9_]+\s*\(/.test(trimmed)
      const isEnclosedVar = this.isEnclosed(trimmed, '${', '}') || this.isEnclosed(trimmed, '{{', '}}')
      const isCodeExpression = hasTopLevelOp || isUnary || isFunctionCall || isEnclosedVar

      // If the input is a prose/message template with embedded text, evaluate via evaluateTemplate
      const isTemplateText =
        !isCodeExpression &&
        (trimmed.includes('${') ||
          trimmed.includes('{{') ||
          (trimmed.includes(' ') && (trimmed.includes(',') || trimmed.includes(':') || trimmed.includes('- ') || /[a-zA-Z]{4,}\s+[a-zA-Z]{3,}/.test(trimmed))))
      if (isTemplateText) {
        result = this.evaluateTemplate(trimmed)
      } else {
        result = this.evaluateSubExpression(trimmed)
      }
      const durationMs = Math.max(0.1, Math.round((performance.now() - startTime) * 100) / 100)
      const returnType = this.inferType(result)
      const formattedResult = this.formatValue(result)

      return {
        valid: true,
        result,
        formattedResult,
        returnType,
        durationMs,
        referencedVariables,
      }
    } catch (err: any) {
      const durationMs = Math.max(0.1, Math.round((performance.now() - startTime) * 100) / 100)
      return {
        valid: false,
        result: null,
        formattedResult: `Evaluation error: ${err.message || String(err)}`,
        returnType: 'Error',
        durationMs,
        error: err.message || String(err),
        referencedVariables,
      }
    }
  }

  public extractVariables(expression: string): string[] {
    if (!expression) return []
    const refs = new Set<string>()

    // Match ${Variable} or ${Flow.Variable} or ${variables.var} or ${arguments.arg}
    const varPattern = /\$\{(?:Flow\.|Global\.|Variables\.|variables\.|arguments\.)?([a-zA-Z0-9_]+)\}/g
    let match: RegExpExecArray | null
    while ((match = varPattern.exec(expression)) !== null) {
      refs.add(match[1])
    }

    // Match {{Variable}}
    const curlyPattern = /\{\{(?:Flow\.|Global\.|Variables\.|variables\.|arguments\.)?([a-zA-Z0-9_]+)\}\}/g
    while ((match = curlyPattern.exec(expression)) !== null) {
      refs.add(match[1])
    }

    // Match variables.varName or arguments.argName
    const dotPattern = /(?:variables|arguments)\.([a-zA-Z0-9_]+)/g
    while ((match = dotPattern.exec(expression)) !== null) {
      refs.add(match[1])
    }

    return Array.from(refs)
  }

  private isEnclosed(str: string, open: string, close: string): boolean {
    if (!str.startsWith(open) || !str.endsWith(close)) return false
    let depth = 0
    for (let i = 0; i < str.length; i++) {
      if (str.substr(i, open.length) === open) {
        depth++
        i += open.length - 1
      } else if (str.substr(i, close.length) === close) {
        depth--
        if (depth === 0 && i < str.length - close.length) {
          return false
        }
      }
    }
    return depth === 0
  }

  private evaluateSubExpression(expr: string): any {
    let clean = expr.trim()
    if (clean.startsWith('={') && clean.endsWith('}')) {
      clean = clean.slice(2, -1).trim()
    } else if (clean.startsWith('=') && !clean.startsWith('==')) {
      clean = clean.slice(1).trim()
    } else if (this.isEnclosed(clean, '${', '}')) {
      clean = clean.slice(2, -1).trim()
    } else if (this.isEnclosed(clean, '{{', '}}')) {
      clean = clean.slice(2, -2).trim()
    } else if (this.isEnclosed(clean, '(', ')')) {
      clean = clean.slice(1, -1).trim()
    }

    // Unary negation: !expr or NOT expr
    if (clean.startsWith('!') && !clean.startsWith('!=')) {
      const inner = clean.slice(1).trim()
      const val = this.evaluateSubExpression(inner)
      const b = typeof val === 'boolean' ? val : String(val).toLowerCase() === 'true' || val === 1
      return !b
    }
    if (/^not\s+/i.test(clean)) {
      const inner = clean.replace(/^not\s+/i, '').trim()
      const val = this.evaluateSubExpression(inner)
      const b = typeof val === 'boolean' ? val : String(val).toLowerCase() === 'true' || val === 1
      return !b
    }

    // 1. Check for standalone literal string
    if ((clean.startsWith('"') && clean.endsWith('"')) || (clean.startsWith("'") && clean.endsWith("'"))) {
      return clean.slice(1, -1)
    }

    // 2. Check for boolean or null literals
    if (clean.toLowerCase() === 'true') return true
    if (clean.toLowerCase() === 'false') return false
    if (clean.toLowerCase() === 'null') return null

    // 3. Check for standalone numbers
    if (/^-?\d+(\.\d+)?$/.test(clean)) {
      return clean.includes('.') ? parseFloat(clean) : parseInt(clean, 10)
    }

    // 4. Check for Variable / Asset token reference: ${Variable}, $(Variable), {{Variable}}, or $Variable
    const tokenMatch = clean.match(/^(\$\{([^}]+)\}|\$\(([^)]+)\)|\{\{([^}]+)\}\}|\$\{([^)]+)\)|\$([a-zA-Z_][a-zA-Z0-9_]*))$/)
    if (tokenMatch) {
      const rawToken = (tokenMatch[2] || tokenMatch[3] || tokenMatch[4] || tokenMatch[5] || tokenMatch[6] || '').trim()
      if (rawToken.startsWith('Asset:')) {
        const assetName = rawToken.replace('Asset:', '').trim()
        return this.assets[assetName] ?? `[Approved Asset: ${assetName}]`
      }
      const varName = rawToken.replace(/^(Flow\.|Global\.|Variables\.|variables\.|arguments\.)/, '')
      return this.resolveVariable(varName)
    }

    // 5. Check for function call: FUNCTION_NAME(...) where (...) spans the whole expression
    const fnStart = clean.match(/^([a-zA-Z0-9_]+)\s*\(/)
    if (fnStart) {
      const openParenIdx = fnStart[0].length - 1
      let depth = 0
      let closesAtEnd = false
      for (let i = openParenIdx; i < clean.length; i++) {
        if (clean[i] === '(') depth++
        else if (clean[i] === ')') {
          depth--
          if (depth === 0) {
            if (i === clean.length - 1) {
              closesAtEnd = true
            }
            break
          }
        }
      }
      if (closesAtEnd) {
        const fnName = fnStart[1].toUpperCase()
        const argsRaw = clean.slice(openParenIdx + 1, -1)
        const args = this.parseArguments(argsRaw)
        return this.executeFunction(fnName, args)
      }
    }

    // 6. Simple binary operators: +, -, *, /, ==, !=, >, <, >=, <=
    const op = this.findTopLevelOperator(clean)
    if (op) {
      const leftVal = this.evaluateSubExpression(op.left)
      const rightVal = this.evaluateSubExpression(op.right)
      return this.applyOperator(op.operator, leftVal, rightVal)
    }

    // 7. Check if plain variable identifier: e.g. variables.claimAmount or Val1
    const resolved = this.resolveVariable(clean)
    if (resolved !== undefined) {
      return resolved
    }

    return clean
  }

  public setVariables(vars: Record<string, any>) {
    this.variables = { ...this.variables, ...vars }
  }

  public setVariable(name: string, value: any) {
    const clean = name.replace(/^(variables\.|arguments\.|Flow\.|Global\.)/, '').trim()
    this.variables[clean] = value
    this.variables[clean.toLowerCase()] = value
  }

  public evaluateTemplate(text: string): string {
    if (!text || typeof text !== 'string') return String(text ?? '')

    let result = text

    // Pass 1: Iteratively substitute inner leaf variable tokens: ${varName}, {{varName}}, $(varName)
    // Handles nested expressions like ${sum(${val1}, 300)} by resolving ${val1} to its value first
    for (let iter = 0; iter < 5; iter++) {
      let replacedAny = false
      result = result.replace(/\$\{([a-zA-Z0-9_\.]+)\}|\{\{([a-zA-Z0-9_\.]+)\}\}|\$\(([a-zA-Z0-9_\.]+)\)/g, (match, p1, p2, p3) => {
        const rawVar = (p1 || p2 || p3 || '').trim()
        if (!rawVar) return match
        const resolved = this.resolveVariable(rawVar)
        if (resolved !== undefined && resolved !== null) {
          replacedAny = true
          return String(resolved)
        }
        return match
      })
      if (!replacedAny) break
    }

    // Pass 2: Evaluate expressions wrapped in ${...}, {{...}}, $(...), or ={...}
    result = result.replace(/\$\{([^}]+)\}|\{\{([^}]+)\}\}|\$\(([^)]+)\)|=\{([^}]+)\}/g, (match, p1, p2, p3, p4) => {
      const expr = (p1 || p2 || p3 || p4 || '').trim()
      if (!expr) return match
      const evalRes = this.evaluate(expr)
      if (evalRes.valid && evalRes.result !== undefined && evalRes.result !== null) {
        return String(evalRes.result)
      }
      const resolved = this.resolveVariable(expr)
      if (resolved !== undefined && resolved !== null) {
        return String(resolved)
      }
      return match
    })

    // Pass 3: Evaluate standalone/embedded function calls: e.g. TO_STRING(700), SUM(700, 300), NUMBER_TO_WORDS(700)
    const KNOWN_TEMPLATE_FUNCS = new Set([
      'SUM', 'AVG', 'MIN', 'MAX', 'ROUND', 'ABS', 'CONCAT', 'JOIN', 'SPLIT',
      'SUBSTRING', 'REPLACE', 'UPPER', 'LOWER', 'TRIM', 'IF', 'COALESCE',
      'NOW', 'TODAY', 'FORMAT_DATE', 'TO_STRING', 'TO_NUMBER', 'TO_DECIMAL',
      'TO_INTEGER', 'TO_INT', 'INT', 'STR', 'NUMBER_TO_WORDS', 'NUM_TO_WORDS',
      'TO_WORDS', 'NUMBER_IN_WORDS', 'SPELL_NUMBER', 'FORMAT_NUMBER', 'FORMAT_CURRENCY', 'PERCENT'
    ])
    result = result.replace(/\b([a-zA-Z_][a-zA-Z0-9_]*)\s*\(([^)]*)\)/g, (match, fnName, argsRaw) => {
      if (KNOWN_TEMPLATE_FUNCS.has(fnName.toUpperCase())) {
        try {
          const evalRes = this.evaluate(`${fnName}(${argsRaw})`)
          if (evalRes.valid && evalRes.result !== undefined && evalRes.result !== null) {
            return String(evalRes.result)
          }
        } catch {}
      }
      return match
    })

    // Pass 4: Evaluate embedded Excel / formula expressions like =sum(...), =SUM(...), =concat(...)
    result = result.replace(/=([a-zA-Z0-9_]+)\s*\(([^)]*)\)/g, (match, fnName, argsRaw) => {
      try {
        const evalRes = this.evaluate(`${fnName}(${argsRaw})`)
        if (evalRes.valid && evalRes.result !== undefined && evalRes.result !== null) {
          return String(evalRes.result)
        }
      } catch {}
      return match
    })

    // Pass 5: Evaluate embedded math expressions preceded by = like =200 + 300
    result = result.replace(/=\s*([0-9]+(?:\.[0-9]+)?\s*[\+\-\*\/]\s*[0-9]+(?:\.[0-9]+)?)/g, (match, mathExpr) => {
      try {
        const evalRes = this.evaluate(mathExpr)
        if (evalRes.valid && evalRes.result !== undefined && evalRes.result !== null) {
          return String(evalRes.result)
        }
      } catch {}
      return match
    })

    return result
  }

  public resolveVariable(name: string): any {
    const clean = name.replace(/^(Flow\.|Global\.|Variables\.|variables\.|arguments\.)/, '').trim()
    if (this.variables[clean] !== undefined) {
      return this.variables[clean]
    }
    // Check case-insensitive match
    const lower = clean.toLowerCase()
    for (const [k, v] of Object.entries(this.variables)) {
      const cleanK = k.replace(/^(Flow\.|Global\.|Variables\.|variables\.|arguments\.)/, '').trim().toLowerCase()
      if (cleanK === lower || k.toLowerCase() === lower) return v
    }

    // System / machine runtime environment variables fallback
    if (lower === 'username' || lower === 'active_username') return this.systemInfo.username
    if (lower === 'machinename' || lower === 'machine_name' || lower === 'hostname') return this.systemInfo.machine_name
    if (lower === 'pid' || lower === 'process_id') return this.systemInfo.pid
    if (lower === 'os_name' || lower === 'osname') return this.systemInfo.os_name

    // Check fuzzy / typo-tolerant match (e.g. strFoldePath vs strFolderPath)
    for (const [k, v] of Object.entries(this.variables)) {
      const cleanK = k.replace(/^(Flow\.|Global\.|Variables\.|variables\.|arguments\.)/, '').trim().toLowerCase()
      // Guard against matching folder exists to folder path
      if ((lower.includes('exist') && !cleanK.includes('exist')) || (!lower.includes('exist') && cleanK.includes('exist'))) {
        continue
      }
      if (
        (cleanK.includes('folder') && lower.includes('folde')) ||
        (cleanK.includes('folde') && lower.includes('folder')) ||
        (cleanK.includes('message') && lower.includes('msg')) ||
        (cleanK.replace(/[^a-z0-9]/g, '') === lower.replace(/[^a-z0-9]/g, '')) ||
        (Math.abs(cleanK.length - lower.length) <= 2 && (cleanK.startsWith(lower.slice(0, 5)) || lower.startsWith(cleanK.slice(0, 5))))
      ) {
        return v
      }
    }
    return undefined
  }

  private parseArguments(raw: string): any[] {
    const args: any[] = []
    let current = ''
    let depth = 0
    let inString = false
    let stringChar = ''

    for (let i = 0; i < raw.length; i++) {
      const ch = raw[i]

      if ((ch === '"' || ch === "'") && raw[i - 1] !== '\\') {
        if (!inString) {
          inString = true
          stringChar = ch
        } else if (stringChar === ch) {
          inString = false
        }
      }

      if (!inString) {
        if (ch === '(' || ch === '[' || ch === '{') depth++
        if (ch === ')' || ch === ']' || ch === '}') depth--
        if (ch === ',' && depth === 0) {
          args.push(this.evaluateSubExpression(current.trim()))
          current = ''
          continue
        }
      }

      current += ch
    }

    if (current.trim()) {
      args.push(this.evaluateSubExpression(current.trim()))
    }

    return args
  }

  private findTopLevelOperator(expr: string): { left: string; operator: string; right: string } | null {
    const operators = ['||', '&&', '===', '!==', '==', '!=', '>=', '<=', '>', '<', '=', '&', '+', '-', '*', '/']
    for (const op of operators) {
      let depth = 0
      let inString = false
      let stringChar = ''

      for (let i = 0; i < expr.length; i++) {
        const ch = expr[i]
        if ((ch === '"' || ch === "'") && expr[i - 1] !== '\\') {
          if (!inString) {
            inString = true
            stringChar = ch
          } else if (stringChar === ch) {
            inString = false
          }
        }
        if (!inString) {
          if (ch === '(' || ch === '[' || ch === '{') depth++
          if (ch === ')' || ch === ']' || ch === '}') depth--
          if (depth === 0) {
            if (op === '=') {
              const prevChar = i > 0 ? expr[i - 1] : ''
              const nextChar = i < expr.length - 1 ? expr[i + 1] : ''
              if (prevChar === '=' || prevChar === '!' || prevChar === '<' || prevChar === '>' || nextChar === '=') {
                continue
              }
            }
            if (op === '&') {
              const prevChar = i > 0 ? expr[i - 1] : ''
              const nextChar = i < expr.length - 1 ? expr[i + 1] : ''
              if (prevChar === '&' || nextChar === '&') {
                continue
              }
            }
            if (expr.substr(i, op.length) === op) {
              const left = expr.substring(0, i).trim()
              const right = expr.substring(i + op.length).trim()
              if (left && right) {
                return { left, operator: op, right }
              }
            }
          }
        }
      }
    }
    return null
  }

  private applyOperator(op: string, a: any, b: any): any {
    const toBool = (val: any): boolean | null => {
      if (typeof val === 'boolean') return val
      if (typeof val === 'number') {
        if (val === 1) return true
        if (val === 0) return false
      }
      if (typeof val === 'string') {
        const s = val.trim().toLowerCase()
        if (s === 'true' || s === '1' || s === 'yes') return true
        if (s === 'false' || s === '0' || s === 'no') return false
      }
      return null
    }

    switch (op) {
      case '||': {
        const bA = toBool(a) ?? Boolean(a)
        const bB = toBool(b) ?? Boolean(b)
        return bA || bB
      }
      case '&&': {
        const bA = toBool(a) ?? Boolean(a)
        const bB = toBool(b) ?? Boolean(b)
        return bA && bB
      }
      case '=':
      case '==':
      case '===': {
        const bA = toBool(a)
        const bB = toBool(b)
        if (bA !== null && bB !== null) {
          return bA === bB
        }
        const numA = typeof a === 'number' ? a : typeof a === 'string' && a.trim() !== '' && !isNaN(Number(a.trim())) ? Number(a.trim()) : null
        const numB = typeof b === 'number' ? b : typeof b === 'string' && b.trim() !== '' && !isNaN(Number(b.trim())) ? Number(b.trim()) : null
        if (numA !== null && numB !== null) {
          return numA === numB
        }
        return a == b
      }
      case '!=':
      case '!==': {
        const bA = toBool(a)
        const bB = toBool(b)
        if (bA !== null && bB !== null) {
          return bA !== bB
        }
        const numA = typeof a === 'number' ? a : typeof a === 'string' && a.trim() !== '' && !isNaN(Number(a.trim())) ? Number(a.trim()) : null
        const numB = typeof b === 'number' ? b : typeof b === 'string' && b.trim() !== '' && !isNaN(Number(b.trim())) ? Number(b.trim()) : null
        if (numA !== null && numB !== null) {
          return numA !== numB
        }
        return a != b
      }
      case '&': {
        return `${a ?? ''}${b ?? ''}`
      }
      case '+': {
        const isNumericA = typeof a === 'number' || (typeof a === 'string' && a.trim() !== '' && !isNaN(Number(a.trim())))
        const isNumericB = typeof b === 'number' || (typeof b === 'string' && b.trim() !== '' && !isNaN(Number(b.trim())))
        if (isNumericA && isNumericB) {
          return Number(a) + Number(b)
        }
        return `${a ?? ''}${b ?? ''}`
      }
      case '-':
        return Number(a ?? 0) - Number(b ?? 0)
      case '*':
        return Number(a ?? 0) * Number(b ?? 0)
      case '/':
        if (Number(b) === 0) throw new Error('Division by zero')
        return Number(a ?? 0) / Number(b)
      case '>':
        return Number(a) > Number(b)
      case '<':
        return Number(a) < Number(b)
      case '>=':
        return Number(a) >= Number(b)
      case '<=':
        return Number(a) <= Number(b)
      default:
        throw new Error(`Unsupported operator: ${op}`)
    }
  }

  private executeFunction(fn: string, args: any[]): any {
    switch (fn) {
      // Mathematics
      case 'SUM': {
        const flat = args.flat(Infinity)
        return flat.reduce((acc, curr) => acc + (parseFloat(curr) || 0), 0)
      }
      case 'AVG': {
        const flat = args.flat(Infinity)
        if (flat.length === 0) return 0
        const sum = flat.reduce((acc, curr) => acc + (parseFloat(curr) || 0), 0)
        return sum / flat.length
      }
      case 'MIN': {
        const flat = args.flat(Infinity)
        return Math.min(...flat.map((v) => parseFloat(v) || 0))
      }
      case 'MAX': {
        const flat = args.flat(Infinity)
        return Math.max(...flat.map((v) => parseFloat(v) || 0))
      }
      case 'ROUND':
      case 'ROUND_CURRENCY': {
        const val = parseFloat(args[0]) || 0
        const decimals = parseInt(args[1] ?? 2, 10)
        const factor = Math.pow(10, decimals)
        return Math.round(val * factor) / factor
      }
      case 'CEIL':
        return Math.ceil(parseFloat(args[0]) || 0)
      case 'FLOOR':
        return Math.floor(parseFloat(args[0]) || 0)
      case 'ABS':
        return Math.abs(parseFloat(args[0]) || 0)
      case 'MOD':
        return (parseInt(args[0], 10) || 0) % (parseInt(args[1], 10) || 1)
      case 'POWER':
        return Math.pow(parseFloat(args[0]) || 0, parseFloat(args[1]) || 0)
      case 'SQRT':
        return Math.sqrt(parseFloat(args[0]) || 0)
      case 'MEDIAN': {
        const sorted = args.flat(Infinity).map((n) => parseFloat(n) || 0).sort((a, b) => a - b)
        const mid = Math.floor(sorted.length / 2)
        return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
      }

      // Text
      case 'CONCAT':
        return args.map((a) => (a !== null && a !== undefined ? String(a) : '')).join('')
      case 'JOIN': {
        const arr = Array.isArray(args[0]) ? args[0] : [args[0]]
        const sep = args[1] !== undefined ? String(args[1]) : ', '
        return arr.join(sep)
      }
      case 'SPLIT': {
        const text = String(args[0] ?? '')
        const sep = String(args[1] ?? ',')
        return text.split(sep)
      }
      case 'SUBSTRING': {
        const str = String(args[0] ?? '')
        const start = parseInt(args[1] || 0, 10)
        const len = args[2] !== undefined ? parseInt(args[2], 10) : undefined
        return len !== undefined ? str.substring(start, start + len) : str.substring(start)
      }
      case 'LEFT': {
        const str = String(args[0] ?? '')
        const count = parseInt(args[1] || 0, 10)
        return str.substring(0, count)
      }
      case 'RIGHT': {
        const str = String(args[0] ?? '')
        const count = parseInt(args[1] || 0, 10)
        return str.substring(Math.max(0, str.length - count))
      }
      case 'TRIM':
        return String(args[0] ?? '').trim()
      case 'UPPER':
        return String(args[0] ?? '').toUpperCase()
      case 'LOWER':
        return String(args[0] ?? '').toLowerCase()
      case 'REPLACE':
        return String(args[0] ?? '').replaceAll(String(args[1] ?? ''), String(args[2] ?? ''))
      case 'LENGTH':
        if (Array.isArray(args[0])) return args[0].length
        return String(args[0] ?? '').length
      case 'PAD_LEFT': {
        const str = String(args[0] ?? '')
        const targetLen = parseInt(args[1] || 0, 10)
        const char = String(args[2] ?? '0')
        return str.padStart(targetLen, char)
      }
      case 'PAD_RIGHT': {
        const str = String(args[0] ?? '')
        const targetLen = parseInt(args[1] || 0, 10)
        const char = String(args[2] ?? ' ')
        return str.padEnd(targetLen, char)
      }

      // Logic & Conditions
      case 'IF':
        return Boolean(args[0]) ? args[1] : args[2]
      case 'IFS': {
        for (let i = 0; i < args.length - 1; i += 2) {
          if (Boolean(args[i])) return args[i + 1]
        }
        return args.length % 2 === 1 ? args[args.length - 1] : null
      }
      case 'AND':
        return args.every((a) => Boolean(a))
      case 'OR':
        return args.some((a) => Boolean(a))
      case 'NOT':
        return !Boolean(args[0])
      case 'COALESCE':
        for (const a of args) {
          if (a !== null && a !== undefined && a !== '') return a
        }
        return null
      case 'ISNULL':
      case 'IS_NULL': {
        const val = args[0]
        return val === null || val === undefined || val === 'null' || val === 'undefined'
      }
      case 'NOTNULL':
      case 'NOT_NULL':
      case 'ISNOTNULL':
      case 'IS_NOT_NULL': {
        const val = args[0]
        return val !== null && val !== undefined && val !== 'null' && val !== 'undefined'
      }
      case 'ISEMPTY':
      case 'IS_EMPTY':
      case 'ISBLANK':
      case 'IS_BLANK': {
        const val = args[0]
        if (val === null || val === undefined || val === 'null' || val === 'undefined') return true
        if (typeof val === 'string') return val.trim().length === 0
        if (Array.isArray(val)) return val.length === 0
        if (typeof val === 'object') return Object.keys(val).length === 0
        return false
      }
      case 'NOTEMPTY':
      case 'NOT_EMPTY':
      case 'ISNOTEMPTY':
      case 'IS_NOT_EMPTY':
      case 'NOTBLANK':
      case 'NOT_BLANK': {
        return !this.executeFunction('IS_EMPTY', args)
      }
      case 'ISNUMERIC':
      case 'IS_NUMERIC':
      case 'ISNUMBER':
      case 'IS_NUMBER': {
        const val = args[0]
        if (val === null || val === undefined || val === '') return false
        if (typeof val === 'number') return !isNaN(val) && isFinite(val)
        if (typeof val === 'string') {
          const trimmed = val.trim()
          if (trimmed === '') return false
          return !isNaN(Number(trimmed)) && !isNaN(parseFloat(trimmed)) && isFinite(Number(trimmed))
        }
        return false
      }
      case 'NOTNUMERIC':
      case 'NOT_NUMERIC':
      case 'IS_NOT_NUMERIC': {
        return !this.executeFunction('IS_NUMERIC', args)
      }
      case 'ISBOOLEAN':
      case 'IS_BOOLEAN':
      case 'ISBOOL':
      case 'IS_BOOL': {
        const val = args[0]
        if (typeof val === 'boolean') return true
        if (typeof val === 'string') {
          const s = val.trim().toLowerCase()
          return s === 'true' || s === 'false'
        }
        return false
      }
      case 'ISTEXT':
      case 'IS_TEXT':
      case 'ISSTRING':
      case 'IS_STRING': {
        return typeof args[0] === 'string'
      }
      case 'ISDATE':
      case 'IS_DATE': {
        const val = args[0]
        if (val === null || val === undefined || val === '') return false
        if (val instanceof Date) return !isNaN(val.getTime())
        if (typeof val === 'string' || typeof val === 'number') {
          const d = new Date(val)
          return !isNaN(d.getTime())
        }
        return false
      }
      case 'ISARRAY':
      case 'IS_ARRAY':
      case 'ISLIST':
      case 'IS_LIST': {
        return Array.isArray(args[0])
      }
      case 'ISOBJECT':
      case 'IS_OBJECT': {
        const val = args[0]
        return val !== null && typeof val === 'object' && !Array.isArray(val)
      }
      case 'BETWEEN': {
        const v = parseFloat(args[0])
        const min = parseFloat(args[1])
        const max = parseFloat(args[2])
        return v >= min && v <= max
      }
      case 'IN': {
        const item = args[0]
        const coll = Array.isArray(args[1]) ? args[1] : [args[1]]
        return coll.includes(item)
      }
      case 'SWITCH': {
        const testVal = args[0]
        for (let i = 1; i < args.length - 1; i += 2) {
          if (testVal == args[i]) return args[i + 1]
        }
        return args.length % 2 === 0 ? args[args.length - 1] : null
      }

      // Date & Time
      case 'NOW':
        return new Date().toISOString()
      case 'TODAY':
        return new Date().toISOString().split('T')[0]
      case 'ADD_DAYS': {
        const d = new Date(args[0])
        if (isNaN(d.getTime())) return args[0]
        d.setDate(d.getDate() + (parseInt(args[1], 10) || 0))
        return d.toISOString().split('T')[0]
      }
      case 'ADD_MONTHS': {
        const d = new Date(args[0])
        if (isNaN(d.getTime())) return args[0]
        d.setMonth(d.getMonth() + (parseInt(args[1], 10) || 0))
        return d.toISOString().split('T')[0]
      }
      case 'DATE_DIFF': {
        const d1 = new Date(args[0]).getTime()
        const d2 = new Date(args[1]).getTime()
        const unit = String(args[2] ?? 'days').toLowerCase()
        const diffMs = Math.abs(d2 - d1)
        if (unit === 'hours') return Math.floor(diffMs / (1000 * 60 * 60))
        if (unit === 'minutes') return Math.floor(diffMs / (1000 * 60))
        return Math.floor(diffMs / (1000 * 60 * 60 * 24))
      }
      case 'FORMAT_DATE': {
        const d = new Date(args[0])
        if (isNaN(d.getTime())) return args[0]
        const yyyy = d.getFullYear()
        const mm = String(d.getMonth() + 1).padStart(2, '0')
        const dd = String(d.getDate()).padStart(2, '0')
        return `${yyyy}-${mm}-${dd}`
      }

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
          const castRes = this.executeFunction('CAST', [val, targetType])
          return castRes !== null && castRes !== undefined ? castRes : fallback
        } catch {
          return args[2] !== undefined ? args[2] : null
        }
      }

      // Number & Currency
      case 'NUMBER_TO_WORDS':
      case 'NUM_TO_WORDS':
      case 'TO_WORDS':
      case 'NUMBER_IN_WORDS':
      case 'SPELL_NUMBER': {
        return numberToWords(args[0], args[1])
      }
      case 'FORMAT_NUMBER': {
        const num = parseFloat(args[0]) || 0
        const dec = parseInt(args[1] ?? 2, 10)
        return num.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec })
      }
      case 'FORMAT_CURRENCY': {
        const amt = parseFloat(args[0]) || 0
        const curr = String(args[1] ?? 'USD').toUpperCase()
        return amt.toLocaleString('en-US', { style: 'currency', currency: curr })
      }
      case 'PERCENT': {
        const ratio = parseFloat(args[0]) || 0
        const dec = parseInt(args[1] ?? 2, 10)
        return `${(ratio * 100).toFixed(dec)}%`
      }

      // JSON
      case 'JSON_PARSE':
        return typeof args[0] === 'string' ? JSON.parse(args[0]) : args[0]
      case 'JSON_STRINGIFY':
        return JSON.stringify(args[0], null, args[1] ? parseInt(args[1], 10) : undefined)
      case 'JSON_GET': {
        const obj = typeof args[0] === 'string' ? JSON.parse(args[0]) : args[0]
        const pathStr = String(args[1] ?? '').replace(/^\$\.?/, '')
        const parts = pathStr.split('.')
        let curr = obj
        for (const p of parts) {
          if (curr === null || curr === undefined) return null
          curr = curr[p]
        }
        return curr
      }

      // Collections & Arrays
      case 'COUNT':
        if (Array.isArray(args[0])) return args[0].length
        if (args[0] && typeof args[0] === 'object') return Object.keys(args[0]).length
        return 0
      case 'FIRST':
        return Array.isArray(args[0]) ? args[0][0] : null
      case 'LAST':
        return Array.isArray(args[0]) ? args[0][args[0].length - 1] : null
      case 'DISTINCT':
        return Array.isArray(args[0]) ? Array.from(new Set(args[0])) : [args[0]]
      case 'SORT': {
        const arr = Array.isArray(args[0]) ? [...args[0]] : []
        const dir = String(args[1] ?? 'ASC').toUpperCase()
        return arr.sort((a, b) => (dir === 'DESC' ? (b > a ? 1 : -1) : a > b ? 1 : -1))
      }
      case 'REVERSE':
        return Array.isArray(args[0]) ? [...args[0]].reverse() : []

      // DataTables
      case 'TABLE_SUM': {
        const rows = Array.isArray(args[0]) ? args[0] : []
        const col = String(args[1] ?? '')
        return rows.reduce((acc, row) => acc + (parseFloat(row[col]) || 0), 0)
      }
      case 'TABLE_AVG': {
        const rows = Array.isArray(args[0]) ? args[0] : []
        const col = String(args[1] ?? '')
        if (rows.length === 0) return 0
        const total = rows.reduce((acc, row) => acc + (parseFloat(row[col]) || 0), 0)
        return total / rows.length
      }

      // Validation
      case 'IS_EMAIL':
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(args[0] ?? ''))
      case 'IS_GUID':
        return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(String(args[0] ?? ''))

      // Encoding
      case 'BASE64_ENCODE':
        return btoa(String(args[0] ?? ''))
      case 'BASE64_DECODE':
        return atob(String(args[0] ?? ''))
      case 'URL_ENCODE':
        return encodeURIComponent(String(args[0] ?? ''))
      case 'URL_DECODE':
        return decodeURIComponent(String(args[0] ?? ''))

      // Files & Paths
      case 'PATH_JOIN':
        return args.map((s) => String(s ?? '').replace(/\\/g, '/').replace(/^\/|\/$/g, '')).filter(Boolean).join('/')
      case 'FILE_NAME': {
        const p = String(args[0] ?? '').replace(/\\/g, '/')
        return p.substring(p.lastIndexOf('/') + 1)
      }
      case 'FILE_EXTENSION': {
        const p = String(args[0] ?? '')
        const idx = p.lastIndexOf('.')
        return idx !== -1 ? p.substring(idx) : ''
      }
      case 'GET_DOCUMENT_PATH':
      case 'GET_DOCUMENTS_PATH': {
        const sub = args[0] ? String(args[0]).replace(/^[\\\/]/, '') : ''
        const base = this.systemPaths.documents || 'C:\\Users\\rathe\\OneDrive\\Documents'
        return sub ? `${base}\\${sub}` : base
      }
      case 'GET_DOWNLOAD_PATH':
      case 'GET_DOWNLOADS_PATH': {
        const sub = args[0] ? String(args[0]).replace(/^[\\\/]/, '') : ''
        const base = this.systemPaths.downloads || 'C:\\Users\\rathe\\Downloads'
        return sub ? `${base}\\${sub}` : base
      }
      case 'GET_ONEDRIVE_PATH': {
        const sub = args[0] ? String(args[0]).replace(/^[\\\/]/, '') : ''
        const base = this.systemPaths.onedrive || 'C:\\Users\\rathe\\OneDrive'
        return sub ? `${base}\\${sub}` : base
      }
      case 'GET_DESKTOP_PATH': {
        const sub = args[0] ? String(args[0]).replace(/^[\\\/]/, '') : ''
        const base = this.systemPaths.desktop || 'C:\\Users\\rathe\\OneDrive\\Desktop'
        return sub ? `${base}\\${sub}` : base
      }
      case 'GET_TEMP_PATH': {
        const sub = args[0] ? String(args[0]).replace(/^[\\\/]/, '') : ''
        const base = this.systemPaths.temp || 'C:\\Users\\rathe\\AppData\\Local\\Temp'
        return sub ? `${base}\\${sub}` : base
      }
      case 'GET_USER_PROFILE_PATH':
      case 'GET_HOME_PATH': {
        const sub = args[0] ? String(args[0]).replace(/^[\\\/]/, '') : ''
        const base = this.systemPaths.user_profile || 'C:\\Users\\rathe'
        return sub ? `${base}\\${sub}` : base
      }
      case 'GET_SPECIAL_FOLDER': {
        const name = String(args[0] ?? 'Documents').trim().toLowerCase()
        const sub = args[1] ? String(args[1]).replace(/^[\\\/]/, '') : ''
        let base = this.systemPaths.documents
        if (name.includes('download')) base = this.systemPaths.downloads
        else if (name.includes('onedrive') && name.includes('doc')) base = this.systemPaths.onedrive_documents || this.systemPaths.documents
        else if (name.includes('onedrive')) base = this.systemPaths.onedrive
        else if (name.includes('desktop')) base = this.systemPaths.desktop
        else if (name.includes('temp')) base = this.systemPaths.temp
        else if (name.includes('profile') || name.includes('home') || name.includes('user')) base = this.systemPaths.user_profile
        else base = this.systemPaths.documents
        return sub ? `${base}\\${sub}` : base
      }

      // Context
      case 'FLOW_ID':
        return '91664fdd-7ea2-4082-9902-279f52ab3be4'
      case 'RUN_ID':
        return `run-${Date.now().toString(16)}`
      case 'ENVIRONMENT':
        return 'DEV'
      case 'TENANT_ID':
        return '242c817b-d701-4583-8e29-c22c99b381e6'

      // System & Machine Runtime Context
      case 'GET_USERNAME':
      case 'USERNAME':
      case 'ACTIVE_USERNAME':
        return this.systemInfo.username || 'rathe'

      case 'GET_MACHINE_NAME':
      case 'MACHINENAME':
      case 'MACHINE_NAME':
      case 'GET_HOSTNAME':
      case 'HOSTNAME':
        return this.systemInfo.machine_name || 'WIN-I6SLI3GC46L'

      case 'GET_PID':
      case 'PID':
      case 'PROCESS_ID':
      case 'GET_PROCESS_ID':
        return this.systemInfo.pid || 195180

      case 'GET_OS_NAME':
      case 'OS_NAME':
        return this.systemInfo.os_name || 'Windows 11 Enterprise'

      case 'GET_ACTIVE_SERVICES':
      case 'ACTIVE_SERVICES':
      case 'GET_SERVICES':
        return this.systemInfo.active_services || []

      case 'SERVICE_IS_RUNNING':
      case 'IS_SERVICE_RUNNING':
      case 'HAS_SERVICE': {
        const query = String(args[0] ?? '').trim().toLowerCase()
        if (!query) return false
        const list = this.systemInfo.active_services || []
        return list.some((svc) => svc.toLowerCase() === query || svc.toLowerCase().includes(query))
      }

      // Financial
      case 'TAX_AMOUNT': {
        const sub = parseFloat(args[0]) || 0
        const rate = parseFloat(args[1]) || 0
        return Math.round(sub * rate * 100) / 100
      }

      default:
        throw new Error(`Unknown or unregistered function: ${fn}()`)
    }
  }

  private inferType(val: any): string {
    if (val === null || val === undefined) return 'Null'
    if (typeof val === 'boolean') return 'Boolean'
    if (typeof val === 'number') return Number.isInteger(val) ? 'Integer' : 'Decimal'
    if (typeof val === 'string') {
      if (/^\d{4}-\d{2}-\d{2}/.test(val)) return 'Date'
      return 'String'
    }
    if (Array.isArray(val)) return `Array (${val.length} items)`
    if (typeof val === 'object') return 'Object'
    return typeof val
  }

  private formatValue(val: any): string {
    if (val === null) return 'null'
    if (val === undefined) return 'undefined'
    if (typeof val === 'object') {
      try {
        return JSON.stringify(val, null, 2)
      } catch {
        return String(val)
      }
    }
    if (typeof val === 'number') {
      return Number.isInteger(val)
        ? String(val)
        : val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    }
    return String(val)
  }
}

// ==========================================
// Number to Words Implementation
// ==========================================

const ONES_WORDS = [
  '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
  'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'
]
const TENS_WORDS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety']
const SCALE_WORDS = ['', 'Thousand', 'Million', 'Billion', 'Trillion', 'Quadrillion']

const CURRENCY_DICTIONARY: Record<string, { majorSingular: string; majorPlural: string; minorSingular: string; minorPlural: string }> = {
  USD: { majorSingular: 'Dollar', majorPlural: 'Dollars', minorSingular: 'Cent', minorPlural: 'Cents' },
  EUR: { majorSingular: 'Euro', majorPlural: 'Euros', minorSingular: 'Cent', minorPlural: 'Cents' },
  GBP: { majorSingular: 'Pound', majorPlural: 'Pounds', minorSingular: 'Penny', minorPlural: 'Pence' },
  INR: { majorSingular: 'Rupee', majorPlural: 'Rupees', minorSingular: 'Paisa', minorPlural: 'Paise' },
  CAD: { majorSingular: 'Dollar', majorPlural: 'Dollars', minorSingular: 'Cent', minorPlural: 'Cents' },
  AUD: { majorSingular: 'Dollar', majorPlural: 'Dollars', minorSingular: 'Cent', minorPlural: 'Cents' },
  JPY: { majorSingular: 'Yen', majorPlural: 'Yen', minorSingular: 'Sen', minorPlural: 'Sen' },
}

function convertChunkToWords(num: number): string {
  let str = ''
  if (num >= 100) {
    str += ONES_WORDS[Math.floor(num / 100)] + ' Hundred'
    num %= 100
    if (num > 0) str += ' '
  }
  if (num >= 20) {
    str += TENS_WORDS[Math.floor(num / 10)]
    const rem = num % 10
    if (rem > 0) str += ' ' + ONES_WORDS[rem]
  } else if (num > 0) {
    str += ONES_WORDS[num]
  }
  return str
}

export function integerToWords(num: bigint | number): string {
  const nBig = typeof num === 'bigint' ? num : BigInt(Math.floor(Math.abs(Number(num))))
  if (nBig === 0n) return 'Zero'
  const parts: string[] = []
  let scaleIdx = 0
  let n = nBig
  while (n > 0n) {
    const chunk = Number(n % 1000n)
    if (chunk > 0) {
      const chunkStr = convertChunkToWords(chunk)
      const scale = SCALE_WORDS[scaleIdx]
      if (scale) {
        parts.unshift(`${chunkStr} ${scale}`)
      } else {
        parts.unshift(chunkStr)
      }
    }
    n = n / 1000n
    scaleIdx++
  }
  return parts.join(' ')
}

export function numberToWords(val: any, currency?: string): string {
  if (val === null || val === undefined || val === '') return ''
  const num = Number(val)
  if (isNaN(num)) return String(val)

  const isNegative = num < 0
  const absNum = Math.abs(num)
  let intPart = Math.floor(absNum)
  let fracPart = Math.round((absNum - intPart) * 100)
  if (fracPart === 100) {
    intPart += 1
    fracPart = 0
  }

  let intWords = integerToWords(intPart)
  if (isNegative) intWords = 'Negative ' + intWords

  const currCode = currency ? String(currency).trim().toUpperCase() : null
  if (currCode && CURRENCY_DICTIONARY[currCode]) {
    const info = CURRENCY_DICTIONARY[currCode]
    const majorUnit = intPart === 1 ? info.majorSingular : info.majorPlural
    let res = `${intWords} ${majorUnit}`
    if (fracPart > 0) {
      const minorWords = integerToWords(fracPart)
      const minorUnit = fracPart === 1 ? info.minorSingular : info.minorPlural
      res += ` and ${minorWords} ${minorUnit}`
    }
    return res
  }

  if (fracPart > 0) {
    return `${intWords} and ${fracPart}/100`
  }
  return intWords
}
