// node art/motion/unpack.mjs <from folder> <to folder>: undoes meshopt compression so bake.py can read the clips.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";

const [from, to] = process.argv.slice(2);
await MeshoptDecoder.ready;
mkdirSync(to, { recursive: true });
for (const file of readdirSync(from).filter((f) => f.endsWith(".glb"))) {
  const raw = readFileSync(join(from, file));
  const size = raw.readUInt32LE(12);
  const doc = JSON.parse(raw.subarray(20, 20 + size));
  const bin = raw.subarray(28 + size);
  const out = Buffer.alloc(Math.max(...doc.buffers.map((b) => b.byteLength)) + bin.length);
  bin.copy(out);
  let end = Math.ceil(bin.length / 4) * 4;
  const parts = [out.subarray(0, end)];
  for (const view of doc.bufferViews) {
    const packed = view.extensions?.EXT_meshopt_compression;
    if (!packed) continue;
    const { byteOffset = 0, byteLength, byteStride, count, mode, filter } = packed;
    const data = Buffer.alloc(Math.ceil((count * byteStride) / 4) * 4);
    MeshoptDecoder.decodeGltfBuffer(new Uint8Array(data.buffer, data.byteOffset, count * byteStride), count, byteStride, bin.subarray(byteOffset, byteOffset + byteLength), mode, filter);
    Object.assign(view, { buffer: 0, byteOffset: end });
    delete view.extensions;
    delete view.byteStride;
    parts.push(data);
    end += data.length;
  }
  doc.buffers = [{ byteLength: end }];
  const text = Buffer.from(JSON.stringify(doc));
  const json = Buffer.concat([text, Buffer.alloc((4 - (text.length % 4)) % 4, " ")]);
  const head = Buffer.alloc(20);
  head.write("glTF");
  [2, 28 + json.length + end, json.length, 0x4e4f534a].forEach((n, i) => head.writeUInt32LE(n, 4 + i * 4));
  const middle = Buffer.alloc(8);
  middle.writeUInt32LE(end, 0);
  middle.writeUInt32LE(0x004e4942, 4);
  writeFileSync(join(to, file), Buffer.concat([head, json, middle, ...parts]));
}
