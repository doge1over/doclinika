const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const file = path.join(process.cwd(), 'data/managed-content.json');
const data = JSON.parse(fs.readFileSync(file, 'utf8'));
if (!Array.isArray(data.animals)) throw new Error('Missing animals section; no changes made');
const sourcePath = 'app/laboratornye-zhivotnye/page.tsx';
const ast = ts.createSourceFile(sourcePath, fs.readFileSync(sourcePath, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
function literal(node) {
  if (ts.isStringLiteral(node)) return node.text;
  if (ts.isArrayLiteralExpression(node)) return node.elements.map(literal);
  if (ts.isObjectLiteralExpression(node)) return Object.fromEntries(node.properties.map(p => {
    if (!ts.isPropertyAssignment(p)) throw new Error('Unsupported source property');
    return [p.name.text, literal(p.initializer)];
  }));
  throw new Error('Unsupported source value');
}
let defaults;
for (const statement of ast.statements) {
  if (!ts.isVariableStatement(statement)) continue;
  for (const declaration of statement.declarationList.declarations) {
    if (declaration.name.getText(ast) === 'animals') defaults = literal(declaration.initializer);
  }
}
if (!defaults) throw new Error('Animal source list not found');
const items = [...data.animals];
for (const latin of ['Muridae Gerbillinae', 'Felis catus']) {
  const seed = defaults.find(item => item.latin === latin);
  if (!seed) throw new Error('Missing source animal: ' + latin);
  if (!items.some(item => item._group === 'animals' && (item.latin === latin || item.name === seed.name))) {
    let id = 'restored-animal-' + latin.toLowerCase().replaceAll(' ', '-');
    while (items.some(item => item.id === id)) id += '-restored';
    items.push({ ...seed, id, _group: 'animals' });
  }
}
if (items.length === data.animals.length) {
  console.log('Both animal cards already exist.');
  return;
}

const backup = path.join(path.dirname(file), 'backups', 'animals-' + Date.now() + '.json');
fs.mkdirSync(path.dirname(backup), { recursive: true });
fs.copyFileSync(file, backup, fs.constants.COPYFILE_EXCL);
data.animals = items;
const temporary = `${file}.${process.pid}.tmp`;
fs.writeFileSync(temporary, JSON.stringify(data, null, 2) + '\n', { flag: 'wx' });
fs.renameSync(temporary, file);
console.log('Updated animals. Backup: ' + backup);
