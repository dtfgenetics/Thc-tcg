import sys, json, hashlib, io, zipfile
from pathlib import Path
sys.path.insert(0,'/mnt/data/Genetic_Wars_Foundational_Print')
from build_cards import *
source=Path('/mnt/data'); out=Path(__file__).parent
z=zipfile.ZipFile(source/'Genetic_Wars_Genesis_1_6_Source.zip'); master=json.loads(z.read('master.json')); e=next(x for x in master['environment_card_register'] if x['collector_id']=='ENV-012'); types={t['id']:t for t in master['environment_types']}
assert e['eligible_type_ids']==['frost', 'berry'] and all(b=={'atk':100,'def':100} for b in e['type_bonuses'].values())
bg=Image.open(source/'a_highly_detailed_vibrant_fantasy_landscape_scene.png').convert('RGB')
ref=Image.open(source/'tropical_paradise_trading_card.png').convert('RGB'); assert ref.width*7==ref.height*5; ref=ref.resize((W,H),R)
mask=Image.new('L',(W,H));d=ImageDraw.Draw(mask)
d.rectangle((0,0,47,H),fill=255);d.rectangle((W-48,0,W,H),fill=255);d.rectangle((0,0,415,22),fill=255);d.rectangle((W-415,0,W,22),fill=255);d.rectangle((0,H-37,W,H),fill=255)
for pts in [[(0,0),(415,0),(280,70),(180,123),(105,217),(0,265)],[(W,0),(W-415,0),(W-280,70),(W-180,123),(W-105,217),(W,265)],[(0,H),(430,H),(260,H-59),(165,H-145),(75,H-245),(0,H-280)],[(W,H),(W-430,H),(W-260,H-59),(W-165,H-145),(W-75,H-245),(W,H-280)]]: d.polygon(pts,fill=255)
mask=mask.filter(ImageFilter.GaussianBlur(1.2))
im=fit(bg,(W,H));tint=Image.new('RGB',(W,H),'#061218');a=np.repeat(np.interp(np.arange(H),[0,160,900,1090,1240,2100],[190,50,24,85,223,240]).astype(np.uint8)[:,None],W,axis=1);im=Image.composite(tint,im,Image.fromarray(a))
artrect=(52,184,1448,1115);im.paste(fit(bg,(1396,931)),artrect[:2]);ImageDraw.Draw(im).rectangle((50,184,1449,1117),outline='#d49c38',width=4);im.paste(ref,(0,0),mask)
ImageDraw.Draw(im).line((415,9,W-415,9),fill='#f7db83',width=5)
for off,col,ww in [(51,'#573006',5),(58,'#f7db83',3),(64,'#2a7fb5',2)]:ImageDraw.Draw(im).rectangle((off,off,W-1-off,H-1-off),outline=col,width=ww)
# Both approved assets at equal size, centered as a group. Original files unchanged.
composites=[];size=620;ey=440
for tid,ex in zip(e['eligible_type_ids'],[105,775]):
 t=types[tid];b=z.read(t['emblem_asset']);assert sha(b)==t['sha256'];orig=Image.open(io.BytesIO(b)).convert('RGBA');assert orig.size==(1254,1254)
 emblem=orig.resize((size,size),R);shadow=Image.new('RGBA',(W,H));sh=Image.new('RGBA',emblem.size,(0,0,0,230));sh.putalpha(emblem.getchannel('A'));shadow.paste(sh,(ex+4,ey+12),sh);shadow=shadow.filter(ImageFilter.GaussianBlur(13));im=Image.alpha_composite(im.convert('RGBA'),shadow).convert('RGB')
 box=(ex,ey,ex+size,ey+size);expected=im.crop(box);expected.paste(emblem,(0,0),emblem);im.paste(emblem,(ex,ey),emblem);composites.append((box,expected,tid,sha(b)))
panel(im,(100,1090,1400,1258),70,[(0,(35,49,82)),(.4,(12,27,44)),(1,(3,16,21))]);panel(im,(320,1275,1180,1370),38,[(0,(255,218,90)),(.43,(190,112,12)),(.52,(255,234,138)),(1,(124,66,5))]);panel(im,(104,1605,738,1775),42,[(0,(116,7,10)),(.40,(183,21,25)),(.55,(77,6,13)),(1,(36,4,12))]);panel(im,(762,1605,1396,1775),42,[(0,(5,38,106)),(.4,(15,102,178)),(.55,(3,34,92)),(1,(3,17,53))]);panel(im,(206,1810,1294,1930),44,[(0,(8,43,58)),(.4,(4,20,34)),(1,(1,11,18))])
boxes=[];boxes.append(text(im,'THC',750,132,140,650,foil=True,stroke=3,minsize=100));boxes.append(text(im,e['name'].upper(),750,1173,105,1190,foil=True,stroke=3,minsize=71));boxes.append(text(im,'DUO ENVIRONMENT',750,1323,63,790,path=BOLD,fill='#15110a',stroke=0,minsize=55))
lines=[e['effect_text'].split(' grants ')[0],'grants '+e['effect_text'].split(' grants ')[1]];assert ' '.join(lines)==e['effect_text']
boxes.append(text(im,'All revealed strains:',750,1400,58,1260,path=BODY,stroke=1,minsize=58))
for i,line in enumerate(lines):boxes.append(text(im,line,750,1460+i*61,58,1260,path=BODY,stroke=1,minsize=58))
boxes.append(text(im,'PER MATCHING TYPE',750,1571,49,1000,path=SANS,fill='#f5dfad',stroke=1,minsize=49));boxes.append(text(im,'+100 ATK',421,1690,94,560,path=BOLD,fill='#fff2dc',stroke=2,minsize=80));boxes.append(text(im,'+100 DEF',1079,1690,94,560,path=BOLD,fill='#e3f6ff',stroke=2,minsize=80));boxes.append(text(im,'GENETIC WARS TCG',750,1870,69,1000,foil=True,stroke=2,minsize=62));boxes.append(text(im,e['collector_id'],1242,1980,59,350,path=SANS,fill='#f5dfad',stroke=1,minsize=59))
for box,expected,tid,checksum in composites:assert im.crop(box).tobytes()==expected.tobytes(),tid
trim=out/'ENV-012_Frozen_Highlands.png';save(im,trim);bleed=Image.fromarray(np.pad(np.asarray(im),((75,75),(75,75),(0,0)),mode='edge'));assert bleed.crop((75,75,1575,2175)).tobytes()==im.tobytes();bp=out/'ENV-012_Frozen_Highlands_Bleed.png';save(bleed,bp)
for p,sz in [(trim,(1500,2100)),(bp,(1650,2250))]:
 chk=Image.open(p);assert chk.size==sz and abs(chk.info['dpi'][0]-600)<.1 and chk.info['icc_profile']
qa={'id':e['collector_id'],'name':e['name'],'effect':e['effect_text'],'types':e['eligible_type_ids'],'type_bonuses':e['type_bonuses'],'trim_px':[1500,2100],'bleed_px':[1650,2250],'export_ppi':600,'native_background_effective_ppi':round(min(bg.width/1396,bg.height/931)*600,1),'native_frame_ppi':424,'emblems':[{'type':tid,'rect':list(box),'source_sha256':checksum,'composite_verified':True} for box,_,tid,checksum in composites],'text_boxes':boxes,'status':'dimensionally verified visual proof; owner and physical print approval pending','bleed_method':'edge extension; printer-specific acceptance pending'};(out/'QA.json').write_text(json.dumps(qa,indent=2));im.resize((600,840),R).save(out/'preview.jpg',quality=94)
# Single exact-size home-print proof on Letter.
pdf=out/'ENV-012_Frozen_Highlands_Print.pdf';c=canvas.Canvas(str(pdf),pagesize=(612,792));x,y=216,270;c.drawImage(ImageReader(im),x,y,width=180,height=252);c.setLineWidth(.5)
for a in [x,x+180]:
 for b in [y,y+252]:
  sy=1 if b==y+252 else -1;sx=1 if a==x+180 else -1;c.line(a,b+sy*3,a,b+sy*12);c.line(a+sx*3,b,a+sx*12,b)
c.setFont('Helvetica',11);c.drawCentredString(306,230,'Print at Actual Size / 100% - 2.5 x 3.5 inches');c.rect(270,125,72,72);c.drawCentredString(306,110,'1 inch calibration square');c.save()
print(json.dumps({k:qa[k] for k in ['id','trim_px','bleed_px','native_background_effective_ppi','emblems']},indent=2))
