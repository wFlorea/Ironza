import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import pkg from '../../package.json'
import { LICENCES } from './licences'

/** Packages that only run on the server, so nobody is sent a copy of them. */
const SERVER_ONLY = ['@anthropic-ai/sdk', 'web-push']
/** Software that comes inside another package, without a licence file of its own. */
const NO_LICENCE_FILE = [
  '@edge-runtime/cookies',
  'base64-js',
  'core-js',
  'Emscripten',
  'Feather (some of the Lucide icons)',
  'ieee754',
  'Inter',
  'libzueci',
  'Lora',
  'musl',
  'UTF-8 decoder in ZXing-C++',
  'whatwg-fetch',
  'ZXing-C++',
]

/** Where packages are installed: the ones we ask for, the ones those need, and the ones Next.js brings along. */
const FOLDERS = ['node_modules', 'node_modules/.pnpm/node_modules', 'node_modules/next/dist/compiled']

function licenceFile(software: string): string | null {
  for (const folder of FOLDERS) {
    const path = `${folder}/${software}`
    const file = existsSync(path) && readdirSync(path).find((name) => /^licen[cs]e/i.test(name))
    if (file) return readFileSync(`${path}/${file}`, 'utf8')
  }
  return null
}

/** The words only: licence files differ in line breaks and quotes. */
const words = (text: string) => text.replace(/'/g, '"').replace(/\s+/g, ' ')

describe('LICENCES', () => {
  it('has every package in package.json that runs in the browser', () => {
    const listed = LICENCES.flatMap(({ covers }) => covers.flatMap(({ software }) => software))
    const inBrowser = Object.keys(pkg.dependencies).filter((name) => !SERVER_ONLY.includes(name))
    expect(inBrowser.filter((name) => !listed.includes(name))).toEqual([])
  })

  const installed = LICENCES.flatMap(({ covers, text }) =>
    covers.flatMap(({ software, copyright }) => software.map((name) => ({ name, copyright, text })))
  ).filter(({ name }) => !NO_LICENCE_FILE.includes(name))

  it.each(installed)('repeats the notice and licence of $name', ({ name, copyright, text }) => {
    const file = words(licenceFile(name) ?? '')
    expect(file).toContain(words(copyright))
    expect(file).toContain(words(text))
  })
})
