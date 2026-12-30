// The CLI waits for a terminal to answer these before it prompts.
const queries: Array<[query: string, answer: string]> = [
  // OSC 11, the background colour.
  ['\x1b]11;?', '\x1b]11;rgb:0000/0000/0000\x1b\\'],
  // The cursor position.
  ['\x1b[6n', '\x1b[1;1R'],
]

// An option or the help, which a prompt draws once it reads keys itself. Its
// title comes sooner.
const drawn = /▸|↑↓/

// Not a bare reset, which Windows' terminal itself opens with.
// oxlint-disable-next-line no-control-regex -- an escape is what it matches.
export const colourCode = /\x1b\[[0-9;]*[1-9][0-9;]*m/

/** Runs a command in a pseudo-terminal, and answers as a terminal does. */
export function spawnInTerminal(
  command: string[],
  options: { cwd: string; env: Record<string, string | undefined> },
) {
  const decoder = new TextDecoder()
  let output = ''
  let unread = 0
  const answered = new Map<string, number>()
  let wake = () => {}
  const { promise: closed, resolve: end } = Promise.withResolvers<void>()

  const child = Bun.spawn(command, {
    cwd: options.cwd,
    env: { ...options.env, TERM: 'xterm-256color' },
    terminal: {
      // Tall, so no output scrolls away and is drawn again.
      cols: 100,
      rows: 100,
      data(terminal, chunk) {
        output += decoder.decode(chunk, { stream: true })
        for (const [query, answer] of queries) {
          let at = output.indexOf(query, answered.get(query))
          while (at >= 0) {
            terminal.write(answer)
            answered.set(query, at + query.length)
            at = output.indexOf(query, at + query.length)
          }
        }
        wake()
      },
      exit: () => end(),
    },
  })
  const terminal = child.terminal!

  return {
    exited: child.exited,

    kill(signal: NodeJS.Signals) {
      child.kill(signal)
    },

    /** Everything the program printed, once it has exited. */
    async output() {
      await closed
      return output
    },

    /**
     * Waits until output since the last keys includes the prompt titled `text`,
     * ready for keys. Any sent sooner can be lost.
     */
    async shows(text: string) {
      let exited = false
      const ready = () => {
        const [, prompt] = Bun.stripANSI(output.slice(unread)).split(text)
        return prompt !== undefined && drawn.test(prompt)
      }
      while (!ready()) {
        if (exited) {
          throw new Error(
            `exited before showing "${text}":\n${Bun.stripANSI(output)}`,
          )
        }
        await Promise.race([
          new Promise<void>((resolve) => (wake = resolve)),
          child.exited.then(() => (exited = true)),
        ])
      }
    },

    type(keys: string) {
      unread = output.length
      terminal.write(keys)
    },

    async close() {
      child.kill()
      await child.exited
      terminal.close()
    },
  }
}
