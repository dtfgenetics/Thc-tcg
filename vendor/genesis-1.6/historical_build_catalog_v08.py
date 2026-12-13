import json, pathlib, sqlite3
P=pathlib.Path('.')
def write(n,x): (P/n).write_text(json.dumps(x,indent=2,ensure_ascii=False)+'\n')
legacy=json.loads((P/'legacy.json').read_text())
counts={'Strain':500,'Equipment':200,'Environment':150,'Pressure':150}
prefix={'Strain':'S','Equipment':'E','Environment':'N','Pressure':'P'}
# Stable existing engine IDs; reserve remaining IDs without making fake cards.
slots=[]; records=[]; effects={}
for c in legacy:
    c['status']='prototype'; c['revision']=1; c['rarity']=None; c['artwork']=None
    c['familyStatus']='provisional' if c['type']=='Strain' else None
    c['terpeneEvidence']=None
    records.append(c)
    effects[c['effect']]={'key':c['effect'],'cardType':c['type'],'implementation':'legacy-engine','description':c['text']}
# New concepts are not legal in matches until implemented and tested.
drafts={
'Strain': [('Berry Lemonade',2300,1900,'Acid Burst','On deployment, choose an opposing revealed strain; it loses 400 DEF until turn end.'),('Blue Widow',2200,1800,'Widow’s Web','Once per field stay, when attacked, reduce attacker ATK by 600 for combat.'),('Northern Lights',1800,2400,'Aurora Shield','Reduce combat LP damage to your controller by 400.'),('Original Haze',2200,2000,'Phantom Mist','When attacked, ignore up to 400 of attacker’s temporary ATK bonuses.'),('Agent Orange',2700,1500,'Solar Flare','When destroying a strain as attacker, deal 400 additional LP damage.'),('Rainbow Bubblegum',1800,2200,'Prismatic Barrier','On deployment, cleanse one revealed allied strain.'),('Cali Orange',2300,1900,'Citrus Renewal','On deployment, heal 400 LP.'),('Blueberry Butcher',2700,1500,'Butcher’s Mark','Gain 400 ATK when attacking a defense-position strain with printed DEF above your printed ATK.'),('Somango XXL',2600,1600,'Colossal Defense','Gain 400 DEF when defending in Defense Position.'),('Frequency Shift',2500,1500,'Resonance','On deployment, another revealed allied strain gains 600 ATK until turn end.')],
'Equipment':[('Protective Canopy','Prevent one attached strain’s destruction, then discard this Equipment.'),('Anchor of Ancestry','Attached strain gains 400 DEF if another revealed ally shares a family.'),('Renewal Charm','Heal 800 LP.'),('Pressure Breaker','Remove a chosen active persistent Pressure.'),('Divine Ward','Prevent the next banishment of attached strain, then discard this Equipment.'),('Spectrum Lens','Attached Citrus-affinity strain gains 600 ATK.'),('Forest Aegis','Attached Forest-affinity strain gains 600 DEF.'),('Vitality Surge','Restore up to 1000 accumulated stat loss from each revealed allied strain.')],
'Environment':[('Forest Sanctuary','All revealed Forest-affinity strains gain 300 DEF.'),('Citrus Sunrise','All revealed Citrus-affinity strains gain 300 ATK.'),('Floral Twilight','All revealed Floral-affinity strains gain 300 DEF.'),('Earthbound Valley','All revealed Earth-affinity strains gain 300 DEF.'),('Genetic Eclipse','All Ascension bonuses are reduced by 1000 while active, to a minimum bonus of zero.'),('Still Air','All strains lose 200 ATK and gain 200 DEF.')],
'Pressure':[('Powdery Mildew','Persistent: end of every turn, all active strains accumulate 1000 DEF loss.'),('Root Rot','Persistent: end of every turn, all active strains accumulate 1000 ATK loss.'),('Thrip Invasion','Persistent: end of every turn, all active strains accumulate 500 ATK and DEF loss.'),('Genetic Suppression','When an ascended opposing strain attacks, reduce its Ascension bonus by 2000 for that combat.'),('Wildfire','When opponent deploys a third strain, banish all their active strains.'),('Genetic Oblivion','When an opposing strain attacks, banish that strain.'),('Terminal Infection','Persistent: at end of every turn, banish strains with zero DEF.'),('Dormancy','When an opposing strain attacks, cancel that attack.')]
}
for typ,items in drafts.items():
    start=sum(c['type']==typ for c in records)
    for i,row in enumerate(items,start+1):
        id=f'{prefix[typ]}{i:02d}'
        c={'id':id,'name':row[0],'type':typ,'status':'draft','revision':1,'rarity':None,'artwork':None,'effect':f'draft_{id.lower()}','text':row[-1]}
        if typ=='Strain': c.update(atk=row[1],def_=row[2],abilityName=row[3],lineage=None,families=[],affinities=[],familyStatus='unverified',terpeneEvidence=None); c['def']=c.pop('def_')
        if typ=='Pressure':c['devastation']=row[0] in ['Wildfire','Genetic Oblivion','Terminal Infection']
        records.append(c);effects[c['effect']]={'key':c['effect'],'cardType':typ,'implementation':'unimplemented','description':c['text']}
for typ,num in counts.items():
    for i in range(1,num+1):
        id=f'{prefix[typ]}{i:02d}'; slots.append({'id':id,'type':typ,'status':next((c['status'] for c in records if c['id']==id),'reserved')})
write('cards.json',records);write('slots.json',slots);write('effects.json',list(effects.values()));write('families.json',[{'id':f,'status':'provisional'} for f in sorted({f for c in records for f in c.get('families',[])})]);write('affinities.json',[{'id':f,'kind':'fictional-game-tag'} for f in sorted({f for c in records for f in c.get('affinities',[])}|{'forest','spice'})]);write('editions.json',[])
write('rules.json',{'version':'0.8','players':2,'startingLP':10000,'maxLP':10000,'deckSize':30,'startingHand':7,'drawPerTurn':1,'handLimit':None,'minStrains':15,'standardCopies':2,'devastationCopies':1,'maxDevastation':3,'deploymentsPerTurn':1,'maxActiveStrains':3,'equipmentActivations':None,'equipmentAttachments':None,'pressureActivations':2,'setPressureSlots':3,'persistentPressurePerPlayer':1,'globalEnvironmentSlots':1,'environmentActivationsPerPlayerPerTurn':1,'ascensionUses':1,'ascensionDieSides':6,'ascensionMultiplier':1000,'infestationLoss':1000,'firstPlayerDraws':True,'firstPlayerAttacks':False,'banishmentPermanent':True})
# SQLite normalized index for authoring and querying; JSON remains source of truth.
p=P/'catalog.sqlite';p.unlink(missing_ok=True);db=sqlite3.connect(p);db.executescript('''PRAGMA foreign_keys=ON; CREATE TABLE slots(id TEXT PRIMARY KEY,type TEXT NOT NULL,status TEXT NOT NULL); CREATE TABLE cards(id TEXT PRIMARY KEY REFERENCES slots(id),name TEXT NOT NULL,type TEXT NOT NULL,status TEXT NOT NULL,revision INTEGER NOT NULL,atk INTEGER,def INTEGER,effect TEXT NOT NULL,text TEXT NOT NULL,payload TEXT NOT NULL); CREATE TABLE effects(key TEXT PRIMARY KEY,implementation TEXT NOT NULL,payload TEXT NOT NULL); CREATE TABLE family(id TEXT PRIMARY KEY,status TEXT NOT NULL); CREATE TABLE affinity(id TEXT PRIMARY KEY); CREATE TABLE card_family(card_id TEXT REFERENCES cards(id),family_id TEXT REFERENCES family(id),PRIMARY KEY(card_id,family_id)); CREATE TABLE card_affinity(card_id TEXT REFERENCES cards(id),affinity_id TEXT REFERENCES affinity(id),PRIMARY KEY(card_id,affinity_id)); CREATE TABLE editions(id TEXT PRIMARY KEY,card_id TEXT REFERENCES cards(id),revision INTEGER,artwork TEXT); CREATE INDEX card_search ON cards(type,status,name);''');db.executemany('INSERT INTO slots VALUES(:id,:type,:status)',slots)
for e in effects.values():db.execute('INSERT INTO effects VALUES(?,?,?)',(e['key'],e['implementation'],json.dumps(e)))
for f in json.loads((P/'families.json').read_text()):db.execute('INSERT INTO family VALUES(?,?)',(f['id'],f['status']))
for f in json.loads((P/'affinities.json').read_text()):db.execute('INSERT INTO affinity VALUES(?)',(f['id'],))
for c in records:
 db.execute('INSERT INTO cards VALUES(?,?,?,?,?,?,?,?,?,?)',(c['id'],c['name'],c['type'],c['status'],c['revision'],c.get('atk'),c.get('def'),c['effect'],c['text'],json.dumps(c)))
 for f in c.get('families',[]):db.execute('INSERT INTO card_family VALUES(?,?)',(c['id'],f))
 for f in c.get('affinities',[]):db.execute('INSERT INTO card_affinity VALUES(?,?)',(c['id'],f))
db.commit();print(db.execute('SELECT type,status,count(*) FROM slots GROUP BY type,status').fetchall());print(db.execute('PRAGMA integrity_check').fetchone());db.close()
