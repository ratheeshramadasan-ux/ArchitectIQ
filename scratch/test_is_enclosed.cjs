function isEnclosedByWrapper(str, open, close) {
  if (!str.startsWith(open) || !str.endsWith(close)) return false;
  let depth = 0;
  for (let i = 0; i < str.length; i++) {
    if (str.substr(i, open.length) === open) {
      depth++;
      i += open.length - 1;
    } else if (str.substr(i, close.length) === close) {
      depth--;
      if (depth === 0 && i < str.length - close.length) {
        return false; // Closed before end!
      }
    }
  }
  return depth === 0;
}

console.log('${sum(${val1}, 300)}:', isEnclosedByWrapper('${sum(${val1}, 300)}', '${', '}')); // true!
console.log('${val1} + ${val2}:', isEnclosedByWrapper('${val1} + ${val2}', '${', '}')); // false!
console.log('${val1}:', isEnclosedByWrapper('${val1}', '${', '}')); // true!
console.log('{{sum(1, 2)}}:', isEnclosedByWrapper('{{sum(1, 2)}}', '{{', '}}')); // true!
