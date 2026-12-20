"""Download candidate dictionary entries for review; never publishes them as translations."""
import json
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin,urlsplit
from urllib.request import Request,urlopen

INDEX='https://kaikki.org/dictionary/M%C4%81ori/index.html'
class Links(HTMLParser):
    def __init__(self): super().__init__(); self.links=[]
    def handle_starttag(self,tag,attrs):
        if tag=='a':
            self.links.extend(v for k,v in attrs if k=='href' and v and v.endswith('.jsonl'))
def get(url,limit):
    with urlopen(Request(url,headers={'User-Agent':'TeReoImmersionCandidateReview/1.0'}),timeout=45) as response:
        if urlsplit(response.geturl()).hostname!='kaikki.org': raise ValueError('unexpected source redirect')
        body=response.read(limit+1)
        if len(body)>limit: raise ValueError('source exceeds limit')
        return body
def main():
    parser=Links(); parser.feed(get(INDEX,2_000_000).decode())
    urls=[urljoin(INDEX,l) for l in parser.links]
    urls=[u for u in urls if urlsplit(u).hostname=='kaikki.org' and urlsplit(u).scheme=='https']
    if len(set(urls))!=1: raise ValueError('Māori-specific JSONL link missing/ambiguous; check upstream')
    url=urls[0]; rows=[]
    for line in get(url,25_000_000).splitlines():
        entry=json.loads(line)
        if entry.get('lang_code')!='mi' or entry.get('pos') not in ('noun','verb','adj','adv','phrase'): continue
        glosses=[g for sense in entry.get('senses',[]) for g in sense.get('glosses',[]) if isinstance(g,str)]
        if glosses: rows.append({'maori':entry['word'],'pos':entry['pos'],'glosses':glosses,'review_status':'unreviewed'})
    if not rows: raise ValueError('no Māori candidates')
    output=Path('review');output.mkdir(exist_ok=True)
    (output/'wiktionary-candidates.json').write_text(json.dumps({'source':url,'attribution':'Wiktionary contributors via Wiktextract/Kaikki','license':'CC BY-SA / GFDL (Wiktionary source terms)','entries':rows},ensure_ascii=False,indent=2)+'\n')
    print(f'{len(rows)} candidate records saved for review')
if __name__=='__main__':main()
