// Ports the 35 "M3 Library (Phase B)" proof cards of the source design system into the project's /design-system page.
//
//   node scripts/gen-ds-library-cards.mjs [path/to/Enterprise M3 Design System]
//   node scripts/gen-ds-card-registry.mjs            (afterwards: registers every file in src/design-system/cards/)
//
// Reads the manifest cards whose path starts with "library/" (34 under library/src/<group>/*.card.html plus
// library/proof/allbuttons/all-buttons.html) and writes ONE file per card into src/design-system/cards/, named by the manifest
// id with "/" as "__":
//   library/src/actions/button  ->  cards/library__src__actions__button.jsx
//
// The conversion is mechanical (no hand edits, so it can be re-run at any time). A source card is an HTML shell + a <style> + ONE
// plain <script> that builds the demo with React.createElement against the UMD globals. The script is parsed with the TypeScript
// parser (JS mode) and rewritten by position, never by regex over free text:
//
//   var NS = window.EnterpriseM3DesignSystem_f15523 || {}   removed       (NS is `import * as NS from '@/design-system'`)
//   root = document.getElementById('root')                  root = { innerHTML: '' }   (the "bundle missing" fallback becomes harmless)
//   M3Theme.get('light')                                    { theme: <useM3Theme()>, colorScheme: 'light' }  (the card follows the shell mode)
//   document.documentElement.setAttribute(...)              removed       (the shell owns data-mui-color-scheme)
//   ReactDOM.createRoot(root).render(X)                     return (X);   (a top-level `render();` that wraps it becomes `return render();`)
//   window.<name>                                           (typeof window !== 'undefined' ? window.<name> : undefined)
//   './assets/<file>.png'                                   a bundled static import of the same file from src/design-system/src/<group>/assets/
//                                                           (carousel, assistive); the generator stops if the file is not in the project
//   MaterialUI.Experimental_CssVarsProvider                 shim: pass-through. The shell's DsThemeScope already provides the CssVarsProvider +
//                                                           M3ThemeProvider in the shell's mode.
//   MaterialUI.CssBaseline                                  shim: a <style> that applies CssBaseline's body rules (theme body1 typography, bold
//                                                           weight) to .ds-card only; a global CssBaseline would restyle the docs shell.
//   MaterialUI.useTheme                                     useM3Theme
//   anything else touching document / window / ReactDOM / M3Theme / MaterialUI   -> the generator STOPS and names it, so nothing is
//                                                           silently dropped.
//
// The <style> is scoped under .ds-card (scripts/lib/scope-css.mjs) and preceded by PAGE_ENV: the source pages are bare documents (browser
// defaults, no Tailwind preflight) while the card now lives inside the shell, so form-control fonts, svg/img display, border colours and
// -- for the three cards that never mount CssBaseline (datatable, drawer, navdrawer) -- the browser's own body font and content-box
// sizing are re-established inside .ds-card. UA_PARITY = false turns that off.
//
// all-buttons.html loads ./all-buttons.jsx through Babel-standalone and fetches the library sources at run time; it gets its own
// (equally mechanical) conversion: the module loader is dropped (L = the real library namespace), `MaterialUI.useTheme()` becomes
// `useM3Theme()`, the proof-harness flag (data-proof-ready) is removed, and the async start() IIFE becomes the Card component.
//
// Source defects are reported, never hidden: carousel.card.html has an unbalanced parenthesis (the page throws a SyntaxError and renders
// blank) and all-buttons' loader omits m3-motion.js (every M3 component throws, blank page). The TypeScript parser's recovery / the real
// library make the port render the intended demo; the generator prints a NOTE for each and writes it into the file header.
//
// Every generated file is syntax-checked (the same TypeScript transpile as scripts/check-jsx.cjs) BEFORE it is written, and checked
// for colour literals with the source's own classifier; a file that fails either check is not written.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { scopeCss } from './lib/scope-css.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = process.argv[2] || 'D:/dev/design system/Enterprise M3 Design System';
const OUT_DIR = path.join(root, 'src/design-system/cards');
const manifest = JSON.parse(fs.readFileSync(path.join(SRC, '_ds_manifest.json'), 'utf8'));

const idOf = (p) => p.replace(/\.card\.html$|\.html$/, '');
const fileOf = (id) => id.split('/').join('__') + '.jsx';
const readText = (p) => fs.readFileSync(p, 'utf8').replace(/\r\n?/g, '\n');

// ---------------------------------------------------------------------------------------------------------------- AST helpers
const parse = (id, code, jsx) =>
  ts.createSourceFile(id + (jsx ? '.jsx' : '.js'), code, ts.ScriptTarget.ES2020, true, jsx ? ts.ScriptKind.JSX : ts.ScriptKind.JS);

class Rewriter {
  constructor(id, code, sf) { this.id = id; this.code = code; this.sf = sf; this.edits = []; this.problems = []; this.skipped = new Set(); }
  at(node) { const p = this.sf.getLineAndCharacterOfPosition(node.getStart(this.sf)); return `${p.line + 1}:${p.character + 1}`; }
  text(node) { return this.code.slice(node.getStart(this.sf), node.end); }
  replace(start, end, text) { this.edits.push({ start, end, text }); }
  replaceNode(node, text) { this.replace(node.getStart(this.sf), node.end, text); }
  /** Removes a whole statement together with the blank space it leaves on its own line. */
  removeStatement(node) {
    let s = node.getStart(this.sf), e = node.end;
    while (s > 0 && (this.code[s - 1] === ' ' || this.code[s - 1] === '\t')) s--;
    if (this.code[e] === '\n') e++;
    this.replace(s, e, '');
    this.skipped.add(node);
  }
  problem(node, msg) { this.problems.push(`${this.id}:${this.at(node)}  ${msg}`); }
  apply() {
    const edits = [...this.edits].sort((a, b) => a.start - b.start || a.end - b.end);
    for (let i = 1; i < edits.length; i++) {
      if (edits[i].start < edits[i - 1].end) throw new Error(`${this.id}: overlapping edits at ${edits[i].start}`);
    }
    let out = '', pos = 0;
    for (const e of edits) { out += this.code.slice(pos, e.start) + e.text; pos = e.end; }
    return out + this.code.slice(pos);
  }
}

const isId = (n, name) => ts.isIdentifier(n) && n.text === name;
const isProp = (n, obj, name) => ts.isPropertyAccessExpression(n) && isId(n.expression, obj) && n.name.text === name;
const isCall = (n, obj, name) => ts.isCallExpression(n) && isProp(n.expression, obj, name);
const str = (n) => (n && (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) ? n.text : null);

/** document.documentElement.setAttribute('<name>', ...) as an expression statement. */
function docSetAttr(stmt) {
  if (!ts.isExpressionStatement(stmt)) return null;
  const c = stmt.expression;
  if (!ts.isCallExpression(c) || !ts.isPropertyAccessExpression(c.expression) || c.expression.name.text !== 'setAttribute') return null;
  const target = c.expression.expression;
  if (!(ts.isPropertyAccessExpression(target) && isId(target.expression, 'document') && target.name.text === 'documentElement')) return null;
  return str(c.arguments[0]);
}

/** ReactDOM.createRoot(root).render(X) -> X node, or null. */
function reactDomRender(call) {
  if (!ts.isCallExpression(call) || !ts.isPropertyAccessExpression(call.expression) || call.expression.name.text !== 'render') return null;
  const inner = call.expression.expression;
  if (!isCall(inner, 'ReactDOM', 'createRoot')) return null;
  if (call.arguments.length !== 1) return null;
  return call.arguments[0];
}

// `window.M3Theme` is only ever tested for presence ("is the theme loaded?"); the hook's theme is that same object, so on the server (no
// window) it stands in for it and the card renders the same markup there as in the browser (no hydration mismatch). Other globals: undefined.
const WINDOW_GUARD = (name) => `(typeof window !== 'undefined' ? window.${name} : ${name === 'M3Theme' ? '__theme' : 'undefined'})`;

/**
 * Generic rewrites shared by both conversions, applied from `start` (the whole file or one function body).
 * Anything touching document / window / ReactDOM / M3Theme / MaterialUI that is not understood is reported, never dropped.
 */
function rewriteCommon(rw, ctx, start = rw.sf) {
  const usedGlobals = { MaterialUI: false, theme: false };
  const visit = (node) => {
    if (rw.skipped.has(node)) return;

    // M3Theme.get('light')
    if (isCall(node, 'M3Theme', 'get')) {
      if (node.arguments.length === 1 && str(node.arguments[0]) === 'light') {
        rw.replaceNode(node, "{ theme: __theme, colorScheme: 'light' }");
        usedGlobals.theme = true;
      } else rw.problem(node, 'M3Theme.get() with an argument other than \'light\'');
      return;
    }

    // document.getElementById('root') as the initializer of `root`
    if (isCall(node, 'document', 'getElementById')) {
      if (str(node.arguments[0]) === 'root' && ts.isVariableDeclaration(node.parent) && isId(node.parent.name, 'root') && node.parent.initializer === node) {
        rw.replaceNode(node, "{ innerHTML: '' }");
      } else rw.problem(node, 'document.getElementById(...) other than the root bootstrap: ' + rw.text(node));
      return;
    }

    // document.documentElement.setAttribute(...) statements
    if (ts.isExpressionStatement(node) && docSetAttr(node) !== null) {
      const attr = docSetAttr(node);
      if (attr === 'data-mui-color-scheme' || (ctx.dropAttrs || []).includes(attr)) rw.removeStatement(node);
      else rw.problem(node, `document.documentElement.setAttribute('${attr}', ...) is not a known statement`);
      return;
    }

    // var NS = window.EnterpriseM3DesignSystem_f15523 || {};
    if (ts.isVariableStatement(node)) {
      const decls = node.declarationList.declarations;
      const ns = decls.find((d) => isId(d.name, 'NS'));
      if (ns) {
        const init = ns.initializer && rw.text(ns.initializer).replace(/\s+/g, ' ');
        if (decls.length === 1 && init === 'window.EnterpriseM3DesignSystem_f15523 || {}') { rw.removeStatement(node); return; }
        rw.problem(node, 'unexpected NS bootstrap: ' + rw.text(node));
        return;
      }
    }

    // ReactDOM.createRoot(root).render(X)
    if (ts.isExpressionStatement(node)) {
      const arg = reactDomRender(node.expression);
      if (arg) {
        const s = node.getStart(rw.sf), e = node.end;
        rw.replace(s, arg.getStart(rw.sf), 'return (');
        rw.replace(arg.end, e, ');');
        ctx.renderFns?.add(enclosingFunction(node));
        ctx.rendered = (ctx.rendered || 0) + 1;
        visit(arg);
        return;
      }
    }

    // './assets/<file>' (a URL relative to the card page) -> a bundled static import of the same file from the ported library
    if (ts.isStringLiteral(node) && /^\.\/assets\/[\w.-]+\.(png|jpe?g|webp|gif|svg)$/i.test(node.text)) {
      const file = node.text.slice('./assets/'.length);
      const rel = path.posix.join('src/design-system', path.posix.dirname(ctx.srcPath).replace(/^library\//, ''), 'assets', file);
      if (!fs.existsSync(path.join(root, rel))) { rw.problem(node, `asset ${node.text} has no counterpart at ${rel}`); return; }
      ctx.assets = ctx.assets || new Map();
      if (!ctx.assets.has(rel)) ctx.assets.set(rel, `__asset${ctx.assets.size}`);
      rw.replaceNode(node, `${ctx.assets.get(rel)}.src`);
      return;
    }

    // window.<name>
    if (ts.isPropertyAccessExpression(node) && isId(node.expression, 'window')) {
      rw.replaceNode(node, WINDOW_GUARD(node.name.text));
      return;
    }
    if (isId(node, 'window') && !(ts.isPropertyAccessExpression(node.parent) && node.parent.expression === node)
        && !(ts.isTypeOfExpression(node.parent))) {
      rw.problem(node, 'bare `window` reference');
    }

    // MaterialUI.<member>
    if (ts.isPropertyAccessExpression(node) && isId(node.expression, 'MaterialUI')) {
      usedGlobals.MaterialUI = true;
      if (!['Experimental_CssVarsProvider', 'CssBaseline', 'useTheme'].includes(node.name.text)) rw.problem(node, 'MaterialUI.' + node.name.text + ' has no shim');
      return;
    }
    if (isId(node, 'MaterialUI')) {
      // `const { Experimental_CssVarsProvider: X, CssBaseline } = MaterialUI;`
      usedGlobals.MaterialUI = true;
      if (!(ts.isVariableDeclaration(node.parent) && node.parent.initializer === node)) rw.problem(node, 'MaterialUI used as a value: ' + rw.text(node.parent));
      return;
    }

    ts.forEachChild(node, visit);
  };
  visit(start);

  // Remaining identifiers that must not survive.
  const sweep = (node) => {
    if (rw.skipped.has(node)) return;
    if (ts.isIdentifier(node)) {
      const n = node.text;
      const p = node.parent;
      const isMember = p && ts.isPropertyAccessExpression(p) && p.name === node;
      const isKey = p && ts.isPropertyAssignment(p) && p.name === node;
      if (!isMember && !isKey && ['document', 'ReactDOM', 'M3Theme'].includes(n)) {
        // handled ones were replaced as a whole, so any hit here is something else
        const handled = rw.edits.some((e) => e.start <= node.getStart(rw.sf) && node.end <= e.end);
        if (!handled) rw.problem(node, `unhandled use of \`${n}\`: ${rw.text(p || node).slice(0, 100)}`);
      }
    }
    ts.forEachChild(node, sweep);
  };
  sweep(start);
  return usedGlobals;
}

function enclosingFunction(node) {
  for (let p = node.parent; p; p = p.parent) if (ts.isFunctionDeclaration(p) || ts.isFunctionExpression(p) || ts.isArrowFunction(p)) return p;
  return null;
}

// ---------------------------------------------------------------------------------------------------------------- shell + shims
// The source calls the MUI UMD global. The shell's DsThemeScope already provides the CssVarsProvider + M3ThemeProvider (in the shell's
// mode), so the provider is pass-through. MUI's CssBaseline styles <html>/<body>; the card is not a page, so the same rules (the theme's
// body1 typography + the bold weight) are scoped to .ds-card instead of restyling the docs shell.
const SHIM = `// The source calls the MUI UMD global. The shell's DsThemeScope already provides the CssVarsProvider + M3ThemeProvider (in the
// shell's mode), so the provider is pass-through. CssBaseline's body typography is applied to .ds-card only (a global one would
// restyle the docs shell).
const MaterialUI = {
  Experimental_CssVarsProvider: function ShellScope(props) { return React.createElement(React.Fragment, null, props.children); },
  CssBaseline: function ScopedBaseline() {
    const t = useM3Theme();
    const b = t.typography.body1;
    const rules = '.ds-card{font-family:' + b.fontFamily + ';font-weight:' + b.fontWeight + ';font-size:' + b.fontSize + ';line-height:' + b.lineHeight
      + ';letter-spacing:' + b.letterSpacing + ';-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale}'
      + '.ds-card strong,.ds-card b{font-weight:' + t.typography.fontWeightBold + '}';
    return React.createElement('style', { dangerouslySetInnerHTML: { __html: rules } });
  },
  useTheme: useM3Theme,
};`;

// The source pages are plain documents: browser defaults, no Tailwind preflight, no design-token base.css, and (for the three cards that
// do not mount MUI's CssBaseline) the browser's own body font and content-box sizing. The shell's global reset would otherwise change
// form-control fonts, heading / paragraph margins and wrapping (tokens/base.css sets `text-wrap:pretty`), list styles, svg/img display and
// body typography, so the card re-establishes the source page's environment inside .ds-card. `revert` is used wherever the browser's own
// value is wanted: it rolls the property back to the user-agent stylesheet, whatever reset sits above it.
// :where() keeps these at the specificity of the reset they undo (and below any class), so a rule the card or the library sets still wins.
// Set UA_PARITY = false to port the cards without it (they then inherit the shell's typography and reset).
const UA_PARITY = true;
const PAGE_ENV = (hasBaseline) => [
  // body: with CssBaseline the font comes from the theme (the ScopedBaseline shim); without it the document is on the UA default.
  '.ds-card{font:initial;letter-spacing:normal;font-synthesis:initial}',
  ':where(.ds-card) *,:where(.ds-card) *::before,:where(.ds-card) *::after,:where(.ds-card) table{border-color:currentcolor}',
  ':where(.ds-card) button,:where(.ds-card) input,:where(.ds-card) select,:where(.ds-card) textarea,:where(.ds-card) optgroup{font:revert;letter-spacing:revert;color:revert}',
  ':where(.ds-card) button{padding:revert}',
  ':where(.ds-card) :is(h1,h2,h3,h4,h5,h6,p){margin:revert;font-size:revert;font-weight:revert;text-wrap:revert}',
  ':where(.ds-card) :is(ul,ol,menu){margin:revert;padding:revert;list-style:revert}',
  ':where(.ds-card) :is(svg,img){display:revert;vertical-align:revert}',
  ':where(.ds-card) img{max-width:revert}',
  ...(hasBaseline ? [] : [
    ':where(.ds-card) *,:where(.ds-card) *::before,:where(.ds-card) *::after{box-sizing:content-box}',
    ':where(.ds-card) button,:where(.ds-card) select,:where(.ds-card) input[type=button],:where(.ds-card) input[type=submit],:where(.ds-card) input[type=reset]{box-sizing:border-box}',
  ]),
].join('\n');

function indent(code, by) {
  if (code.includes('`')) return code; // never re-indent inside a template literal
  return code.split('\n').map((l) => (l.length ? by + l : l)).join('\n');
}

/**
 * The TypeScript parser recovers from syntax errors, so a source script that the browser rejects (and therefore never rendered) would be
 * converted silently. Report every such error; the generated file states it in its header and the generator prints it.
 */
function sourceSyntaxNotes(id, code, jsx) {
  const out = ts.transpileModule(code, { fileName: id + (jsx ? '.jsx' : '.js'), reportDiagnostics: true,
    compilerOptions: { jsx: ts.JsxEmit.Preserve, target: ts.ScriptTarget.ES2020, allowJs: true } });
  return (out.diagnostics || []).filter((d) => d.category === ts.DiagnosticCategory.Error).map((d) => {
    const pos = d.file && d.start != null ? d.file.getLineAndCharacterOfPosition(d.start) : { line: 0, character: 0 };
    return `source script line ${pos.line + 1}:${pos.character + 1}: ${ts.flattenDiagnosticMessageText(d.messageText, ' ')} — the browser rejects the source page, `
      + `so it never rendered; the parser's recovery closes the expression and the port renders the intended demo`;
  });
}
const NOTES = new Map(); // card id -> [note] (printed in the summary)
const note = (id, text) => { if (!NOTES.has(id)) NOTES.set(id, []); NOTES.get(id).push(text); };

function shell({ srcPath, css, body, shim, kind, assets, notes }) {
  const imports = [...(assets || new Map())].map(([rel, name]) => `import ${name} from '@/${rel.replace(/^src\//, '')}';`).join('\n');
  const noteLines = (notes || []).map((n) => `// NOTE: ${n}`).join('\n');
  return `'use client';
/* eslint-disable */
// GENERATED by scripts/gen-ds-library-cards.mjs from library source "${srcPath}" (${kind}) — do not hand-edit.
${noteLines ? noteLines + '\n' : ''}import * as React from 'react';
import * as NS from '@/design-system';
import { useM3Theme } from '@/design-system';
${imports ? imports + '\n' : ''}
export const css = ${JSON.stringify(css)};
${shim ? '\n' + shim + '\n' : ''}${body}
`;
}

const cardCss = (styleText, hasBaseline) => (UA_PARITY ? PAGE_ENV(hasBaseline) + '\n' : '') + scopeCss(styleText);

// ---------------------------------------------------------------------------------------------------------------- standard cards
function convertStandard(c, html) {
  const id = idOf(c.path);
  const scripts = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]);
  if (scripts.length !== 1) throw new Error(`${id}: expected exactly one inline <script>, found ${scripts.length}`);
  const styles = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1]);
  if (styles.length !== 1) throw new Error(`${id}: expected exactly one <style>, found ${styles.length}`);
  const code = scripts[0].replace(/^\n+|\s+$/g, '');
  const css = cardCss(styles[0], /MaterialUI\.CssBaseline/.test(code));
  const syntaxNotes = sourceSyntaxNotes(id, code, false);
  syntaxNotes.forEach((n) => note(id, n));
  const sf = parse(id, code, false);
  const rw = new Rewriter(id, code, sf);
  const ctx = { renderFns: new Set(), srcPath: c.path };
  const used = rewriteCommon(rw, ctx);
  // A function that wraps the render (foundations: `function render() { ... ReactDOM...render(X) } render();`) must be returned from.
  let endsInReturn = false;
  for (const stmt of sf.statements) {
    if (ts.isExpressionStatement(stmt) && ts.isCallExpression(stmt.expression) && ts.isIdentifier(stmt.expression.expression)) {
      const fn = [...ctx.renderFns].find((f) => f && ts.isFunctionDeclaration(f) && f.name && f.name.text === stmt.expression.expression.text);
      if (fn) { rw.replace(stmt.getStart(sf), stmt.expression.getStart(sf), 'return '); endsInReturn = stmt === sf.statements[sf.statements.length - 1]; }
    }
  }
  if (!ctx.rendered) rw.problem(sf, 'no ReactDOM.createRoot(root).render(...) found');
  if (rw.problems.length) throw new Error(rw.problems.join('\n'));
  const body = rw.apply().replace(/\n{3,}/g, '\n\n');
  const fn = `export default function Card() {
  // Hooks may not be conditional: the theme (standard or high-contrast, whatever the shell selected) is read once, up front.
  const __theme = useM3Theme();
${indent(body, '  ')}${endsInReturn ? '' : '\n  return null;'}
}`;
  return shell({ srcPath: c.path, css, body: fn, shim: used.MaterialUI ? SHIM : '', kind: 'inline script', assets: ctx.assets, notes: syntaxNotes });
}

// ---------------------------------------------------------------------------------------------------------------- all-buttons
function convertAllButtons(c, html, srcFile) {
  const id = idOf(c.path);
  const styles = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1]);
  if (styles.length !== 1) throw new Error(`${id}: expected exactly one <style>`);
  const css = cardCss(styles[0], true);
  const ref = html.match(/<script[^>]*type="text\/babel"[^>]*\bsrc="([^"]+)"/);
  if (!ref) throw new Error(`${id}: no text/babel script`);
  const jsxFile = path.join(path.dirname(srcFile), ref[1]);
  const code = readText(jsxFile).replace(/\s+$/, '');
  const syntaxNotes = sourceSyntaxNotes(id, code, true);
  syntaxNotes.forEach((n) => note(id, n));
  const sf = parse(id, code, true);
  const rw = new Rewriter(id, code, sf);
  const ctx = { dropAttrs: ['data-proof-ready'], srcPath: c.path };
  const DROP_TOP = new Set(['SOURCES', 'EXPORTS', 'stripModuleKeywords']);
  let startIife = null;

  for (const stmt of sf.statements) {
    if (ts.isVariableStatement(stmt)) {
      const names = stmt.declarationList.declarations.map((d) => (ts.isIdentifier(d.name) ? d.name.text : '?'));
      if (names.every((n) => DROP_TOP.has(n))) rw.removeStatement(stmt);
    } else if (ts.isFunctionDeclaration(stmt) && stmt.name && stmt.name.text === 'loadLibrary') {
      rw.removeStatement(stmt);
    } else if (ts.isExpressionStatement(stmt)) {
      let call = stmt.expression;
      if (ts.isCallExpression(call) && ts.isParenthesizedExpression(call.expression) && ts.isFunctionExpression(call.expression.expression)
          && call.expression.expression.name && call.expression.expression.name.text === 'start') startIife = { stmt, fn: call.expression.expression };
    }
  }
  if (!startIife) throw new Error(`${id}: async start() IIFE not found`);

  // The IIFE body: drop the `#root` guard, the module loader, and turn the final render into a return.
  const body = startIife.fn.body;
  let sawLoader = false;
  for (const s of body.statements) {
    if (ts.isIfStatement(s) && /^!document\.getElementById\('root'\)$/.test(rw.text(s.expression))) { rw.removeStatement(s); rw.skipped.add(s); continue; }
    if (ts.isVariableStatement(s) && s.declarationList.declarations.length === 1 && isId(s.declarationList.declarations[0].name, 'L') && !s.declarationList.declarations[0].initializer) {
      rw.replaceNode(s, 'const L = NS;'); rw.skipped.add(s); sawLoader = true; continue;
    }
    if (ts.isTryStatement(s) && /await loadLibrary\(\)/.test(rw.text(s))) { rw.removeStatement(s); continue; }
  }
  if (!sawLoader) throw new Error(`${id}: module-loader pattern (let L; try { L = await loadLibrary() }) not found`);

  // React.useEffect(() => { document.documentElement.setAttribute('data-proof-ready', '1'); }, []);  (proof-harness flag)
  const visitEffects = (n) => {
    if (ts.isExpressionStatement(n) && isCall(n.expression, 'React', 'useEffect')) {
      const fn = n.expression.arguments[0];
      const stmts = fn && ts.isArrowFunction(fn) && ts.isBlock(fn.body) ? fn.body.statements : [];
      if (stmts.length === 1 && docSetAttr(stmts[0]) === 'data-proof-ready') { rw.removeStatement(n); return; }
    }
    ts.forEachChild(n, visitEffects);
  };
  visitEffects(sf);

  // MaterialUI.useTheme() -> useM3Theme()
  const visitTheme = (n) => {
    if (rw.skipped.has(n)) return;
    if (isCall(n, 'MaterialUI', 'useTheme')) { rw.replaceNode(n.expression, 'useM3Theme'); return; }
    ts.forEachChild(n, visitTheme);
  };
  visitTheme(sf);

  // The IIFE becomes the component: header and trailer are swapped, the (already rewritten) body stays.
  rw.replace(startIife.stmt.getStart(sf), body.getStart(sf) + 1, 'export default function Card() {\n  const __theme = useM3Theme();');
  rw.replace(body.end - 1, startIife.stmt.end, '}');
  rw.skipped.add(startIife.stmt);

  // Everything else (picked = M3Theme.get('light'), the final render, MaterialUI destructuring) goes through the common pass.
  // The common pass must not re-visit what was already edited above, so it runs on the IIFE body only, and the module-level
  // components (which have no document/window access left) are swept for strays.
  const used = rewriteCommon(rw, ctx, body);
  const stray = [];
  const sweepRest = (n) => {
    if (rw.skipped.has(n) || n === startIife.stmt) return;
    if (ts.isIdentifier(n) && ['document', 'ReactDOM', 'M3Theme'].includes(n.text)
        && !rw.edits.some((e) => e.start <= n.getStart(sf) && n.end <= e.end)) stray.push(`${rw.at(n)} ${n.text}: ${rw.text(n.parent).slice(0, 80)}`);
    ts.forEachChild(n, sweepRest);
  };
  sweepRest(sf);
  stray.forEach((s) => rw.problems.push(`${id}:${s}`));
  if (!ctx.rendered) rw.problem(sf, 'no ReactDOM render found in start()');
  if (rw.problems.length) throw new Error(rw.problems.join('\n'));

  const out = rw.apply().replace(/\n{3,}/g, '\n\n');
  // The page compiles library/src/foundations/*.js + the M3 sources by hand (SOURCES). M3Button & co. import m3-motion.js, so a list that
  // omits it leaves `spatialTransition` / `effectsTransition` undefined and every M3 component throws on render.
  const notes = [...syntaxNotes];
  if (!/m3-motion\.js/.test(code)) {
    notes.push('the source page fetches and compiles the library sources at run time but its SOURCES list omits foundations/m3-motion.js, so M3 components throw '
      + '"spatialTransition is not defined" and the page renders blank; the port uses the real library, which includes it');
    note(id, notes[notes.length - 1]);
  }
  return shell({ srcPath: c.path, css, body: out, shim: SHIM, kind: 'text/babel ' + ref[1], assets: ctx.assets, notes });
}

// ---------------------------------------------------------------------------------------------------------------- checks + driver
function transpileErrors(file, src) {
  const out = ts.transpileModule(src, {
    fileName: file, reportDiagnostics: true,
    compilerOptions: { jsx: ts.JsxEmit.Preserve, target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.ESNext, allowJs: true },
  });
  return (out.diagnostics || []).filter((d) => d.category === ts.DiagnosticCategory.Error).map((d) => {
    const pos = d.file && d.start != null ? d.file.getLineAndCharacterOfPosition(d.start) : { line: 0, character: 0 };
    return `${file}:${pos.line + 1}:${pos.character + 1}  ${ts.flattenDiagnosticMessageText(d.messageText, '\n')}`;
  });
}

// The source's own classifier (library/tools/literal-sweep.mjs) minus its "styling line" leniency: any hex / rgb / hsl / oklch literal
// fails the card, except "#133"-style ruling references (# + 1-3 decimal digits), which are prose, not colours.
const COLOUR = /(#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(|\boklch\()/g;
const REFERENCE = /^#\d{1,3}$/;
function colourLiterals(src) {
  const hits = [];
  src.split('\n').forEach((line, i) => {
    for (const tok of line.match(COLOUR) || []) if (!REFERENCE.test(tok)) hits.push(`${i + 1}: ${tok}`);
  });
  return hits;
}

const cards = manifest.cards.filter((c) => c.path.startsWith('library/'));
fs.mkdirSync(OUT_DIR, { recursive: true });
const written = [], failed = [];
for (const c of cards) {
  const id = idOf(c.path);
  const srcFile = path.join(SRC, c.path);
  const file = fileOf(id);
  try {
    const html = readText(srcFile);
    const out = id === 'library/proof/allbuttons/all-buttons' ? convertAllButtons(c, html, srcFile) : convertStandard(c, html);
    const errs = transpileErrors(file, out);
    if (errs.length) throw new Error('generated file does not parse:\n' + errs.join('\n'));
    const lit = colourLiterals(out);
    if (lit.length) throw new Error('colour literals in generated file: ' + lit.join(', '));
    fs.writeFileSync(path.join(OUT_DIR, file), out);
    written.push(file);
  } catch (e) {
    failed.push({ id, error: String(e.message || e) });
  }
}
// Stale outputs of this generator (library__*.jsx that no manifest card maps to) are removed; other agents' files are never touched.
const keep = new Set(cards.map((c) => fileOf(idOf(c.path))));
for (const f of fs.readdirSync(OUT_DIR)) if (/^library__.*\.jsx$/.test(f) && !keep.has(f)) { fs.unlinkSync(path.join(OUT_DIR, f)); console.log('removed stale', f); }

console.log(`library cards: ${written.length}/${cards.length} written to ${path.relative(root, OUT_DIR)}`);
for (const [id, notes] of NOTES) for (const n of notes) console.log(`NOTE ${id}: ${n}`);
for (const f of failed) console.log(`FAILED ${f.id}\n  ${f.error.split('\n').join('\n  ')}`);
if (failed.length) process.exit(1);
