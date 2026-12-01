// Syntax-checks JSX/TSX files without a build:  node scripts/check-jsx.cjs <file> [<file>...]
// Cards share one generated registry, so a half-written card file would break every dev server that imports it.
// Check a card with this BEFORE it is saved into src/design-system/cards/ (or right after writing it, then fix at once).
const fs = require('fs');
const ts = require('typescript');

let bad = 0;
for (const file of process.argv.slice(2)) {
  const src = fs.readFileSync(file, 'utf8');
  const out = ts.transpileModule(src, {
    fileName: file,
    reportDiagnostics: true,
    compilerOptions: { jsx: ts.JsxEmit.Preserve, target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.ESNext, allowJs: true },
  });
  const errs = (out.diagnostics || []).filter((d) => d.category === ts.DiagnosticCategory.Error);
  if (errs.length) {
    bad++;
    for (const d of errs) {
      const pos = d.file && d.start != null ? d.file.getLineAndCharacterOfPosition(d.start) : { line: 0, character: 0 };
      console.log(`${file}:${pos.line + 1}:${pos.character + 1}  ${ts.flattenDiagnosticMessageText(d.messageText, '\n')}`);
    }
  } else console.log(`ok  ${file}`);
}
process.exit(bad ? 1 : 0);
