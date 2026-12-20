"""Deterministically build client data and a content-addressed manifest."""
import argparse
import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
def dump(obj):
    return (json.dumps(obj, ensure_ascii=False, indent=2) + "\n").encode("utf-8")

def build():
    outputs = {}
    meta = {}
    for name in ("vocabulary", "phrases"):
        entries = json.loads((ROOT / "sources" / f"{name}.json").read_text())
        entries.sort(key=lambda x: x["rank"])
        body = dump({"schema_version": 1, "language": "mi", "entries": entries})
        outputs[f"{name}.json"] = body
        meta[name] = {"path": f"{name}.json", "count": len(entries),
                      "sha256": hashlib.sha256(body).hexdigest()}
    version = hashlib.sha256(b"".join(outputs.values())).hexdigest()[:16]
    outputs["manifest.json"] = dump({"schema_version": 1, "version": version,
        "language": "mi", "source_language": "en", "datasets": meta,
        "tiers": [n for n in (100,200,500,1000,2000) if n <= meta["vocabulary"]["count"]],
        "review_status": "provisional", "refresh_hours": 24})
    return outputs

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    for name, body in build().items():
        path = ROOT / "data" / name
        if args.check:
            if not path.exists() or path.read_bytes() != body:
                raise SystemExit(f"Stale generated file: {path}; run scripts/build_corpus.py")
        else:
            path.write_bytes(body)
