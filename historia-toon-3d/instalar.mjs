// Instalador de la skill historia-toon-3d.   node instalar.mjs
// Se puede ejecutar varias veces: solo descarga lo que falta y no toca otras skills.
// Opciones (variables de entorno): KIT = carpeta de dependencias (por defecto ~/.claude/kit), DESTINO = carpeta de skills (~/.claude/skills)
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import crypto from 'node:crypto'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url'; import { Readable } from 'node:stream';
const WIN = process.platform === 'win32', MAC = process.platform === 'darwin', HERE = path.dirname(fileURLToPath(import.meta.url)), NAME = 'historia-toon-3d';
const KIT = path.resolve(process.env.KIT || path.join(os.homedir(), '.claude', 'kit')), DEST = path.join(path.resolve(process.env.DESTINO || path.join(os.homedir(), '.claude', 'skills')), NAME);
const say = s => console.log('\n== ' + s), ok = s => console.log('   ok  ' + s), die = s => { console.error('\nNO SE HA PODIDO TERMINAR\n' + s + '\n'); process.exit(1); };
const sh = (c, a, o = {}) => spawnSync(c, a, { encoding: 'utf8', stdio: o.show ? 'inherit' : 'pipe', ...o }), good = r => !r.error && r.status === 0;
const must = (r, what) => { if (!good(r)) die(`${what}\n${(r.stderr || r.error?.message || '').slice(-1500)}`); };

say('1/6  Programas necesarios');
if (+process.versions.node.split('.')[0] < 18) die('Hace falta Node.js 18 o superior. Descarga: https://nodejs.org');
ok('Node.js ' + process.versions.node);
const falta = [], PYS = WIN ? [['py', '-3'], ['python'], ['python3']] : [['python3'], ['python']]; let PY = null;
for (const [c, ...a] of PYS) { const r = sh(c, [...a, '-c', 'import sys; print("%d.%d" % sys.version_info[:2])']), v = good(r) && r.stdout.trim().split('.').map(Number); if (v && v[0] === 3 && v[1] >= 10) { PY = [c, ...a]; ok('Python ' + v.join('.')); break; } }
if (!PY) falta.push(['Python 3.10 o superior', 'winget install -e --id Python.Python.3.12', 'brew install python', 'sudo apt install python3 python3-venv']);
if (good(sh('ffmpeg', ['-version'])) && good(sh('ffprobe', ['-version']))) ok('ffmpeg'); else falta.push(['ffmpeg', 'winget install -e --id Gyan.FFmpeg', 'brew install ffmpeg', 'sudo apt install ffmpeg']);
if (falta.length) die('Falta instalar:\n' + falta.map(f => `  - ${f[0]}:   ${f[WIN ? 1 : MAC ? 2 : 3]}`).join('\n') + '\nInstálalo, cierra esta ventana, abre otra y vuelve a ejecutar el instalador.');

say('2/6  Copiar la skill');
if (path.resolve(HERE) === DEST) ok('ya está en su sitio: ' + DEST);
else {
  if (fs.existsSync(DEST)) { const old = path.join(path.dirname(path.dirname(DEST)), NAME + '-copias', new Date().toISOString().replace(/[:.]/g, '-')); fs.mkdirSync(path.dirname(old), { recursive: true }); fs.cpSync(DEST, old, { recursive: true }); ok('había una versión anterior; copia guardada en ' + old); }
  fs.mkdirSync(DEST, { recursive: true }); fs.cpSync(HERE, DEST, { recursive: true, force: true }); ok(DEST);
}

say('3/6  three.js y el navegador que dibuja los fotogramas');
fs.mkdirSync(KIT, { recursive: true }); if (!fs.existsSync(path.join(KIT, 'package.json'))) fs.writeFileSync(path.join(KIT, 'package.json'), JSON.stringify({ name: 'kit', private: true }, null, 2));
const mod = m => path.join(KIT, 'node_modules', m, 'package.json'), need = [['three', '0.169.0'], ['playwright', '1.49.1']].filter(([m]) => !fs.existsSync(mod(m))).map(m => m.join('@'));
if (need.length) must(sh(['npm install --no-audit --no-fund', ...need].join(' '), [], { cwd: KIT, shell: true }), 'npm no ha podido instalar ' + need.join(' '));
ok('three ' + JSON.parse(fs.readFileSync(mod('three'))).version + ', playwright ' + JSON.parse(fs.readFileSync(mod('playwright'))).version);
must(sh(process.execPath, [path.join(KIT, 'node_modules', 'playwright', 'cli.js'), 'install', 'chromium'], { show: true }), 'No se ha podido descargar Chromium.'); ok('Chromium');

say('4/6  Voz (Python)');
const V = path.join(KIT, '.venv', ...(WIN ? ['Scripts', 'python.exe'] : ['bin', 'python'])); if (!fs.existsSync(V)) must(sh(PY[0], [...PY.slice(1), '-m', 'venv', path.join(KIT, '.venv')]), 'No se ha podido crear el entorno de Python (en Ubuntu/Debian: sudo apt install python3-venv).');
const imp = ['-c', 'import numpy, scipy, soundfile, sherpa_onnx, espeakng_loader; from kokoro_onnx import Kokoro, EspeakConfig'];
if (!good(sh(V, imp))) { console.log('   instalando paquetes, tarda unos minutos...'); const pip = p => sh(V, ['-m', 'pip', 'install', '-q', '--disable-pip-version-check', ...p]); if (!good(pip(['numpy', 'scipy', 'soundfile', 'kokoro-onnx==0.4.7', 'sherpa-onnx==2.0.1']))) must(pip(['numpy', 'scipy', 'soundfile', 'kokoro-onnx', 'sherpa-onnx']), 'pip no ha podido instalar los paquetes de voz.'); must(sh(V, imp), 'Los paquetes de voz están instalados pero no arrancan.'); }
ok('paquetes de voz');

say('5/6  Modelos de voz (unos 800 MB, solo la primera vez)');
const M = path.join(KIT, 'models'), GH = 'https://github.com/'; fs.mkdirSync(M, { recursive: true });
const sha = f => new Promise((y, n) => { const h = crypto.createHash('sha256'); fs.createReadStream(f).on('data', d => h.update(d)).on('end', () => y(h.digest('hex'))).on('error', n); });
async function get(url, file) {
  const tmp = file + '.part', name = path.basename(file); let last;
  for (let k = 0; k < 3; k++) try {
    const r = await fetch(url); if (!r.ok) throw new Error('HTTP ' + r.status); const n = +r.headers.get('content-length'); let got = 0, shown = -1; const w = fs.createWriteStream(tmp);
    for await (const d of Readable.fromWeb(r.body)) { got += d.length; if (!w.write(d)) await new Promise(q => w.once('drain', q)); const p = n ? Math.floor(got / n * 10) * 10 : 0; if (p !== shown) { shown = p; console.log(`   ${name}  ${p} %`); } }
    await new Promise((y, z) => w.end(e => e ? z(e) : y())); if (n && got !== n) throw new Error('descarga incompleta'); fs.renameSync(tmp, file); return;
  } catch (e) { last = e; console.log(`   fallo al descargar ${name} (${e.message}), otro intento...`); }
  die(`No se ha podido descargar ${url}\n${last?.message}\nComprueba la conexión y vuelve a ejecutar el instalador: seguirá donde estaba.`);
}
for (const [f, h] of [['kokoro-v1.0.onnx', '7d5df8ecf7d4b1878015a32686053fd0eebe2bc377234608764cc0ef3636a6c5'], ['voices-v1.0.bin', 'bca610b8308e8d99f32e6fe4197e7ec01679264efed0cac9140fe9c29f1fbf7d']]) {
  const p = path.join(M, f); if (!fs.existsSync(p)) { await get(`${GH}thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/${f}`, p); if (await sha(p) !== h) { fs.unlinkSync(p); die(`${f} ha llegado dañado y lo he borrado. Vuelve a ejecutar el instalador.`); } } ok(f);
}
{ const d = 'sherpa-onnx-nemo-parakeet-tdt-0.6b-v3-int8', p = path.join(M, d), all = () => ['encoder.int8.onnx', 'decoder.int8.onnx', 'joiner.int8.onnx', 'tokens.txt'].every(f => fs.existsSync(path.join(p, f)));
  if (!all()) { const t = path.join(M, d + '.tar.bz2'); if (!fs.existsSync(t)) await get(`${GH}k2-fsa/sherpa-onnx/releases/download/asr-models/${d}.tar.bz2`, t); console.log('   descomprimiendo, tarda un par de minutos...'); const r = sh(V, ['-c', 'import sys, tarfile\nwith tarfile.open(sys.argv[1]) as t:\n    t.extractall(sys.argv[2], filter="data") if hasattr(tarfile, "data_filter") else t.extractall(sys.argv[2])', t, M]); fs.unlinkSync(t); must(r, 'No se ha podido descomprimir el modelo.'); if (!all()) die('El modelo de tiempos está incompleto. Vuelve a ejecutar el instalador.'); } ok(d); }

say('6/6  Prueba');
const env = { ...process.env, KIT, H: '360', N: '4' }, tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'toon3d-')); fs.copyFileSync(path.join(DEST, 'template', 'story.js'), path.join(tmp, 'story.js'));
const g = sh(process.execPath, [path.join(DEST, 'engine', 'render.mjs'), tmp, 'gpu'], { env }); must(g, 'El motor de imagen no arranca.'); ok('tarjeta gráfica: ' + g.stdout.trim()); if (/swiftshader|basic render|llvmpipe/i.test(g.stdout)) console.log('   aviso: no se usa la tarjeta gráfica; funcionará, pero mucho más despacio.');
must(sh(process.execPath, [path.join(DEST, 'engine', 'render.mjs'), tmp, 'stills', 's5'], { env }), 'No se ha podido dibujar un fotograma.'); if (!fs.existsSync(path.join(tmp, 'out', 'stills', 's5.jpg'))) die('No se ha podido dibujar un fotograma.'); ok('fotograma de prueba');
fs.writeFileSync(path.join(tmp, 'story.js'), "export default { title: 'x', lang: 'es', speed: 1.3, fps: 25, cast: {}, voices: { narrator: 'em_alex' }, shots: [{ id: 'a', set: 'office', vo: 'Hola, esto es una prueba', cam: { p: [0, 1, 2], look: [0, 1, 0] }, cast: {} }, { id: 'b', set: 'office', vo: 'de la voz.', cam: { p: [0, 1, 2], look: [0, 1, 0] }, cast: {} }] };\n");
must(sh(process.execPath, [path.join(DEST, 'engine', 'make.mjs'), tmp, 'voice'], { env }), 'La voz no funciona.'); if (!fs.existsSync(path.join(tmp, 'audio', 'vo.wav'))) die('La voz no funciona.'); ok('voz y tiempos'); fs.rmSync(tmp, { recursive: true, force: true });
console.log(`\nLISTO. Cierra y vuelve a abrir Claude Code y escribe, por ejemplo:\n\n   /historia-toon-3d ¿y si no pudieras dormir nunca más?\n`);
