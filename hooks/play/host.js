import { homeDir } from '../backups.js'

// The computer the mod runs on, as its commands need to know it

// Whether it is Windows, as the environment says; a refused read is taken for no
export async function isWindows($) {
  return (await $.env.get('OS').catch(() => undefined)) === 'Windows_NT'
}

// A finished command's first line of words, from its errors or else its output
export const firstLine = (run) =>
  (run.stderr || run.stdout || '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .find(Boolean) ?? ''

// A program run on the host from the home folder, never the session's, and on Windows looked for
// on the PATH alone, never in the folder it runs in, where a project could have put one of its own
export async function runOnHost($, argv, options = {}) {
  const cwd = await homeDir($)
  return $.process.run(argv, { ...(cwd ? { cwd } : {}), ...options, env: { NoDefaultCurrentDirectoryInExePath: '1', ...options.env } })
}
