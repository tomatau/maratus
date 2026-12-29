import { record } from './state'

/**
 * Says that this fake has started, then waits to be stopped. The limit ends a
 * test that fails to stop it.
 */
export async function waitToBeStopped(
  state: string,
  {
    withChild = false,
    childIgnoresInterrupt = false,
    ignoringTerm = false,
  } = {},
) {
  if (ignoringTerm) {
    process.on('SIGTERM', () => record(state, 'waiting', { told: 'to stop' }))
  }
  // As a shim's program would be, a child of this child.
  const ignore = childIgnoresInterrupt ? "process.on('SIGINT', () => {});" : ''
  const child = withChild
    ? Bun.spawn(
        [
          process.execPath,
          '-e',
          `${ignore} console.log('ready'); await Bun.sleep(30_000)`,
        ],
        { stdout: 'pipe' },
      )
    : undefined
  // It hears no interrupt until it says it is ready.
  await child?.stdout.getReader().read()
  const pids = [process.pid, ...(child ? [child.pid] : [])]
  await record(state, 'waiting', { pids })
  await Bun.sleep(30_000)
  process.exit(1)
}
