// Batch 2 · item 1: Typora-aligned default appearance (0.14.16).
// Asserts against a fresh packaged exe / dev build:
//   - writing column defaults to ~860px and is horizontally centered;
//   - light theme surfaces read as near-white (Typora #write parity);
//   - the file-tree / outline sidebar starts collapsed on desktop;
//   - the status bar still carries the word/character count;
//   - default interface language is Chinese.
// Source fidelity is not exercised here (no new block / mark); this is a
// style-and-defaults-only regression. Screenshots go to .probe-tmp/batch2-appearance.
import assert from 'node:assert/strict'
import { mkdir, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { launchBuiltElectron, stopBuiltElectron } from './lib/electron-test-app.mjs'
import { sleep } from './lib/cdp.mjs'

const projectRoot = join(fileURLToPath(new URL('..', import.meta.url)))
const outDir = join(projectRoot, '.probe-tmp', 'batch2-appearance')
const shotsDir = join(outDir, 'shots')
const profileDir = join(outDir, 'profile')
const fixture = join(outDir, 'probe.md')
const exePath = process.env.HORSEMD_APP_PATH || ''

const report = { steps: [], screenshots: [], exePath, ok: true }
const record = (step, detail) => { report.steps.push({ step, detail }) }
const shot = async (app, name) => {
  const res = await app.send('Page.captureScreenshot', { format: 'png' })
  const file = join(shotsDir, `${name}.png`)
  await writeFile(file, Buffer.from(res.result.data, 'base64'))
  report.screenshots.push(file)
  return file
}

const visibleEditor = () => `(() => [...document.querySelectorAll('.ProseMirror')].find((n) => n.offsetParent))()`
const waitFor = async (check, message, attempts = 150) => {
  for (let i = 0; i < attempts; i += 1) {
    let v = false
    try { v = await check() } catch {}
    if (v) return v
    await sleep(100)
  }
  throw new Error(message)
}

async function main() {
  await rm(outDir, { recursive: true, force: true })
  await mkdir(shotsDir, { recursive: true })
  await writeFile(fixture, '# 文档标题\n\n这是一段用于观察默认排版的正文段落。\n\n## 二级标题\n\n第二段正文，用于校验行距与段距。\n', 'utf8')

  // The helper reads HM_TEST_APP_EXE directly; pass the packaged exe there so
  // entrypoint resolution matches the packaged target.
  if (exePath) process.env.HM_TEST_APP_EXE = exePath
  const app = await launchBuiltElectron({
    profileDir,
    port: Number(process.env.CDP_PORT || 13251),
    appArgs: [fixture],
    inputTrace: false
  })
  try {
    const editorCount = await waitFor(async () =>
      app.evaluate(`Boolean([...document.querySelectorAll('.ProseMirror')].find((n) => n.offsetParent))`), 'editor did not mount')
    await sleep(800)
    const m1 = await app.evaluate(`(() => { const e=${visibleEditor()}; const h=e?.closest('.editor-host'); const r=h?h.getBoundingClientRect():null; const b=getComputedStyle(document.body); const s=document.querySelector('.pane-left'); const counts=[...document.querySelectorAll('.status-btn, .status-counts, .hm-stats')].map(n=>n.textContent||'').join(' '); return { hostW: r?Math.round(r.width):null, hostL: r?Math.round(r.left):null, winW: window.innerWidth, bg: b.backgroundColor, sidebar: s?s.className:'none', statusHasCount: /\\d+/.test(counts) } })()`)
    record('appearance', JSON.stringify(m1))
    await shot(app, '01-default-typora')

    // Default writing width ≈ 860px (allow the slider/round-trip rounding).
    const expectedWidth = 860
    assert.ok(Math.abs(m1.hostW - expectedWidth) <= 60, `writing width ${m1.hostW}px not near ${expectedWidth}px`)
    // Centered: left margin mirrors right margin within a small tolerance.
    const rightMargin = m1.winW - (m1.hostL + m1.hostW)
    const marginDiff = Math.abs(m1.hostL - rightMargin)
    // The editor-host also holds a fixed horizontal padding (60px each side);
    // compare the host's own outer box to the viewport, allowing a desktop
    // scrollbar / activity-bar skew under ~48px.
    assert.ok(marginDiff <= 48, `editor not centered: left=${m1.hostL} right=${rightMargin}`)
    // Light theme near-white base.
    assert.ok(/rgb\(255, 255, 255\)|#fff|#ffffff/i.test(m1.bg), `light base not white: ${m1.bg}`)
    // Sidebar collapsed by default on desktop.
    assert.equal(m1.sidebar.includes('collapsed'), true, 'sidebar should start collapsed')
    // Status bar carries a word/character count.
    assert.equal(m1.statusHasCount, true, 'status bar missing word/char count')

    // Default language: Chinese. The app stores lang in its session; read the
    // rendered status / any zh text rather than a DOM attribute the app may not set.
    const langHint = await Promise.race([
      app.evaluate(`(() => {
        const zh = [...document.querySelectorAll('.status-btn, .tab, .status-path')].some((n) => /[一-龥]/.test(n.textContent || ''))
        return { zhRendered: zh, lang: document.body.getAttribute('data-lang') || null }
      })()`),
      new Promise((_, rej) => setTimeout(() => rej(new Error('langHint timeout')), 3000))
    ])
    record('language', JSON.stringify(langHint))
    assert.equal(langHint.zhRendered, true, 'default UI not rendered in Chinese')

    // Sidebar feature retention is covered by the existing
    // test:activity-bar-toggle-ui.mjs (files / outline / search open and hide).
    // Here we only record the default collapsed state once more, read-only.
    const sidebarAfter = await Promise.race([
      app.evaluate(`(() => {
        const sidebar = document.querySelector('.pane-left')
        return sidebar ? { collapsed: sidebar.classList.contains('collapsed') } : null
      })()`),
      new Promise((_, rej) => setTimeout(() => rej(new Error('sidebar read timeout')), 3000))
    ])
    record('sidebar-default', JSON.stringify(sidebarAfter))
    await shot(app, '02-sidebar-collapsed')
  } finally {
    await stopBuiltElectron(app, { removeProfile: true })
  }
  await writeFile(join(outDir, 'probe-report.json'), JSON.stringify(report, null, 2), 'utf8')
  console.log('PROBE_DIR ' + outDir)
  console.log('SCREENSHOTS ' + report.screenshots.join(' | '))
  console.log('REPORT ' + join(outDir, 'probe-report.json'))
}

main().catch(async (error) => {
  report.ok = false
  report.error = String(error?.message || error)
  console.error('PROBE_FAIL', report.error)
  try { await writeFile(join(outDir, 'probe-report.json'), JSON.stringify(report, null, 2), 'utf8') } catch {}
  process.exit(1)
})
