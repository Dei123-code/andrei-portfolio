// Read-only smoke test. Never insert test votes or comments in the hosted database.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const root=readFileSync('assets/feedback.js','utf8').match(/const api='(https:\/\/[^']+)'/)[1];
const origin='https://dei123-code.github.io';
async function verify(path,body){
  const res=await fetch(root+path,{headers:{origin},method:body?'POST':'GET',body:body?JSON.stringify(body):undefined,redirect:'manual',signal:AbortSignal.timeout(15000)});
  console.log(path,res.status,res.headers.get('content-type'),res.headers.get('access-control-allow-origin'));
  assert.equal(res.status,200);
  assert.equal(res.headers.get('access-control-allow-origin'),origin);
  return res.json();
}
assert.ok(Array.isArray(await verify('ratings')));
assert.ok(Array.isArray((await verify('comments?film=project-01')).items));
const summary=await verify('summary',{film:'project-01',token:crypto.randomUUID().replaceAll('-','').repeat(2)});
assert.equal(summary.mine,0);
assert.ok(Number.isInteger(summary.comments)&&Number.isInteger(summary.votes));
const admin=await fetch(new URL('/moderate',root),{redirect:'manual'});
assert.equal(admin.status,403);
console.log('Anonymous read access, origin and private moderation checks passed.');
