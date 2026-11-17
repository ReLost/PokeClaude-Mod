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
