/**
 * ArchitectIQ Identifier Refactoring Engine
 * Recursively cascades variable and argument renames across canvas nodes, edges,
 * bindings, expressions, conditions, and tab definitions.
 */

export function refactorIdentifierInObject(
  obj: any,
  oldName: string,
  newName: string,
  isArgument: boolean = false
): any {
  if (obj === null || obj === undefined) return obj

  if (typeof obj === 'string') {
    if (!obj || !oldName || !newName || oldName === newName) return obj

    let res = obj
    const prefix = isArgument ? 'arguments' : 'variables'
    const shortPrefix = isArgument ? 'args' : 'vars'

    // 1. Explicit namespace references: variables.myVar -> variables.myNewVar
    const prefixRegex = new RegExp(`\\b${prefix}\\.${oldName}\\b`, 'g')
    res = res.replace(prefixRegex, `${prefix}.${newName}`)

    const shortPrefixRegex = new RegExp(`\\b${shortPrefix}\\.${oldName}\\b`, 'g')
    res = res.replace(shortPrefixRegex, `${shortPrefix}.${newName}`)

    // 2. Interpolation syntax: {{variables.myVar}} or {{myVar}} or ${myVar}
    const templateVarRegex = new RegExp(`\\{\\{variables\\.${oldName}\\}\\}`, 'g')
    res = res.replace(templateVarRegex, `{{variables.${newName}}}`)

    const templateArgRegex = new RegExp(`\\{\\{arguments\\.${oldName}\\}\\}`, 'g')
    res = res.replace(templateArgRegex, `{{arguments.${newName}}}`)

    const templateShortRegex = new RegExp(`\\{\\{${oldName}\\}\\}`, 'g')
    res = res.replace(templateShortRegex, `{{${newName}}}`)

    const boundRegex = new RegExp(`\\$\\{${oldName}\\}`, 'g')
    res = res.replace(boundRegex, `\${${newName}}`)

    // 3. Word boundary in conditions and expressions (e.g. "amount_usd <= 2500" -> "claim_amount_usd <= 2500")
    // Ensure we don't replace if it's already part of the newName or another identifier
    const wordRegex = new RegExp(`\\b${oldName}\\b`, 'g')
    res = res.replace(wordRegex, newName)

    return res
  }

  if (Array.isArray(obj)) {
    return obj.map((item) => refactorIdentifierInObject(item, oldName, newName, isArgument))
  }

  if (typeof obj === 'object') {
    const next: Record<string, any> = {}
    for (const [key, val] of Object.entries(obj)) {
      const nextKey = key === oldName ? newName : key
      next[nextKey] = refactorIdentifierInObject(val, oldName, newName, isArgument)
    }
    return next
  }

  return obj
}

export function refactorGraphIdentifiers(
  nodes: any[],
  edges: any[],
  oldName: string,
  newName: string,
  isArgument: boolean = false
): { updatedNodes: any[]; updatedEdges: any[]; nodesChanged: number; edgesChanged: number } {
  let nodesChanged = 0
  let edgesChanged = 0

  const updatedNodes = nodes.map((node) => {
    const prevStr = JSON.stringify(node.data)
    const nextData = refactorIdentifierInObject(node.data, oldName, newName, isArgument)
    if (JSON.stringify(nextData) !== prevStr) {
      nodesChanged++
    }
    return { ...node, data: nextData }
  })

  const updatedEdges = edges.map((edge) => {
    const prevStr = JSON.stringify(edge.data) + String(edge.label || '')
    const nextData = refactorIdentifierInObject(edge.data, oldName, newName, isArgument)
    const nextLabel = edge.label ? refactorIdentifierInObject(edge.label, oldName, newName, isArgument) : edge.label
    if (JSON.stringify(nextData) + String(nextLabel || '') !== prevStr) {
      edgesChanged++
    }
    return { ...edge, label: nextLabel, data: nextData }
  })

  return { updatedNodes, updatedEdges, nodesChanged, edgesChanged }
}
