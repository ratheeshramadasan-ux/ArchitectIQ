function testEvalTemplate(text) {
  return text.replace(/\$\{([^}]+)\}|\{\{([^}]+)\}\}|\$\(([^)]+)\)|\$\{([^)]+)\)/g, (match, p1, p2, p3, p4) => {
    const expr = (p1 || p2 || p3 || p4 || '').trim();
    console.log('Matched expr:', JSON.stringify(expr), '| match:', JSON.stringify(match));
    return match;
  });
}
const res = testEvalTemplate('Workflow execution step completed. ${sum(${val1},${val2})}');
console.log('Final Result:', res);
