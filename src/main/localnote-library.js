// LocalNote Pro additions. Keep Markdown and attachments as ordinary files.
import fs from 'node:fs/promises'
import { join, relative, isAbsolute, sep } from 'node:path'
import { randomUUID } from 'node:crypto'

export const dateKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`
const templates = {
  daily: d => `# ${d} 每日笔记\n\n## 今日计划\n\n- [ ] \n\n## 工作与学习记录\n\n## 今日总结\n\n## 明日安排\n`,
  study: d => `# 学习笔记\n\n日期：${d}\n\n## 学习目标\n\n## 核心知识\n\n## 示例与练习\n\n## 待解决问题\n\n## 总结\n`,
  meeting: d => `# 会议纪要\n\n日期：${d}\n\n## 参会人员\n\n## 议题\n\n## 决议\n\n## 行动项\n\n- [ ] \n`,
  research: d => `# 科研笔记\n\n日期：${d}\n\n## 研究问题\n\n## 文献与假设\n\n## 方法与实验\n\n## 结果\n\n## 后续工作\n`,
  work: d => `# 工作计划\n\n日期：${d}\n\n## 目标\n\n- [ ] \n\n## 进度\n\n## 风险与问题\n\n## 下一步\n`
}
const within = (parent, child) => { const r = relative(parent,child); return r === '' || (!isAbsolute(r) && r !== '..' && !r.startsWith('..'+sep)) }

// ---------------------------- 模板库 (0.15.0) -------------------------------
// A template is an ordinary .md file under <library>/模板. Nothing is hidden in
// a database: the user can edit a template in the editor, add one by hand, or
// copy the folder to another machine.
export const TEMPLATE_DIR_NAME = '模板'
const IDENT = /^[^\\/:*?"<>|\r\n]{1,60}$/

export const BUILTIN_TEMPLATES = [
  {
    id: '每日笔记',
    description: '今日计划 · 记录 · 总结 · 明日安排',
    body: () => `# {{date}} 每日笔记\n\n## 今日计划\n\n- [ ] \n\n## 工作与学习记录\n\n## 今日总结\n\n## 明日安排\n`
  },
  {
    id: '学习笔记',
    description: '目标 · 核心知识 · 示例 · 待解决问题',
    body: () => `# 学习笔记\n\n日期：{{date}}\n\n## 学习目标\n\n## 核心知识\n\n## 示例与练习\n\n## 待解决问题\n\n## 总结\n`
  },
  {
    id: '会议纪要',
    description: '参会人员 · 议题 · 决议 · 行动项',
    body: () => `# 会议纪要\n\n日期：{{date}}\n\n## 参会人员\n\n## 议题\n\n## 决议\n\n## 行动项\n\n- [ ] \n`
  },
  {
    id: '科研笔记',
    description: '研究问题 · 文献假设 · 方法实验 · 结果',
    body: () => `# 科研笔记\n\n日期：{{date}}\n\n## 研究问题\n\n## 文献与假设\n\n## 方法与实验\n\n## 结果\n\n## 后续工作\n`
  },
  {
    id: '工作计划',
    description: '目标 · 进度 · 风险 · 下一步',
    body: () => `# 工作计划\n\n日期：{{date}}\n\n## 目标\n\n- [ ] \n\n## 进度\n\n## 风险与问题\n\n## 下一步\n`
  },
  {
    id: '读书笔记',
    description: '书名 · 摘录 · 想法 · 行动',
    body: () => `# 读书笔记\n\n书名：\n作者：\n读于：{{date}}\n\n## 一句话概括\n\n## 摘录\n\n> \n\n## 我的想法\n\n## 可以立刻做的事\n\n- [ ] \n`
  }
]

const clock = (d) => `${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`
function fillPlaceholders(text, { date, time, title }) {
  return String(text)
    .replace(/\{\{\s*date\s*\}\}/gi, date)
    .replace(/\{\{\s*time\s*\}\}/gi, time)
    .replace(/\{\{\s*datetime\s*\}\}/gi, `${date} ${time}`)
    .replace(/\{\{\s*title\s*\}\}/gi, title ?? '')
}

export async function templatesDir(root) {
  root = await ensureLibrary(root)
  return { root, dir: await childDir(root, TEMPLATE_DIR_NAME) }
}

// Creates the folder and writes any built-in template that is missing. An
// existing file is never touched: the user's edits survive.
export async function ensureTemplates(root) {
  const { root: real, dir } = await templatesDir(root)
  for (const tpl of BUILTIN_TEMPLATES) {
    const file = join(dir, `${tpl.id}.md`)
    const exists = await fs.access(file).then(() => true, () => false)
    if (!exists) await fs.writeFile(file, tpl.body(), { encoding: 'utf8', flag: 'wx' }).catch(() => {})
  }
  return { root: real, dir }
}

function describeTemplate(fileName, raw, d = new Date()) {
  const name = fileName.replace(/\.(md|markdown)$/i, '')
  const lines = String(raw).split(/\r?\n/)
  const heading = lines.find((l) => /^#\s+/.test(l))
  // The card shows what the template is called, not today's date: placeholders
  // are dropped here (they are filled only when a note is created).
  const title = (heading ? heading.replace(/^#\s+/, '') : name)
    .replace(/\{\{[^}]*\}\}/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim() || name
  const bodyLine = lines
    .map((l) => l.trim())
    .find(
      (l) =>
        l &&
        !l.startsWith('#') &&
        !l.startsWith('```') &&
        !l.startsWith('>') &&
        !l.startsWith('|') &&
        !/^([-*+]|\d+\.)\s/.test(l) &&
        !l.includes('{{') &&
        l !== '---'
    )
  const sections = lines.filter((l) => /^##\s+/.test(l)).length
  const description = bodyLine
    ? bodyLine.replace(/^[-*>]\s*/, '').replace(/[*_`>]/g, '').slice(0, 46)
    : sections
      ? `${sections} 个小节`
      : '空白模板'
  return { name, title, description }
}

export async function listTemplates(root, d = new Date()) {
  const { dir } = await ensureTemplates(root)
  const entries = await fs.readdir(dir, { withFileTypes: true })
  const templates = []
  for (const entry of entries) {
    if (entry.isSymbolicLink() || !entry.isFile()) continue
    if (!/\.(md|markdown)$/i.test(entry.name)) continue
    const file = join(dir, entry.name)
    const stat = await fs.stat(file).catch(() => null)
    if (!stat?.isFile()) continue
    const raw = await fs.readFile(file, 'utf8').catch(() => '')
    const builtin = BUILTIN_TEMPLATES.find((t) => `${t.id}.md` === entry.name)
    const described = describeTemplate(entry.name, raw, d)
    templates.push({
      id: entry.name,
      file,
      name: described.name,
      title: described.title,
      // Built-ins carry a hand-written one-liner; a user template gets its
      // first real sentence.
      description: builtin ? builtin.description : described.description,
      builtin: !!builtin,
      order: builtin ? BUILTIN_TEMPLATES.indexOf(builtin) : 999,
      mtime: stat.mtimeMs
    })
  }
  // Built-ins in the order above (每日笔记 first), then the user's own, by name.
  templates.sort((a, b) => (a.order - b.order) || a.name.localeCompare(b.name, 'zh'))
  return { dir, templates }
}

async function uniqueNotePath(root, base) {
  for (let i = 1; i < 1000; i++) {
    const file = join(root, i === 1 ? `${base}.md` : `${base}-${i}.md`)
    const exists = await fs.access(file).then(() => true, () => false)
    if (!exists) return file
  }
  throw new Error('同名笔记过多，请先整理笔记库。')
}

// 用模板新建笔记: the note lands in the library root so it shows up at the top
// of the file tree. {{date}} / {{time}} / {{title}} are filled from now.
export async function noteFromTemplate(root, templateId, now = new Date()) {
  if (!IDENT.test(String(templateId || ''))) throw new Error('模板名不合法。')
  const { root: real, dir } = await templatesDir(root)
  const file = join(dir, templateId)
  const actual = await fs.realpath(file).catch(() => null)
  if (!actual || !within(dir, actual)) throw new Error('模板不在模板库目录内。')
  const raw = await fs.readFile(actual, 'utf8')
  const date = dateKey(now)
  const time = clock(now)
  const name = templateId.replace(/\.(md|markdown)$/i, '')
  const body = fillPlaceholders(raw, { date, time, title: name })
  const target = await uniqueNotePath(real, `${name}-${date}`)
  await fs.writeFile(target, body, { encoding: 'utf8', flag: 'wx' })
  return { root: real, file: target }
}

// 新建模板: opens a skeleton in the editor; saving it is the edit.
export async function createTemplate(root, name, now = new Date()) {
  const clean = String(name || '').trim()
  if (!IDENT.test(clean)) throw new Error('模板名不能为空，且不能包含 \\ / : * ? " < > |')
  const { dir } = await templatesDir(root)
  const file = join(dir, `${clean}.md`)
  const exists = await fs.access(file).then(() => true, () => false)
  if (exists) throw new Error('同名模板已存在。')
  const body = `# ${clean}\n\n> 这是模板正文：新建笔记时会原样复制。\n> 可用占位符：{{date}} {{time}} {{datetime}} {{title}}\n\n## 一\n\n## 二\n\n## 三\n`
  await fs.writeFile(file, body, { encoding: 'utf8', flag: 'wx' })
  return { file, name: clean }
}
export async function ensureLibrary(root) {
  await fs.mkdir(root,{recursive:true})
  return fs.realpath(root)
}
async function childDir(root, name) {
  const path = join(root,name)
  await fs.mkdir(path,{recursive:true})
  const actual = await fs.realpath(path)
  if (!within(root,actual)) throw new Error('笔记子目录指向笔记库之外。')
  return actual
}
export async function createNote(root, kind, now = new Date()) {
  if (!Object.hasOwn(templates,kind)) throw new Error('未知模板')
  root = await ensureLibrary(root)
  const date = dateKey(now)
  const dir = await childDir(root, kind === 'daily' ? '每日笔记' : '模板笔记')
  const file = join(dir, kind === 'daily' ? `${date}.md` : `${date}-${kind}-${randomUUID().slice(0,8)}.md`)
  try { await fs.writeFile(file, templates[kind](date), {encoding:'utf8',flag:'wx'}) }
  catch(e) {
    if (e.code !== 'EEXIST' || kind !== 'daily') throw e
    const st = await fs.lstat(file)
    if (!st.isFile() || st.isSymbolicLink()) throw new Error('每日笔记不是普通文件。')
  }
  return {root,file}
}
// Copies on-disk files, not unsaved editor buffers. Never overwrites or follows symlinks.
export async function backupLibrary(source, destination, now = new Date()) {
  const root = await fs.realpath(source)
  const dest = await fs.realpath(destination)
  if (within(root,dest)) throw new Error('备份目录不能位于源笔记库内部。')
  const id = `LocalNote-${dateKey(now)}-${randomUUID().slice(0,8)}`
  const staging = join(dest,`${id}.partial`), final = join(dest,id)
  await fs.mkdir(staging)
  let files = 0, skipped = 0
  async function walk(from,to) {
    for (const entry of await fs.readdir(from,{withFileTypes:true})) {
      const a=join(from,entry.name), b=join(to,entry.name)
      if (entry.isSymbolicLink()) { skipped++; continue }
      if (entry.isDirectory()) { await fs.mkdir(b); await walk(a,b) }
      else if (entry.isFile()) { await fs.copyFile(a,b,1); files++ }
      else skipped++
    }
  }
  try { await walk(root,staging); await fs.rename(staging,final); return {path:final,files,skipped} }
  catch(e) { await fs.rm(staging,{recursive:true,force:true}).catch(()=>{}); throw e }
}
