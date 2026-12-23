// 블렌더에서 뽑은 GLB를 휴대폰에서 빨리 받도록 줄여요 (EXT_meshopt_compression, 모양은 그대로).
// 쓰기: node prototypes/prayer-island/blender/pack.mjs <원본.glb> <결과.glb>
import { readFileSync, writeFileSync } from 'node:fs';
import { MeshoptEncoder as E } from 'meshoptimizer';
await E.ready;
const [,, src, dst] = process.argv; const b = readFileSync(src); const jl = b.readUInt32LE(12);
const j = JSON.parse(b.subarray(20, 20 + jl).toString('utf8')); const bin = b.subarray(20 + jl + 8);
const views = []; const parts = []; let at = 0; let plain = 0;
const push = (raw, count, stride, mode, target) => {
  const enc = mode === 'TRIANGLES' ? E.encodeIndexBuffer(raw, count, stride) : E.encodeVertexBuffer(raw, count, stride);
  const pad = (4 - (enc.length % 4)) % 4;
  views.push({ buffer: 1, byteOffset: plain, byteLength: count * stride, ...(mode === 'ATTRIBUTES' ? { byteStride: stride } : {}), target, extensions: { EXT_meshopt_compression: { buffer: 0, byteOffset: at, byteLength: enc.length, byteStride: stride, count, mode } } });
  parts.push(Buffer.from(enc), Buffer.alloc(pad)); at += enc.length + pad; plain += Math.ceil((count * stride) / 4) * 4; return views.length - 1;
};
const bytes = (acc) => { const v = j.bufferViews[acc.bufferView]; const o = (v.byteOffset || 0) + (acc.byteOffset || 0); return bin.subarray(o, o + v.byteLength - (acc.byteOffset || 0)); };
for (const m of j.meshes) for (const p of m.primitives) {
  const ia = j.accessors[p.indices]; const ib = bytes(ia); const wide = ia.componentType === 5125;
  const idx = Uint32Array.from({ length: ia.count }, (_, i) => (wide ? ib.readUInt32LE(i * 4) : ib.readUInt16LE(i * 2)));
  const [remap, unique] = E.reorderMesh(idx, true, true);           // 꼭짓점 순서를 바꿔 더 잘 줄어들게
  for (const a of Object.values(p.attributes)) {
    const acc = j.accessors[a]; const v = j.bufferViews[acc.bufferView]; const stride = v.byteStride; const s = bytes(acc); const out = new Uint8Array(unique * stride);
    for (let i = 0; i < acc.count; i++) { const k = remap[i]; if (k !== 0xffffffff) out.set(s.subarray(i * stride, i * stride + stride), k * stride); }
    acc.count = unique; acc.bufferView = push(out, unique, stride, 'ATTRIBUTES', 34962); delete acc.byteOffset;
  }
  const big = unique > 65535; const typed = big ? idx : Uint16Array.from(idx); ia.componentType = big ? 5125 : 5123;
  ia.bufferView = push(new Uint8Array(typed.buffer), ia.count, big ? 4 : 2, 'TRIANGLES', 34963); delete ia.byteOffset;
}
j.bufferViews = views; j.buffers = [{ byteLength: at }, { byteLength: plain, extensions: { EXT_meshopt_compression: { fallback: true } } }];
for (const k of ['extensionsUsed', 'extensionsRequired']) j[k] = [...new Set([...(j[k] || []), 'EXT_meshopt_compression'])];
let js = Buffer.from(JSON.stringify(j)); js = Buffer.concat([js, Buffer.alloc((4 - (js.length % 4)) % 4, 0x20)]); const body = Buffer.concat(parts);
const head = Buffer.alloc(20); head.write('glTF', 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(28 + js.length + body.length, 8); head.writeUInt32LE(js.length, 12); head.write('JSON', 16);
const h2 = Buffer.alloc(8); h2.writeUInt32LE(body.length, 0); h2.write('BIN\0', 4);
writeFileSync(dst, Buffer.concat([head, js, h2, body])); console.log(`${(b.length / 1024).toFixed(0)}KB → ${((28 + js.length + body.length) / 1024).toFixed(0)}KB`);
