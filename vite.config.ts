import { readFileSync } from 'node:fs'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

/**
 * Importing a .pdb file gives its atoms as short text, one residue per line: "chain number name|atom x y z|...".
 * The coordinates stay as they are in the file. Water, metal ions and the notes are left out to keep the site small.
 */
function pdb(): Plugin {
  return {
    name: 'pdb',
    enforce: 'pre',
    load(id) {
      if (!id.endsWith('.pdb')) return
      this.addWatchFile(id)
      const residues = new Map<string, string[]>()
      for (const line of readFileSync(id, 'utf8').split('\n')) {
        if (!line.startsWith('ATOM')) continue
        const residue = `${line[21]} ${line.slice(22, 26).trim()} ${line.slice(17, 20).trim()}`
        const at = [30, 38, 46].map((c) => Number(line.slice(c, c + 8)))
        if (!residues.has(residue)) residues.set(residue, [])
        residues.get(residue)!.push(`${line.slice(12, 16).trim()} ${at.join(' ')}`)
      }
      const text = [...residues].map(([residue, atoms]) => [residue, ...atoms].join('|')).join('\n')
      return { code: `export default ${JSON.stringify(text)}`, moduleType: 'js', map: null }
    },
  }
}

export default defineConfig({ plugins: [pdb(), react()] })
