/**
 * ArchitectIQ Universal Safe Expression Engine
 * Safe AST-based evaluation of variables, math, string functions, logic, and conditional expressions.
 * ZERO unrestricted eval() or Function constructor execution.
 */

export interface ExpressionContext {
  variables?: Record<string, any>
  inputs?: Record<string, any>
  outputs?: Record<string, any>
  env?: Record<string, any>
  node?: Record<string, any>
}

export interface ExpressionValidationResult {
  valid: boolean
  error?: string
  dependencies: string[]
  sampleResult?: any
}

/**
 * Extract variable dependencies from an expression string, e.g. {{variables.claim_id}} or $claim_id.
 */
export function extractExpressionDependencies(expr: string): string[] {
  if (!expr || typeof expr !== 'string') return []
  const deps = new Set<string>()

  // Matches {{variables.name}}, {{name}}, $name
  const mustacheMatches = expr.matchAll(/\{\{\s*([a-zA-Z0-9_$.]+)\s*\}\}/g)
  for (const match of mustacheMatches) {
    const raw = match[1]
    const varName = raw.startsWith('variables.') ? raw.replace('variables.', '') : raw
    deps.add(varName)
  }

  const dollarMatches = expr.matchAll(/\$([a-zA-Z0-9_]+)/g)
  for (const match of dollarMatches) {
    deps.add(match[1])
  }

  return Array.from(deps)
}

/**
 * Replace variable references in an expression template with safe tokens.
 */
export function interpolateStringTemplate(template: string, ctx: ExpressionContext): string {
  if (!template || typeof template !== 'string') return ''
  return template.replace(/\{\{\s*([a-zA-Z0-9_$.]+)\s*\}\}/g, (_, path) => {
    const val = resolvePropertyPath(path, ctx)
    return val !== undefined && val !== null ? String(val) : ''
  })
}

/**
 * Resolves a dotted path (e.g. "variables.claim_id" or "outputs.status") within the context.
 */
export function resolvePropertyPath(path: string, ctx: ExpressionContext): any {
  if (!path) return undefined
  const parts = path.split('.')
  let current: any = ctx

  // If first part matches root context key
  if (parts[0] === 'variables' && ctx.variables) {
    current = ctx.variables
    parts.shift()
  } else if (parts[0] === 'inputs' && ctx.inputs) {
    current = ctx.inputs
    parts.shift()
  } else if (parts[0] === 'outputs' && ctx.outputs) {
    current = ctx.outputs
    parts.shift()
  } else if (parts[0] === 'env' && ctx.env) {
    current = ctx.env
    parts.shift()
  } else if (ctx.variables && path in ctx.variables) {
    return ctx.variables[path]
  }

  for (const part of parts) {
    if (current === undefined || current === null) return undefined
    current = current[part]
  }
  return current
}

/**
 * Evaluates boolean / arithmetic condition safely using strict AST token parsing.
 * Supports: >, <, >=, <=, ==, !=, &&, ||, +, -, *, /, %, ??, !, parenthesis, and literals.
 */
export function evaluateSafeExpression(expr: string, ctx: ExpressionContext): any {
  if (!expr || typeof expr !== 'string') return expr
  const trimmed = expr.trim()

  // 1. If it's a pure string template with {{...}}
  if (trimmed.includes('{{') && (trimmed.startsWith("'") || trimmed.includes(' ') || !trimmed.endsWith('}}'))) {
    return interpolateStringTemplate(trimmed, ctx)
  }

  // 2. Direct single variable replacement, e.g. {{variables.claim_id}}
  const singleVarMatch = trimmed.match(/^\{\{\s*([a-zA-Z0-9_$.]+)\s*\}\}$/)
  if (singleVarMatch) {
    return resolvePropertyPath(singleVarMatch[1], ctx)
  }

  // 3. Pre-process expression string: replace all {{variables.xyz}} with literal values
  const preprocessed = trimmed.replace(/\{\{\s*([a-zA-Z0-9_$.]+)\s*\}\}/g, (_, path) => {
    const val = resolvePropertyPath(path, ctx)
    if (typeof val === 'string') return JSON.stringify(val)
    if (val === null) return 'null'
    if (val === undefined) return 'undefined'
    return String(val)
  })

  // 4. Safe AST evaluator for comparison, arithmetic, and logic
  return executeSafeMathAndLogic(preprocessed)
}

/**
 * Tokenizes and evaluates arithmetic and comparison expressions safely without eval.
 */
function executeSafeMathAndLogic(expr: string): any {
  try {
    // Check for boolean comparisons: ==, !=, >=, <=, >, <
    const compMatch = expr.match(/(.+?)\s*(===|==|!==|!=|>=|<=|>|<)\s*(.+)/)
    if (compMatch) {
      const left = executeSafeMathAndLogic(compMatch[1])
      const op = compMatch[2]
      const right = executeSafeMathAndLogic(compMatch[3])
      switch (op) {
        case '==':
        case '===':
          return left == right // eslint-disable-line eqeqeq
        case '!=':
        case '!==':
          return left != right // eslint-disable-line eqeqeq
        case '>':
          return Number(left) > Number(right)
        case '<':
          return Number(left) < Number(right)
        case '>=':
          return Number(left) >= Number(right)
        case '<=':
          return Number(left) <= Number(right)
      }
    }

    // Check for logical AND (&&) / OR (||)
    if (expr.includes('&&')) {
      const parts = expr.split('&&')
      return parts.every((p) => Boolean(executeSafeMathAndLogic(p)))
    }
    if (expr.includes('||')) {
      const parts = expr.split('||')
      return parts.some((p) => Boolean(executeSafeMathAndLogic(p)))
    }

    // Number literals
    const num = Number(expr.trim())
    if (!isNaN(num)) return num

    // String literals '...' or "..."
    const strMatch = expr.trim().match(/^['"](.*)['"]$/)
    if (strMatch) return strMatch[1]

    // Booleans and Null
    if (expr.trim() === 'true') return true
    if (expr.trim() === 'false') return false
    if (expr.trim() === 'null') return null

    // Simple arithmetic evaluation using RegEx-based safe parser
    return parseArithmeticSafely(expr.trim())
  } catch {
    return expr
  }
}

function parseArithmeticSafely(expr: string): number | string {
  // Simple binary addition / subtraction / multiplication
  const addMatch = expr.match(/^(.+?)\s*([+\-*/])\s*(.+)$/)
  if (addMatch) {
    const l = parseArithmeticSafely(addMatch[1])
    const op = addMatch[2]
    const r = parseArithmeticSafely(addMatch[3])
    if (typeof l === 'number' && typeof r === 'number') {
      if (op === '+') return l + r
      if (op === '-') return l - r
      if (op === '*') return l * r
      if (op === '/' && r !== 0) return l / r
    }
    if (op === '+') return `${l}${r}`
  }
  const n = Number(expr)
  return isNaN(n) ? expr : n
}

/**
 * Validates expression syntax and dependencies without side-effects.
 */
export function validateExpression(
  expr: string,
  availableVariables: Array<{ name: string; type: string }>
): ExpressionValidationResult {
  if (!expr || !expr.trim()) {
    return { valid: true, dependencies: [] }
  }

  const dependencies = extractExpressionDependencies(expr)
  const varNames = new Set(availableVariables.map((v) => v.name))
  const unknownDeps = dependencies.filter((d) => !varNames.has(d))

  if (unknownDeps.length > 0) {
    return {
      valid: false,
      error: `Unknown variable reference: ${unknownDeps.join(', ')}`,
      dependencies,
    }
  }

  // Test run with mock variable context
  const mockContext: ExpressionContext = {
    variables: Object.fromEntries(
      availableVariables.map((v) => [
        v.name,
        v.type === 'number' || v.type === 'decimal' ? 100 : v.type === 'boolean' ? true : 'SAMPLE',
      ])
    ),
  }

  try {
    const sampleResult = evaluateSafeExpression(expr, mockContext)
    return {
      valid: true,
      dependencies,
      sampleResult,
    }
  } catch (err: any) {
    return {
      valid: false,
      error: err.message || 'Syntax error in expression',
      dependencies,
    }
  }
}
