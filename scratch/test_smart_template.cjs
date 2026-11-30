const KNOWN_FUNCS = new Set([
  'SUM', 'AVG', 'MIN', 'MAX', 'ROUND', 'ABS', 'CONCAT', 'JOIN', 'SPLIT',
  'SUBSTRING', 'REPLACE', 'UPPER', 'LOWER', 'TRIM', 'IF', 'COALESCE',
  'NOW', 'TODAY', 'FORMAT_DATE', 'TO_STRING', 'TO_NUMBER', 'TO_DECIMAL',
  'TO_INTEGER', 'NUMBER_TO_WORDS', 'NUM_TO_WORDS', 'TO_WORDS',
  'NUMBER_IN_WORDS', 'SPELL_NUMBER', 'FORMAT_NUMBER', 'FORMAT_CURRENCY', 'PERCENT'
]);

function mockEvaluate(expr, vars) {
  expr = expr.trim();
  const m = expr.match(/^([a-zA-Z0-9_]+)\s*\((.*)\)$/);
  if (m) {
    const fn = m[1].toUpperCase();
    const args = m[2].split(',').map(a => {
      a = a.trim();
      if (vars[a] !== undefined) return vars[a];
      const num = Number(a);
      return isNaN(num) ? a : num;
    });
    if (fn === 'SUM') return args.reduce((acc, curr) => acc + (Number(curr) || 0), 0);
    if (fn === 'TO_STRING') return String(args[0] ?? '');
  }
  return expr;
}

function evaluateTemplateSmart(text, vars) {
  if (!text) return '';
  let curr = text;
  
  // Pass 1: Resolve inner leaf variable tokens: ${varName} where varName contains no '{' or '}' or '('
  for (let iter = 0; iter < 5; iter++) {
    let replacedAny = false;
    curr = curr.replace(/\$\{([a-zA-Z0-9_\.]+)\}/g, (match, varName) => {
      const clean = varName.replace(/^(Flow\.|Global\.|Variables\.|variables\.|arguments\.)/, '');
      if (vars[clean] !== undefined) {
        replacedAny = true;
        return String(vars[clean]);
      }
      return match;
    });
    if (!replacedAny) break;
  }
  
  // Pass 2: Evaluate full expressions wrapped in ${...} or {{...}}
  curr = curr.replace(/\$\{([^}]+)\}|\{\{([^}]+)\}\}/g, (match, p1, p2) => {
    const expr = (p1 || p2 || '').trim();
    if (!expr) return match;
    try {
      const res = mockEvaluate(expr, vars);
      if (res !== undefined && res !== null) return String(res);
    } catch {}
    return match;
  });
  
  // Pass 3: Evaluate standalone/embedded function calls: e.g. TO_STRING(700), SUM(1, 2)
  curr = curr.replace(/\b([a-zA-Z_][a-zA-Z0-9_]*)\s*\(([^)]*)\)/g, (match, fnName, argsRaw) => {
    if (KNOWN_FUNCS.has(fnName.toUpperCase())) {
      try {
        const res = mockEvaluate(fnName + '(' + argsRaw + ')', vars);
        if (res !== undefined && res !== null) return String(res);
      } catch {}
    }
    return match;
  });
  
  return curr;
}

const vars = { val1: 700, val2: 300 };

const input1 = 'Workflow execution step completed. Val1 - TO_STRING(700) , Val2 - TO_STRING(300) , - ${sum(${val1},300)}';
console.log('Result 1:', evaluateTemplateSmart(input1, vars));

const input2 = 'Workflow execution step completed. ${sum(${val1},${val2})}';
console.log('Result 2:', evaluateTemplateSmart(input2, vars));

const input3 = 'Workflow execution step completed. Val1 - TO_STRING(${val1}) , Val2 - TO_STRING(${val2})';
console.log('Result 3:', evaluateTemplateSmart(input3, vars));
