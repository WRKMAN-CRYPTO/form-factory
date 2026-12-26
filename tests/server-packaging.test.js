import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
// Vercel's serverless file tracer does not reliably include imports with URL
// query suffixes. Browser entrypoints may be versioned; the API graph must not be.
test('each static relative API dependency is a traceable file without a URL query or hash',()=>{
 const visited=new Set();
 function walk(path){
  if(visited.has(path))return;
  visited.add(path);
  const source=readFileSync(path,'utf8');
  for(const m of source.matchAll(/(?:\bfrom\s*|\bimport\s*)(["'])(\.{1,2}\/[^"']+)\1/g)){
   const spec=m[2];
   assert.doesNotMatch(spec,/[?#]/,'Non-traceable server import: '+path+' → '+spec);
   const target=resolve(dirname(path),spec);
   assert.ok(existsSync(target),'Missing dependency: '+target);
   if(target.endsWith('.js'))walk(target);
  }
 }
 walk(fileURLToPath(new URL('../api/factory.js',import.meta.url)));
 assert.ok([...visited].some(p=>p.endsWith('/coordinator/protocol.js')));
 assert.ok([...visited].some(p=>p.endsWith('/machines/perception/profiles-002.js')));
});
