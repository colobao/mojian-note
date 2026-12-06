import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {dateKey,createNote,backupLibrary} from '../src/main/localnote-library.js'
import {registerLocalNoteUpdater} from '../src/main/localnote-updater.js'
const base=await fs.mkdtemp(join(tmpdir(),'localnote-test-'))
try {
  const root=join(base,'notes'), dest=join(base,'backups'), now=new Date(2026,11,4,12)
  assert.equal(dateKey(now),'2026-12-04')
  const first=await createNote(root,'daily',now)
  assert.match(await fs.readFile(first.file,'utf8'),/今日计划/)
  await fs.writeFile(first.file,'用户修改内容')
  const second=await createNote(root,'daily',now)
  assert.equal(first.file,second.file); assert.equal(await fs.readFile(second.file,'utf8'),'用户修改内容')
  for(const kind of ['study','meeting','research','work']) {
    const a=await createNote(root,kind,now), b=await createNote(root,kind,now)
    assert.notEqual(a.file,b.file); assert.match(await fs.readFile(a.file,'utf8'),/2026-12-04/)
  }
  await assert.rejects(createNote(root,'../escape',now))
  await fs.mkdir(dest); await fs.mkdir(join(root,'assets')); await fs.writeFile(join(root,'assets','image.bin'),Buffer.from([0,1,255]))
  const b=await backupLibrary(root,dest,now)
  assert.equal(b.files,10); assert.equal(await fs.readFile(join(b.path,'每日笔记','2026-12-04.md'),'utf8'),'用户修改内容'); assert.deepEqual(await fs.readFile(join(b.path,'assets','image.bin')),Buffer.from([0,1,255]))
  assert.notEqual((await backupLibrary(root,dest,now)).path,b.path)
  await assert.rejects(backupLibrary(root,join(root,'assets'),now),/内部/)
  if(process.platform!=='win32') {
    await fs.symlink(dest,join(root,'external'))
    const c=await backupLibrary(root,dest,now); assert.equal(c.skipped,1)
  }
  const handlers=new Map(); registerLocalNoteUpdater({ipcMain:{handle:(n,fn)=>handlers.set(n,fn)}})
  assert.equal(handlers.get('update:check')().ok,false);assert.equal(handlers.get('update:install')(),false);assert.equal(handlers.get('update:setMode')(null,'auto'),'manual')
  console.log('LocalNote tests passed: local date, daily preservation, 4 templates, unique names, invalid type, attachment backup, repeated backups, nested destination refusal, symlink exclusion (non-Windows), upstream update disabled.')
} finally {await fs.rm(base,{recursive:true,force:true})}
