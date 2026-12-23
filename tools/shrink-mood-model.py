"""Makes public/mood/ from Horizon-Labs/multilingual-sentiment-small.

Keeps only the word pieces that Finnish and English use, and stores the weights in 8 bits.

    pip install onnx onnxruntime onnx-ir tokenizers pyarrow
    python tools/shrink-mood-model.py MODEL_DIR EN_FI.parquet public/mood

MODEL_DIR holds tokenizer.json and onnx/model_quantized.onnx from the model's page (version 3144be6).
EN_FI.parquet is en-fi/train-00000-of-00001.parquet from the dataset Helsinki-NLP/opus-100.
"""

import collections
import json
import random
import string
import sys
from pathlib import Path

import onnx
import pyarrow.parquet as pq
from onnx import numpy_helper
from onnxruntime.quantization.matmul_nbits_quantizer import MatMulNBitsQuantizer
from tokenizers import Tokenizer

MIN_COUNT = 10
LETTERS = set(string.ascii_letters + string.digits + string.punctuation + "åäöÅÄÖšžŠŽéüß▁–—’‘”“…€°§½")

source, corpus, target = Path(sys.argv[1]), sys.argv[2], Path(sys.argv[3])
original = json.loads((source / "tokenizer.json").read_text())["model"]
numbers = original["vocab"]
pieces = {number: piece for piece, number in numbers.items()}
ranks = {tuple(pair): rank for rank, pair in enumerate(original["merges"])}

# Count the pieces in 450,000 sentence pairs, Finnish also in lower case, as speech recognition often writes it.
tokenizer = Tokenizer.from_file(str(source / "tokenizer.json"))
tokenizer.no_truncation()
pairs = pq.read_table(corpus)["translation"].to_pylist()
random.seed(1)
random.shuffle(pairs)
pairs = pairs[3000:453000]  # The first 3,000 are left for testing.
counts = collections.Counter()
for i in range(0, len(pairs), 20000):
    part = pairs[i : i + 20000]
    texts = [p["fi"] for p in part] + [p["en"] for p in part] + [p["fi"].lower() for p in part]
    for encoded in tokenizer.encode_batch_fast(texts):
        counts.update(encoded.ids)


def steps(piece):
    """The smaller pieces that are joined on the way to this one."""
    parts, used = list(piece), set()
    while len(parts) > 1:
        rank, i = min((ranks.get(pair, float("inf")), i) for i, pair in enumerate(zip(parts, parts[1:])))
        if rank == float("inf"):
            break
        parts[i : i + 2] = [parts[i] + parts[i + 1]]
        used.add(parts[i])
    return used


special = [pieces[i] for i in range(4)]
common = {pieces[number] for number, count in counts.items() if count >= MIN_COUNT}
keep = set(special) | LETTERS | {f"<0x{i:02X}>" for i in range(256)} | common
for piece in common:
    if len(piece) > 2 and piece not in special and not piece.startswith("<0x"):
        keep |= steps(piece)
kept = sorted(numbers[piece] for piece in keep if piece in numbers)
assert kept[:4] == [0, 1, 2, 3]

tokens = [pieces[number] for number in kept]
new = {piece: i for i, piece in enumerate(tokens)}
merges = [new[p] for a, b in original["merges"] if a in new and b in new and a + b in new for p in (a, b)]
target.mkdir(parents=True, exist_ok=True)
(target / "words.json").write_text(json.dumps({"tokens": tokens, "merges": merges}, ensure_ascii=False, separators=(",", ":")))

model = onnx.load(source / "onnx/model_quantized.onnx")
for tensor in model.graph.initializer:
    if tensor.name.endswith("tok_embeddings.weight_quantized"):
        tensor.CopyFrom(numpy_helper.from_array(numpy_helper.to_array(tensor)[kept], tensor.name))
quantizer = MatMulNBitsQuantizer(model, bits=8, block_size=32, is_symmetric=True, accuracy_level=4)
quantizer.process()
quantizer.model.save_model_to_file(str(target / "model.onnx"), False)
print(len(tokens), "word pieces,", len(merges) // 2, "merges")
