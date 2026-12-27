// Validates contagion/*.yaml and compiles it to lib/contagion/registry.mjs.
//   npm run contagion        validate and write
//   npm run contagion:check  validate, and fail if the compiled file is out of date (build and CI)
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
import { compile, loadConfig } from '../lib/contagion/config.mjs'

const at = p => fileURLToPath(new URL(p, import.meta.url))
const OUT = at('../lib/contagion/registry.mjs')
const { registry, errors } = loadConfig(at('../contagion'))

if (errors.length) {
  console.error(`Contagion config: ${errors.length} problem(s)\n${errors.map(e => `  - ${e}`).join('\n')}`)
  process.exit(1)
}
const text = compile(registry)
if (process.argv.includes('--check')) {
  const current = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8').replace(/\r\n/g, '\n') : ''
  if (current !== text) {
    console.error('Contagion config: registry.mjs is out of date. Run "npm run contagion" and commit the result.')
    process.exit(1)
  }
} else fs.writeFileSync(OUT, text)
console.log(`Contagion config OK: ${Object.entries(registry).map(([k, v]) => `${Object.keys(v).length} ${k}`).join(', ')}`)
