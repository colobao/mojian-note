// Resilient probe helpers (batch 2). Every CDP call is wrapped in a timeout so
// one stalled evaluate / screenshot cannot hang the whole probe; the report is
// flushed to disk after each step, screenshots precede long assertions, and
// cleanup kills only processes whose CommandLine matches this run's profile
// path (never an image-name sweep).
import { writeFile, mkdir } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'

const DEFAULT_TIMEOUT = 15000

export function withTimeout(promise, ms = DEFAULT_TIMEOUT, label = 'cdp') {
  let timer
  const timeout = new Promise((resolve) => {
    timer = setTimeout(() => resolve({ __timedOut: true, label }), ms)
  })
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer))
}

// Returns the evaluate value, or { __timedOut: true } / { __error: ... } instead
// of throwing, so a single bad step can be recorded and skipped.
export async function evaluateRace(app, expression, ms = DEFAULT_TIMEOUT) {
  try {
    const value = await withTimeout(app.evaluate(expression), ms, 'evaluate')
    return value && value.__timedOut ? value : value
  } catch (error) {
    return { __error: String(error?.message || error).slice(0, 300) }
  }
}

export async function shotRace(app, filePath, ms = DEFAULT_TIMEOUT) {
  try {
    const res = await withTimeout(app.send('Page.captureScreenshot', { format: 'png' }), ms, 'screenshot')
    if (!res || res.__timedOut || !res.result?.data) return { ok: false, timedOut: true }
    await writeFile(filePath, Buffer.from(res.result.data, 'base64'))
    return { ok: true, file: filePath }
  } catch (error) {
    return { ok: false, error: String(error?.message || error).slice(0, 200) }
  }
}

// Incremental report flush.
export async function saveReport(report, outDir) {
  await mkdir(outDir, { recursive: true })
  await writeFile(join(outDir, 'probe-report.json'), JSON.stringify(report, null, 2), 'utf8')
}

// Kill only processes whose CommandLine contains this run's profile directory.
// Discipline: never match by LocalNotePro.exe / electron image name.
export function cleanupProcessTree(profileDir) {
  if (!profileDir || process.platform !== 'win32') return
  try {
    const script = [
      '$ErrorActionPreference = "SilentlyContinue"',
      `$prof = $env:HM_PROF`,
      `Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -and $_.CommandLine.Contains($prof) } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }`
    ].join('; ')
    execFileSync('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', script], {
      env: { ...process.env, HM_PROF: profileDir },
      stdio: 'ignore',
      timeout: 8000
    })
  } catch {
    // Best effort: a stalled helper may already be gone.
  }
}

// A fresh port + fresh profile subdirectory per run; the caller passes a unique
// outDir (e.g. .probe-tmp/focus-r1) so no stalled port/profile is reused.
export function probeRunId(prefix) {
  return `${prefix}-${Date.now().toString(36)}`
}
