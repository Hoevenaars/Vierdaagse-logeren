import test from 'node:test';
import assert from 'node:assert/strict';
import { mediaBytes, mediaPayload, storagePointer } from '../packages/social-engine/src/media-object-store.mjs';

const original=Buffer.from('test-image');
test('legacy payload remains readable and default writes remain inline',async()=>{
  const payload=await mediaPayload(original,'image/webp',{enabled:false});
  assert.equal(payload,original.toString('base64'));
  assert.deepEqual(await mediaBytes(payload),original);
});
test('private storage pointer is content-addressed and verified on read/write',async()=>{
  const objects=new Map();
  const upload=async(id,bytes)=>objects.set(id,Buffer.from(bytes));
  const download=async(id)=>objects.get(id);
  const payload=await mediaPayload(original,'image/webp',{enabled:true,upload,download});
  assert.equal(storagePointer(payload).length,64);
  assert.deepEqual(await mediaBytes(payload,{download}),original);
  assert.equal(await mediaPayload(original,'image/webp',{enabled:true,upload,download}),payload);
});
test('invalid, missing or corrupted objects never produce verified pointers',async()=>{
  assert.throws(()=>storagePointer('storage:v1:../../bad'));
  await assert.rejects(mediaPayload(original,'image/webp',{enabled:true,upload:async()=>{},download:async()=>Buffer.from('other')}),/beschadigd/);
  await assert.rejects(mediaPayload(original,'image/webp',{enabled:true,upload:async()=>{throw new Error('upload failed')},download:async()=>original}),/upload failed/);
  await assert.rejects(mediaBytes('storage:v1:'+'a'.repeat(64),{download:async()=>{throw new Error('missing')}}),/missing/);
});
