// Usage: npm run model -- <slug> [path\to\file.fbx]   e.g.  npm run model -- 390-duke
//   With no file, picks the first .fbx/.gltf/.glb in public/models/<slug>/ (other than motorcycle.glb).
// Produces public/models/<slug>/motorcycle.glb: FBX converted with FBX2glTF, then optimised with glTF-Transform
// (meshopt geometry compression, WebP textures capped at 2048px).
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, rmSync, statSync } from 'node:fs'
import { join, extname, resolve } from 'node:path'
import { createRequire } from 'node:module'

const slug = process.argv[2]
if (!slug) { console.error('Usage: npm run model -- <slug> [file]   (slugs: see src/modelManifest.ts)'); process.exit(1) }
const dir = resolve('public/models', slug), out = join(dir, 'motorcycle.glb'), tmp = join(dir, '_converted.glb')
mkdirSync(dir, { recursive: true })
let src = process.argv[3] && resolve(process.argv[3])
if (!src) {
  const f = readdirSync(dir).find(n => /\.(fbx|gltf|glb)$/i.test(n) && n !== 'motorcycle.glb' && !n.startsWith('_'))
  if (!f) { console.error('No .fbx/.gltf/.glb found in public/models/' + slug + '. Put the model there or pass its path.'); process.exit(1) }
  src = join(dir, f)
}
if (!existsSync(src)) { console.error('Not found: ' + src); process.exit(1) }
const run = (cmd, args) => execFileSync(cmd, args, { stdio: 'inherit', shell: process.platform === 'win32' && !cmd.endsWith('.exe') })
let input = src
if (extname(src).toLowerCase() === '.fbx') {
  const fbx2gltf = createRequire(import.meta.url)('fbx2gltf') // resolves the platform binary path
  console.log('Converting FBX -> glTF…')
  await fbx2gltf(src, tmp, ['--binary', '--pbr-metallic-roughness'])
  input = tmp
}
console.log('Optimising…')
run('npx', ['gltf-transform', 'optimize', input, out, '--compress', 'meshopt', '--texture-compress', 'webp', '--texture-size', '2048', '--palette', 'false', '--simplify', 'false'])
if (existsSync(tmp)) rmSync(tmp)
console.log(`Done: public/models/${slug}/motorcycle.glb (${(statSync(out).size / 1048576).toFixed(1)} MB)`)
