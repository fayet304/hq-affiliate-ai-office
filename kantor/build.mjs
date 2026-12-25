// Menyusun data.js dari agents/*/SKILL.md dan fokus/*.json.
// Jalankan dari mana saja: node kantor/build.mjs
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');

const skills = {};
for (const dir of readdirSync(new URL('agents/', root)).sort()) {
  skills[dir.slice(0, 5)] = read(`agents/${dir}/SKILL.md`);
}
const fokus = readdirSync(new URL('fokus/', root))
  .filter((file) => file.endsWith('.json') && file !== 'aktif.json')
  .sort()
  .map((file) => JSON.parse(read(`fokus/${file}`)));
const { fokus: aktif } = JSON.parse(read('fokus/aktif.json'));
if (!fokus.some((f) => f.id === aktif)) throw new Error(`Fokus aktif "${aktif}" tidak ada di folder fokus/`);

const data = JSON.stringify({ aktif, fokus, skills }, null, 1);
writeFileSync(new URL('kantor/data.js', root), `// Dibuat oleh build.mjs. Jangan diedit langsung.\nwindow.KANTOR = ${data};\n`);
console.log(`data.js: ${Object.keys(skills).length} skill, ${fokus.length} fokus, aktif: ${aktif}`);
