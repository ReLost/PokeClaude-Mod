import { test, expect } from '../tests/kit.ts'
import { claudeCommand } from './play/claudecode.js'

const MISSING = { exitCode: 127, stdout: '', stderr: 'sh: claude: command not found\n' }
const DONE = { exitCode: 0, stdout: '✔ Updated\n', stderr: '' }

// A macOS session with no `claude` on its own PATH, its runs kept: the player's shell, SHELL,
// answers where it finds claude, if anywhere, and claude runs where it is
function mac({ shell = '/bin/zsh', shellFinds = null as string | null, installed = [] as string[], shellFails = false } = {}) {
  const ran: string[][] = []
  const envs: any[] = []
  const inits: any[] = []
  const at = new Set([...installed, ...(shellFinds ? [shellFinds] : [])])
  const $ = {
    env: { get: async (name: string) => ({ HOME: '/Users/ash', SHELL: shell })[name] },
    fs: { exists: async (path: string) => installed.includes(path) },
    clock: { now: async () => 0, sleep: async () => {} },
    process: {
      run: async (argv: string[], opts: any = {}) => {
        ran.push(argv)
        envs.push(opts.env ?? null)
        inits.push(opts)
        if (argv[0] === shell) {
          if (shellFails) throw new Error('spawn ' + shell + ' ENOENT')
          return { exitCode: 0, stdout: 'Welcome back!\n' + (shellFinds ? shellFinds + '\n' : '') + 'HOME=/Users/ash\nPATH=/opt/homebrew/bin:/usr/bin\n', stderr: '' }
        }
        return at.has(argv[0]) ? DONE : MISSING
      },
    },
  }
  return { $, ran, envs, inits }
}

test("the player's shell is asked with nothing to read, so it never waits on the terminal", async () => {
  const { $, inits } = mac({ shellFinds: '/Users/ash/.local/bin/claude' })
  await claudeCommand($, ['--version'])
  expect(inits[1].stdin).toBe('')
})

test("on macOS or Linux with no `claude` on the session's PATH, the player's own shell says where it is", async () => {
  const { $, ran } = mac({ shellFinds: '/Users/ash/.npm-global/bin/claude' })
  expect(await claudeCommand($, ['plugin', 'update', 'pokeclaude-mod@local-mods'])).toEqual(DONE)
  expect(ran).toEqual([
    ['claude', 'plugin', 'update', 'pokeclaude-mod@local-mods'],
    ['/bin/zsh', '-ilc', 'command -v claude; env'],
    ['/Users/ash/.npm-global/bin/claude', 'plugin', 'update', 'pokeclaude-mod@local-mods'],
  ])
})

test('fish is asked in the same words as any other shell', async () => {
  const { $, ran } = mac({ shell: '/opt/homebrew/bin/fish', shellFinds: '/Users/ash/.local/bin/claude' })
  expect(await claudeCommand($, ['--version'])).toEqual(DONE)
  expect(ran[1]).toEqual(['/opt/homebrew/bin/fish', '-ilc', 'command -v claude; env'])
})

test("with no answer from the shell, or one that can't start, the first place an installer put it runs", async () => {
  const brew = mac({ installed: ['/opt/homebrew/bin/claude', '/usr/local/bin/claude'] })
  expect(await claudeCommand(brew.$, ['plugin', 'marketplace', 'update', 'local-mods'])).toEqual(DONE)
  expect(brew.ran.at(-1)).toEqual(['/opt/homebrew/bin/claude', 'plugin', 'marketplace', 'update', 'local-mods'])
  // The native installer's place comes first, and a shell gone missing gives way to it
  const native = mac({ shellFails: true, installed: ['/Users/ash/.local/bin/claude', '/opt/homebrew/bin/claude'] })
  expect(await claudeCommand(native.$, ['--version'])).toEqual(DONE)
  expect(native.ran.at(-1)).toEqual(['/Users/ash/.local/bin/claude', '--version'])
})

test('with no Claude Code anywhere, the first run says so, and one that ran but failed is left as it is', async () => {
  const { $, ran } = mac()
  expect(await claudeCommand($, ['--version'])).toEqual(MISSING)
  expect(ran).toHaveLength(2)
  const failing = mac()
  failing.$.process.run = async (argv: string[]) => {
    failing.ran.push(argv)
    return { exitCode: 1, stdout: '', stderr: 'Plugin not found\n' }
  }
  expect((await claudeCommand(failing.$, ['plugin', 'update', 'x'])).stderr).toBe('Plugin not found\n')
  expect(failing.ran).toHaveLength(1)
})

test("a bare claude the engine couldn't start, in whatever words, gives way as a missing one does", async () => {
  const { $, ran } = mac({ shellFinds: '/Users/ash/.local/bin/claude' })
  const run = $.process.run
  $.process.run = async (argv: string[]) => {
    if (argv[0] === 'claude') throw new Error('Executable not found in $PATH: "claude"')
    return run(argv)
  }
  expect(await claudeCommand($, ['--version'])).toEqual(DONE)
  expect(ran.at(-1)).toEqual(['/Users/ash/.local/bin/claude', '--version'])
})

test("the claude a shell found runs with the shell's PATH, so an npm one finds node", async () => {
  const { $, ran, envs } = mac({ shellFinds: '/Users/ash/.nvm/versions/node/v22/bin/claude' })
  expect(await claudeCommand($, ['--version'])).toEqual(DONE)
  expect(ran.at(-1)).toEqual(['/Users/ash/.nvm/versions/node/v22/bin/claude', '--version'])
  expect(envs.at(-1)).toEqual({ PATH: '/opt/homebrew/bin:/usr/bin' })
})

test('a bare claude stopped at its time limit, in whatever words, runs no second time', async () => {
  const { $, ran } = mac({ shellFinds: '/Users/ash/.local/bin/claude' })
  let now = 0
  $.clock.now = async () => (now += 200 * 1000)
  const run = $.process.run
  $.process.run = async (argv: string[]) => {
    if (argv[0] === 'claude') throw new Error('process killed')
    return run(argv)
  }
  expect((await claudeCommand($, ['plugin', 'update', 'x'])).exitCode).toBe(-1)
  expect(ran).toHaveLength(0)
})
