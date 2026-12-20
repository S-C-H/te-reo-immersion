import hashlib
import json
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
def require(condition,message):
    if not condition: raise ValueError(message)
def validate():
    manifest=json.loads((ROOT/'data/manifest.json').read_text())
    all_ids=set()
    for name in ('vocabulary','phrases'):
        meta=manifest['datasets'][name]
        body=(ROOT/'data'/meta['path']).read_bytes()
        require(hashlib.sha256(body).hexdigest()==meta['sha256'], f'{name}: checksum')
        payload=json.loads(body)
        entries=payload['entries']
        require(len(entries)==meta['count'], f'{name}: count')
        require([x['rank'] for x in entries]==list(range(1,len(entries)+1)), f'{name}: ranks')
        forms=set()
        for e in entries:
            require(e['id'] not in all_ids, f"duplicate ID {e['id']}")
            all_ids.add(e['id'])
            require(e['review_status'] in ('provisional','reviewed'), f"review {e['id']}")
            require(e['source'] and e['maori'].strip(), f"empty field {e['id']}")
            require(e['maori']==unicodedata.normalize('NFC',e['maori']), f"NFC {e['id']}")
            require(isinstance(e['english'],list) and e['english'], f"forms {e['id']}")
            for f in e['english']:
                require(f and f==f.strip().lower() and f not in forms, f"duplicate/invalid form: {f}")
                forms.add(f)
            require(set(e['form_overrides'])<=set(e['english']), f"overrides {e['id']}")
            if name=='phrases': require(e['match_policy'] in ('exact-sentence','manual-only'), f"phrase policy {e['id']}")
        print(f'{name}: {len(entries)} valid entries')
    require(manifest['tiers']==[n for n in (100,200,500,1000,2000) if n<=manifest['datasets']['vocabulary']['count']], 'tier mismatch')
if __name__=='__main__': validate()
