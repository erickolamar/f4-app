const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const root = path.resolve(__dirname,'..');
const digest = file => crypto.createHash('sha256').update(fs.readFileSync(path.join(root,file))).digest('hex');
const integrity = require('../docs/financial-integrity.json');
for (const item of integrity) assert.equal(digest(item.file), item.sha256, 'Financial source changed: '+item.file);
const source = require('../src/jyo/provenance.json');
for (const item of source.files) assert.equal(digest(item.target), item.sha256, 'JYO original changed: '+item.target);
const store = fs.readFileSync(path.join(root,'src/store/useAppStore.ts'),'utf8');
assert(store.includes("name: 'miniF4-storage-v2'"), 'Storage key must stay compatible');
const home = fs.readFileSync(path.join(root,'src/components/HomeScreen.tsx'),'utf8');
assert(!home.includes('[0, 2.1, 5.8, 6.0, 0, 3.2, 0]'), 'Static financial chart must not be displayed');
const html = fs.readFileSync(path.join(root,'dist/index.html'),'utf8');
assert(html.includes('type="module"'), 'Expo bundle must load as a module');
assert(html.includes('layer(jyo)'), 'JYO foundation must not override native F4 control classes');
const script = html.match(/<script[^>]*src="([^"]+)"/)[1];
const code = fs.readFileSync(path.join(root,'dist',script.replace(/^\//,'')),'utf8');
assert(!code.includes('/assets/node_modules/'), 'Fonts must use public hosting paths');
const fonts = [...code.matchAll(/\/assets\/fonts\/([^"\s]+\.ttf)/g)];
assert(fonts.length > 0, 'Expected icon fonts in exported bundle');
for (const [, name] of fonts) assert(fs.existsSync(path.join(root,'dist/assets/fonts',name)), 'Missing public font: '+name);
for (const file of ['design.css','jyo.css','book-reader.css','editorial.css','f4.css']) {
 assert(html.includes('/jyo/'+file), 'Missing JYO stylesheet: '+file);
 assert(fs.existsSync(path.join(root,'dist/jyo',file)));
}
console.log(`${integrity.length} financial source files unchanged; ${source.files.length} JYO originals unchanged; ${fonts.length} public fonts, storage key and web assets verified.`);
