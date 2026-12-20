"""Embed the current approved/provisional corpus as the offline fallback."""
import argparse,json
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
bundle={name:json.loads((ROOT/'data'/f'{name}.json').read_text()) for name in ('manifest','vocabulary','phrases')}
template=(ROOT/'src/userscript.template.js').read_text()
out=template.replace('/* FALLBACK_DATA */ null',json.dumps(bundle,ensure_ascii=False,separators=(',',':')))
path=ROOT/'te-reo-immersion.user.js'
parser=argparse.ArgumentParser();parser.add_argument('--check',action='store_true');args=parser.parse_args()
if args.check:
 if path.read_text()!=out: raise SystemExit('Stale userscript; run scripts/build_userscript.py')
else:path.write_text(out)
