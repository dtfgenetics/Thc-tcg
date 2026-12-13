"""Rebuild the derived SQLite catalog atomically from tracked JSON; never edit it directly."""
import json, sqlite3, os, tempfile
from pathlib import Path
ROOT=Path(__file__).resolve().parent
def read(name): return json.loads((ROOT/f'{name}.json').read_text())
def payload(value): return json.dumps(value,ensure_ascii=False,sort_keys=True)
SCHEMA='''
CREATE TABLE slots(id TEXT PRIMARY KEY,type TEXT NOT NULL,status TEXT NOT NULL);
CREATE TABLE effects(key TEXT PRIMARY KEY,implementation TEXT NOT NULL,payload TEXT NOT NULL);
CREATE TABLE cards(id TEXT PRIMARY KEY REFERENCES slots(id),name TEXT NOT NULL,type TEXT NOT NULL,status TEXT NOT NULL,revision INTEGER NOT NULL,atk INTEGER,def INTEGER,effect TEXT NOT NULL REFERENCES effects(key),text TEXT NOT NULL,payload TEXT NOT NULL);
CREATE TABLE family(id TEXT PRIMARY KEY,status TEXT NOT NULL);
CREATE TABLE affinity(id TEXT PRIMARY KEY);
CREATE TABLE card_family(card_id TEXT REFERENCES cards(id),family_id TEXT REFERENCES family(id),PRIMARY KEY(card_id,family_id));
CREATE TABLE card_affinity(card_id TEXT REFERENCES cards(id),affinity_id TEXT REFERENCES affinity(id),PRIMARY KEY(card_id,affinity_id));
CREATE TABLE editions(id TEXT PRIMARY KEY,card_id TEXT REFERENCES cards(id),revision INTEGER,artwork TEXT);
'''
def build(out=ROOT/'catalog.sqlite'):
    out=Path(out); fd,temp=tempfile.mkstemp(dir=out.parent,prefix='.catalog-',suffix='.sqlite');os.close(fd)
    try:
        cards,slots,effects=map(read,('cards','slots','effects'))
        with sqlite3.connect(temp) as db:
            db.execute('PRAGMA foreign_keys=ON');db.executescript(SCHEMA)
            db.executemany('INSERT INTO slots VALUES (?,?,?)',[(s['id'],s['type'],s['status']) for s in slots])
            db.executemany('INSERT INTO effects VALUES (?,?,?)',[(e['key'],e.get('implementation','operation-data'),payload(e)) for e in effects])
            db.executemany('INSERT INTO family VALUES (?,?)',[(f['id'],f['status']) for f in read('families')]);db.executemany('INSERT INTO affinity VALUES (?)',[(a['id'],) for a in read('affinities')])
            db.executemany('INSERT INTO cards VALUES (?,?,?,?,?,?,?,?,?,?)',[(c['id'],c['name'],c['type'],c['status'],c.get('revision',1),c.get('atk'),c.get('def'),c['effect'],c['text'],payload(c)) for c in cards])
            for c in cards:
                db.executemany('INSERT INTO card_family VALUES (?,?)',[(c['id'],f) for f in c.get('families',[])])
                db.executemany('INSERT INTO card_affinity VALUES (?,?)',[(c['id'],a) for a in c.get('affinities',[])])
            db.executemany('INSERT INTO editions VALUES (?,?,?,?)',[(e['id'],e['card_id'],e['revision'],e.get('artwork')) for e in read('editions')])
            assert db.execute('PRAGMA integrity_check').fetchone()[0]=='ok'; assert not db.execute('PRAGMA foreign_key_check').fetchall()
            assert db.execute('SELECT count(*) FROM cards').fetchone()[0]==len(cards)
            for c in cards:
                assert json.loads(db.execute('SELECT payload FROM cards WHERE id=?',(c['id'],)).fetchone()[0])==c
        os.replace(temp,out)
        print(f'SQLite rebuilt: {len(cards)} records, {len(slots)} slots; all payloads and foreign keys verified.')
    finally:
        if os.path.exists(temp):os.unlink(temp)
if __name__=='__main__':build()
