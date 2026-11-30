// Test strip outer ${...} and template evaluation
function evaluateSubExpressionTest(expr, vars) {
  let clean = expr.trim();
  if (clean.startsWith('={') && clean.endsWith('}')) {
    clean = clean.slice(2, -1).trim();
  } else if (clean.startsWith('=') && !clean.startsWith('==')) {
    clean = clean.slice(1).trim();
  } else if (clean.startsWith('${') && clean.endsWith('}')) {
    clean = clean.slice(2, -1).trim();
  } else if (clean.startsWith('{{') && clean.endsWith('}}')) {
    clean = clean.slice(2, -2).trim();
  }

  // 1. Literal string
  if ((clean.startsWith('"') && clean.endsWith('"')) || (clean.startsWith("'") && clean.endsWith("'"))) {
    return clean.slice(1, -1);
  }
  // 2. Standalone number
  if (/^-?\d+(\.\d+)?$/.test(clean)) {
    return clean.includes('.') ? parseFloat(clean) : parseInt(clean, 10);
  }
  // 3. Plain variable token: ${var}
  const tokenMatch = clean.match(/^(\$\{([^}]+)\}|\$([a-zA-Z_][a-zA-Z0-9_]*))$/);
  if (tokenMatch) {
    const raw = tokenMatch[2] || tokenMatch[3] || '';
    return vars[raw] ?? clean;
  }
  // 4. Function call
  const fnMatch = clean.match(/^([a-zA-Z0-9_]+)\s*\((.*)\)$/);
  if (fnMatch) {
    const fn = fnMatch[1].toUpperCase();
    const argsRaw = fnMatch[2];
    const args = argsRaw.split(',').map(a => evaluateSubExpressionTest(a.trim(), vars));
    if (fn === 'SUM') return args.reduce((acc, curr) => acc + (parseFloat(curr) || 0), 0);
    if (fn === 'TO_STRING') return String(args[0] ?? '');
  }
  // 5. Binary operators
  if (clean.includes('+')) {
    const parts = clean.split('+');
    const left = evaluateSubExpressionTest(parts[0], vars);
    const right = evaluateSubExpressionTest(parts[1], vars);
    return (parseFloat(left) || 0) + (parseFloat(right) || 0);
  }
  // 6. Variable direct identifier
  if (vars[clean] !== undefined) {
    return vars[clean];
  }
  return clean;
}

const vars = { val1: 700, val2: 300 };

console.log('Test 1: ${sum(${val1},300)} ->', evaluateSubExpressionTest('${sum(${val1},300)}', vars));
console.log('Test 2: ${sum(${val1},${val2})} ->', evaluateSubExpressionTest('${sum(${val1},${val2})}', vars));
console.log('Test 3: ${TO_STRING(${val1})} ->', evaluateSubExpressionTest('${TO_STRING(${val1})}', vars));
console.log('Test 4: ${val1} + ${val2} ->', evaluateSubExpressionTest('${val1} + ${val2}', vars));
console.log('Test 5: sum(val1, 300) ->', evaluateSubExpressionTest('sum(val1, 300)', vars));
