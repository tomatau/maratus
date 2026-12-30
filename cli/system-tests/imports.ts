import { dirname } from 'node:path'
import { ts } from 'ts-morph'

const MARATUS = /^@maratus(?:-[^/]+)?\//
const SCRIPTS = new Bun.Glob('**/*.{ts,tsx}')

export async function checkImports(src: string) {
  for await (const file of SCRIPTS.scan({ cwd: src, absolute: true })) {
    const source = await Bun.file(file).text()
    for (const { fileName } of ts.preProcessFile(source, true, true)
      .importedFiles) {
      await checkImport(file, fileName)
    }
  }
}

async function checkImport(file: string, specifier: string) {
  if (MARATUS.test(specifier)) {
    throw new Error(`${file} still imports ${specifier}`)
  }
  if (!specifier.endsWith('.css')) return
  const path = await Bun.resolve(specifier, dirname(file)).catch(() => null)
  if (!path?.endsWith('.css') || !(await Bun.file(path).exists())) {
    throw new Error(`${file} imports a missing stylesheet: ${specifier}`)
  }
}
