// Regenerate the local, file:// compatible three.js releases in place.
// The two plain WebGL works are edited directly in their HTML files.
import { createRequire } from 'node:module'
import { readFile,writeFile } from 'node:fs/promises'
import { gzipSync } from 'node:zlib'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'

process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const require=createRequire(import.meta.url)
const {build}=require('esbuild')
const projects=['aurelis','kestrel-k9','vanta-vx9','starwhale','halcyon','world-tree','qian-ji']
for (const id of projects) {
  if (process.argv.length>2 && !process.argv.slice(2).includes(id)) continue
  const alias=['kestrel-k9','qian-ji'].includes(id)?{three:process.env.LEGACY_THREE || 'three-legacy'}:{}
  const result = await build({
    entryPoints:[id+'/source/src/main.js'],bundle:true,format:'iife',minify:true,
    write:false,alias,target:'es2020',charset:'utf8',legalComments:'inline',
    nodePaths:process.env.THREE_MODULES?process.env.THREE_MODULES.split(':'):[],
    loader:{'.css':'empty'}
  })
  const js=result.outputFiles[0].text.trimEnd().replace(/[ \t]+\n/g,'\n').replace(/^ +\t/gm,'\t')+'\n'
  if (id==='kestrel-k9' || id==='aurelis') await writeFile(id+'/app.js',js)
  else if(id==='vanta-vx9') {
    const page=await readFile(id+'/index.html','utf8')
    const file=page.match(/src="\.\/(assets\/[\w.-]+\.js)/)[1]
    await writeFile(id+'/'+file,js)
  } else {
    const file=id+'/index.html',page=await readFile(file,'utf8')
    const tag=id==='world-tree'?/const encoded="[^"]+";/:/<script type="module">[\s\S]+?<\/script>/
    const script=id==='world-tree'?'const encoded="'+gzipSync(js,{level:9}).toString('base64')+'";':
      '<script type="module">\n'+js.replace(/<\/script/gi,'<\\/script')+'</script>'
    assert.ok(tag.test(page))
    await writeFile(file,page.replace(tag,()=>script))
  }
  console.log(id,js.length)
}
