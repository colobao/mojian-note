// Throwaway diagnostic for the `[TOC]` round trip. Dumps the live PM doc, the
// serialized source the app would write back, and the rich DOM list/block
// structure around the TOC line. No assertions; report is the evidence.
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { launchBuiltElectron, stopBuiltElectron } from './lib/electron-test-app.mjs'
import { sleep } from './lib/cdp.mjs'
import { evaluateRace, shotRace, saveReport, cleanupProcessTree } from './lib/probe-resilient.mjs'

const projectRoot = join(fileURLToPath(new URL('..', import.meta.url)))
const runId = process.env.HM_RUN_ID || `toc-diag-${Date.now().toString(36)}`
const outDir = join(projectRoot, '.probe-tmp', runId)
const shotsDir = join(outDir, 'shots')
const profileDir = join(outDir, 'profile')
const fixture = join(outDir, 'probe.md')
const exePath = process.env.HM_TEST_APP_EXE || ''

const report = { runId, steps: [], exePath: exePath || 'dev out/main', ok: true }
const record = (step, detail) => { report.steps.push({ step, detail }); saveReport(report, outDir) }

const fixtureLines = [
  '# 第一章 概述',
  '正文一。',
  '## 1.1 背景',
  '正文二。',
  '## 1.2 目标',
  '正文三。',
  '# 第二章 方法',
  '正文四。',
  '',
  '[TOC]',
  '',
  'end line'
]

const visibleEditor = () => `[...document.querySelectorAll('.ProseMirror')].find((n) => n.textContent.includes('end line'))`

async function waitForEditor(app) {
  for (let i = 0; i < 120; i += 1) {
    const ok = await evaluateRace(app, `Boolean(${visibleEditor()}?.textContent.includes('end line'))`)
    if (ok === true) return
    await sleep(100)
  }
  throw new Error('fixture editor did not mount')
}

async function main() {
  await rm(outDir, { recursive: true, force: true })
  await mkdir(outDir, { recursive: true })
  await writeFile(fixture, fixtureLines.join('\n'), 'utf8')

  const app = await launchBuiltElectron({
    profileDir,
    port: Number(process.env.CDP_PORT || 13351),
    appArgs: [fixture, '--horsemd-input-trace'],
    executable: exePath || undefined,
    entrypoint: exePath ? null : undefined
  })
  try {
    await waitForEditor(app)
    await sleep(1000)

    const dump = await evaluateRace(app, `(() => {
      const H = globalThis.__hmSourceReprintHarness
      let liveSource = null, docStr = null, json = null
      if (H) {
        try { liveSource = H.liveSource() } catch (e) { liveSource = 'ERR ' + String(e) }
        try {
          const d = H.liveDoc()
          docStr = d?.toString?.()
          json = d?.toJSON?.()
        } catch (e) { docStr = 'ERR ' + String(e) }
      }
      const ed = ${visibleEditor()}
      const headings = [...ed.querySelectorAll('h1,h2,h3,h4,h5,h6')]
      const ulDetail = [...ed.querySelectorAll('ul')].map((ul) => {
        const items = [...ul.querySelectorAll('li')].map((li) => li.textContent.trim())
        const prev = ul.previousElementSibling
        return {
          classes: ul.className,
          itemCount: items.length,
          items,
          prevTag: prev?.tagName,
          prevText: prev?.textContent.trim()
        }
      })
      const blocks = ed ? [...ed.children].map((c) => ({ tag: c.tagName, cls: c.className, text: (c.textContent || '').slice(0, 80) })) : null
      const lists = ed ? [...ed.querySelectorAll('ul,ol')].map((l) => ({ tag: l.tagName, items: [...l.querySelectorAll('li')].map((li) => li.textContent.trim()) })) : null
      const allPanels = [...document.querySelectorAll('.hm-toc-list')].map((p) => {
        const chain = []
        let n = p
        for (let i = 0; i < 6 && n; i += 1) { chain.push(n.tagName + '.' + String(n.className || '').slice(0, 40)); n = n.parentElement }
        return { chain, text: p.textContent.trim().slice(0, 60) }
      })
      const editors = [...document.querySelectorAll('.ProseMirror')].map((e, i) => ({ i, head: e.textContent.trim().slice(0, 30) }))
      return {
        hasHarness: !!H,
        liveSource,
        docStr,
        tocErr: globalThis.__hmTocErr || null,
        tocDebug: globalThis.__hmTocDebug || null,
        allPanels,
        editors,
        headingTexts: headings.map((h) => h.textContent.trim()),
        ulDetail,
        blocks,
        lists,
        html: ed ? ed.innerHTML.slice(0, 4000) : null
      }
    })()`)
    record('dump', JSON.stringify(dump))

    await evaluateRace(app, `(() => { const p = document.querySelector('.hm-toc-list'); p?.scrollIntoView({ block: 'center' }); return Boolean(p) })()`)
    await sleep(400)
    await mkdir(shotsDir, { recursive: true })
    await shotRace(app, join(shotsDir, '00-toc-panel.png'))
  } finally {
    await stopBuiltElectron(app, { removeProfile: false }).catch(() => {})
    cleanupProcessTree(profileDir)
  }
  await saveReport(report, outDir)
  console.log('DIAG DONE ' + outDir)
}

main().catch(async (error) => {
  report.ok = false
  report.error = String(error?.message || error)
  console.error('PROBE_FAIL', report.error)
  try { await saveReport(report, outDir) } catch {}
  cleanupProcessTree(profileDir)
  process.exit(1)
})
