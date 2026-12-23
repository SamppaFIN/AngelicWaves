import { InferenceSession, Tensor, env } from "onnxruntime-web/wasm";
import wasm from "onnxruntime-web/ort-wasm-simd-threaded.wasm?url";
import { MOOD_CACHES } from "./cache";
import { WordPieces } from "./words";

export type Mood = "positive" | "neutral" | "negative";
export type ToWorker = { start: string } | { id: number; text: string };
export type FromWorker = { type: "progress"; share: number } | { type: "ready" } | { type: "failed" } | { type: "mood"; id: number; mood: Mood };

/** Change the number whenever the files in public/mood change. */
const MOOD_CACHE = `${MOOD_CACHES}-1`;

/** The order of the model's three outputs. */
const MOODS: Mood[] = ["negative", "neutral", "positive"];
/** Longer phrases are cut here, in word pieces. */
const LONGEST = 256;

const send = (message: FromWorker) => postMessage(message);

/** From this device if it is there already, otherwise from the site. */
async function get(url: string, onProgress?: (share: number) => void): Promise<Response> {
  const cache = await caches.open(MOOD_CACHE);
  const kept = await cache.match(url);
  if (kept) return kept;
  const response = await fetch(url);
  if (!response.ok || !response.body) throw new Error(`${url}: ${response.status}`);
  const total = Number(response.headers.get("content-length"));
  let loaded = 0;
  const counted = response.body.pipeThrough(
    new TransformStream<Uint8Array, Uint8Array>({
      transform(chunk, controller) {
        loaded += chunk.length;
        if (total) onProgress?.(Math.min(1, loaded / total));
        controller.enqueue(chunk);
      },
    }),
  );
  await cache.put(url, new Response(counted, { headers: { "content-type": response.headers.get("content-type") ?? "" } }));
  return (await cache.match(url))!;
}

/** Frees the space of files from older versions. */
async function tidy(current: string[]) {
  for (const name of await caches.keys()) if (name.startsWith(MOOD_CACHES) && name !== MOOD_CACHE) await caches.delete(name);
  const cache = await caches.open(MOOD_CACHE);
  for (const request of await cache.keys()) if (!current.includes(request.url)) await cache.delete(request);
}

async function prepare(base: string) {
  const files = { words: `${base}words.json`, model: `${base}model.onnx`, engine: new URL(wasm, location.href).href };
  env.wasm.numThreads = 1; // More threads need headers that GitHub Pages does not send.
  const words = new WordPieces(await (await get(files.words)).json());
  env.wasm.wasmBinary = await (await get(files.engine)).arrayBuffer();
  const model = await (await get(files.model, (share) => send({ type: "progress", share }))).arrayBuffer();
  const session = await InferenceSession.create(new Uint8Array(model), { executionProviders: ["wasm"] });
  void tidy(Object.values(files)).catch(console.error);

  return async (text: string): Promise<Mood> => {
    const pieces = words.encode(text).slice(0, LONGEST);
    const shape = [1, pieces.length];
    const { logits } = await session.run({
      input_ids: new Tensor("int64", BigInt64Array.from(pieces, BigInt), shape),
      attention_mask: new Tensor("int64", new BigInt64Array(pieces.length).fill(1n), shape),
    });
    const scores = logits!.data as Float32Array;
    return MOODS[scores.indexOf(Math.max(...scores))]!;
  };
}

let judge: ReturnType<typeof prepare>;
/** Phrases are judged one at a time, in the order they were said. */
let queue = Promise.resolve();

addEventListener("message", ({ data }: MessageEvent<ToWorker>) => {
  if ("start" in data) {
    judge = prepare(data.start);
    judge.then(
      () => send({ type: "ready" }),
      (error) => {
        console.error(error);
        send({ type: "failed" });
      },
    );
    return;
  }
  queue = queue.then(async () => send({ type: "mood", id: data.id, mood: await (await judge)(data.text) })).catch(console.error);
});
