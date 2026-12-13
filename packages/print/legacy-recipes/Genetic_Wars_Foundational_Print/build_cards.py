from pathlib import Path
from PIL import Image,ImageDraw,ImageFont,ImageOps,ImageFilter,ImageCms
import numpy as np, json, zipfile, hashlib, io, argparse
from reportlab.pdfgen import canvas
from reportlab.lib.utils import ImageReader

W,H=1500,2100; PPI=600; BLEED=75
R=Image.Resampling.LANCZOS
FONT='/usr/share/fonts/truetype/noto/NotoSerifDisplay-Bold.ttf'
BODY='/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf'
BOLD='/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf'
SANS='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
if not Path(FONT).exists(): FONT=BOLD
ICC=ImageCms.ImageCmsProfile(ImageCms.createProfile('sRGB')).tobytes()

def sha(b):return hashlib.sha256(b).hexdigest()
def font(n,path=FONT):return ImageFont.truetype(path,n)
def gradient(size,stops):
    w,h=size; y=np.linspace(0,1,h); a=np.stack([np.interp(y,[s[0] for s in stops],[s[1][c] for s in stops]) for c in range(3)],axis=-1).astype('uint8');return Image.fromarray(np.repeat(a[:,None,:],w,axis=1),'RGB')
GOLD=[(0,(92,40,4)),(.12,(252,189,48)),(.27,(255,249,192)),(.40,(198,103,7)),(.56,(255,206,70)),(.74,(115,49,2)),(.86,(255,222,103)),(1,(108,50,4))]
FOIL=[(0,(255,251,210)),(.24,(255,219,105)),(.48,(181,92,4)),(.53,(255,236,141)),(.82,(230,149,20)),(1,(255,235,138))]

def text(im,txt,cx,cy,size,maxw,*,path=FONT,fill=None,foil=False,stroke=2,minsize=56):
    d=ImageDraw.Draw(im)
    while True:
        f=font(size,path); b=d.textbbox((0,0),txt,font=f,stroke_width=stroke); tw=b[2]-b[0];th=b[3]-b[1]
        if tw<=maxw:break
        size-=1
        if size<minsize:raise ValueError('Text cannot fit '+txt)
    x=int(cx-tw/2-b[0]);y=int(cy-th/2-b[1]);bounds=(x+b[0],y+b[1],x+b[2],y+b[3]); assert bounds[0]>=75 and bounds[2]<=W-75 and bounds[1]>=75 and bounds[3]<=H-75,(txt,bounds)
    d.text((x+3,y+5),txt,font=f,fill='#020509',stroke_width=stroke+2,stroke_fill='#020509')
    if foil:
        d.text((x,y),txt,font=f,fill='#f9c95a',stroke_width=stroke,stroke_fill='#552600')
        mask=Image.new('L',(tw,th));ImageDraw.Draw(mask).text((-b[0],-b[1]),txt,font=f,fill=255)
        im.paste(gradient((tw,th),FOIL),bounds[:2],mask)
    else:d.text((x,y),txt,font=f,fill=fill or '#fff6dc',stroke_width=stroke,stroke_fill='#07131b')
    return {'text':txt,'bounds':list(bounds),'font_px':size}

def octagon(rect,cut):
    x,y,X,Y=rect;return [(x+cut,y),(X-cut,y),(X,y+cut),(X,Y-cut),(X-cut,Y),(x+cut,Y),(x,Y-cut),(x,y+cut)]
def panel(im,rect,cut,stops):
    x,y,X,Y=rect;w=X-x;h=Y-y;d=ImageDraw.Draw(im)
    # Deep layered bevel with bright foil and black edge.
    d.polygon(octagon((x-5,y+5,X+5,Y+9),cut+3),fill='#080909')
    for inset,col in [(0,'#783b06'),(4,'#ffe3a0'),(9,'#c68721'),(13,'#522500')]:d.polygon(octagon((x+inset,y+inset,X-inset,Y-inset),max(5,cut-inset)),fill=col)
    mask=Image.new('L',(w,h));ImageDraw.Draw(mask).polygon(octagon((17,17,w-17,h-17),max(5,cut-17)),fill=255)
    im.paste(gradient((w,h),stops),(x,y),mask)
    d.line([(x+cut+4,y+5),(X-cut-4,y+5)],fill='#fff2b0',width=4);d.line([(x+cut+4,Y-5),(X-cut-4,Y-5)],fill='#ffcd51',width=3)
    d.line([(x+cut+12,y+20),(X-cut-12,y+20)],fill='#f9c761',width=2)

def fit(im,size):return ImageOps.fit(im,size,R,centering=(.5,.5))
def save(im,path):im.convert('RGB').save(path,dpi=(600,600),icc_profile=ICC,compress_level=6)

def build(source,out):
    out.mkdir(parents=True,exist_ok=True);(out/'trim').mkdir(exist_ok=True);(out/'bleed').mkdir(exist_ok=True);(out/'source_assets').mkdir(exist_ok=True)
    z=zipfile.ZipFile(source/'Genetic_Wars_Genesis_1_6_Source.zip'); master=json.loads(z.read('master.json')); envs=master['environment_card_register'][:7]; types={t['id']:t for t in master['environment_types']}
    landscape=Image.open(source/'a_vivid_highly_detailed_fantasy_landscape_illustr.png').convert('RGB');lw,lh=landscape.size
    ref=Image.open(source/'tropical_paradise_trading_card.png').convert('RGB');ref=ref.resize((W,H),R)
    # Retain real gold/sapphire frame ornament artwork without reusing any pre-rendered words.
    mask=Image.new('L',(W,H));d=ImageDraw.Draw(mask)
    d.rectangle((0,0,47,H),fill=255);d.rectangle((W-48,0,W,H),fill=255)
    d.rectangle((0,0,W,22),fill=255);d.rectangle((0,H-37,W,H),fill=255)
    d.polygon([(0,0),(415,0),(280,70),(180,123),(105,217),(0,265)],fill=255)
    d.polygon([(W,0),(W-415,0),(W-280,70),(W-180,123),(W-105,217),(W,265)],fill=255)
    d.polygon([(0,H),(430,H),(260,H-59),(165,H-145),(75,H-245),(0,H-280)],fill=255)
    d.polygon([(W,H),(W-430,H),(W-260,H-59),(W-165,H-145),(W-75,H-245),(W,H-280)],fill=255)
    mask=mask.filter(ImageFilter.GaussianBlur(1.2))
    rows=[]
    for i,e in enumerate(envs):
        tid=e['eligible_type_ids'][0];t=types[tid];b=z.read(t['emblem_asset']);assert sha(b)==t['sha256'];orig=Image.open(io.BytesIO(b)).convert('RGBA');assert orig.size==(1254,1254)
        (out/'source_assets'/f'{tid}.png').write_bytes(b)
        if i<4:
            col=i%2;row=i//2;bg=landscape.crop((col*lw//2,row*lh//2,(col+1)*lw//2,(row+1)*lh//2));bgsource='Earlier original unlettered landscape sheet quadrant'
        else:
            # A rectangular landscape crop from the original medallion, used ONLY for background;
            # full original medallion remains independently preserved and composited intact.
            bg=orig.crop((235,270,1015,790)).convert('RGB');bgsource='Landscape crop of approved original emblem; intact emblem placed separately'
        # Full-card backdrop, darkened and blended under typography. No existing text or redrawn symbols.
        im=fit(bg,(W,H)); tint=Image.new('RGB',(W,H),'#061218');fade=Image.new('L',(W,H)); a=np.zeros((H,W),dtype=np.uint8)
        for yy in range(H): a[yy,:]=int(np.interp(yy,[0,160,900,1090,1240,2100],[190,50,24,85,223,240]))
        im=Image.composite(tint,im,Image.fromarray(a));
        artrect=(52,184,1448,1115); art=fit(bg,(artrect[2]-artrect[0],artrect[3]-artrect[1]));im.paste(art,artrect[:2]);
        # Subtle edge shadow around artwork, dark header and legible lower panel.
        d=ImageDraw.Draw(im);d.rectangle((50,184,1449,1117),outline='#d49c38',width=4)
        # Preserve original edge/corner decoration, never its typography.
        im.paste(ref,(0,0),mask)
        d=ImageDraw.Draw(im)
        for off,col,ww in [(51,'#573006',5),(58,'#f7db83',3),(64,'#2a7fb5',2)]:d.rectangle((off,off,W-1-off,H-1-off),outline=col,width=ww)
        # Centered original medallion; exactly same proportional placement for every environment.
        emblem=orig.resize((820,820),R);ex,ey=(W-820)//2,235
        shadow=Image.new('RGBA',(W,H));sh=Image.new('RGBA',emblem.size,(0,0,0,230));sh.putalpha(emblem.getchannel('A'));shadow.paste(sh,(ex+4,ey+12),sh);shadow=shadow.filter(ImageFilter.GaussianBlur(13));im=Image.alpha_composite(im.convert('RGBA'),shadow).convert('RGB')
        base_before=im.crop((ex,ey,ex+820,ey+820)).copy();im.paste(emblem,(ex,ey),emblem); expected=base_before.copy();expected.paste(emblem,(0,0),emblem);assert im.crop((ex,ey,ex+820,ey+820)).tobytes()==expected.tobytes()
        # Type-specific name plate and metallic stat panels, fixed geometry.
        panel(im,(100,1090,1400,1258),70,[(0,(28,70,54)),(.4,(9,34,29)),(1,(3,16,21))])
        panel(im,(350,1275,1150,1370),38,[(0,(255,218,90)),(.43,(190,112,12)),(.52,(255,234,138)),(1,(124,66,5))])
        panel(im,(104,1605,738,1775),42,[(0,(116,7,10)),(.40,(183,21,25)),(.55,(77,6,13)),(1,(36,4,12))])
        panel(im,(762,1605,1396,1775),42,[(0,(5,38,106)),(.4,(15,102,178)),(.55,(3,34,92)),(1,(3,17,53))])
        panel(im,(206,1810,1294,1930),44,[(0,(8,43,58)),(.4,(4,20,34)),(1,(1,11,18))])
        d=ImageDraw.Draw(im);d.line((140,1570,1360,1570),fill='#ad812e',width=4);d.polygon([(750,1558),(763,1570),(750,1582),(737,1570)],fill='#f8d571')
        boxes=[]
        boxes.append(text(im,'THC',750,132,140,650,foil=True,stroke=3,minsize=100))
        boxes.append(text(im,e['name'].upper(),750,1173,105,1190,foil=True,stroke=3,minsize=71))
        boxes.append(text(im,'ENVIRONMENT',750,1323,63,710,path=BOLD,fill='#15110a',stroke=0,minsize=60))
        lines=[f'All revealed {t["name"]} strains', e['effect_text'].split(' strains ',1)[1]]
        assert ' '.join(lines)==e['effect_text']
        for k,line in enumerate(lines):boxes.append(text(im,line,750,1448+k*82,68,1260,path=BODY,stroke=1,minsize=66))
        boxes.append(text(im,f'+{e["boost_atk"]} ATK',421,1690,94,560,path=BOLD,fill='#fff2dc',stroke=2,minsize=80))
        boxes.append(text(im,f'+{e["boost_def"]} DEF',1079,1690,94,560,path=BOLD,fill='#e3f6ff',stroke=2,minsize=80))
        boxes.append(text(im,'GENETIC WARS TCG',750,1870,69,1000,foil=True,stroke=2,minsize=62))
        boxes.append(text(im,e['collector_id'],1242,1980,59,350,path=SANS,fill='#f5dfad',stroke=1,minsize=59))
        assert im.crop((ex,ey,ex+820,ey+820)).tobytes()==expected.tobytes(), 'Emblem overwritten'
        name=e['collector_id']+'_'+e['name'].replace(' ','_')+'.png';trim=out/'trim'/name;save(im,trim)
        # Continuous edge extension: preserve the complete trim image; no scaling or padding within trim.
        bleed=Image.fromarray(np.pad(np.asarray(im),((BLEED,BLEED),(BLEED,BLEED),(0,0)),mode='edge'));assert bleed.size==(1650,2250);assert bleed.crop((75,75,1575,2175)).tobytes()==im.tobytes();bp=out/'bleed'/name;save(bleed,bp)
        for p,sz in ((trim,(1500,2100)),(bp,(1650,2250))):
            chk=Image.open(p);assert chk.size==sz and abs(chk.info['dpi'][0]-600)<.1 and chk.info['icc_profile'] and chk.mode=='RGB'
        effective=min(bg.width/(1396/600),bg.height/(931/600));assert effective>=300, effective
        rows.append({'id':e['collector_id'],'name':e['name'],'effect':e['effect_text'],'atk':e['boost_atk'],'def':e['boost_def'],'type':tid,'emblem_sha256':sha(b),'emblem_rect_xywh':[ex,ey,820,820],'emblem_composite_verified':True,'source_background':bgsource,'source_background_pixels':list(bg.size),'background_effective_ppi':round(effective,1),'frame_effective_ppi':424,'trim_px':[W,H],'bleed_px':[1650,2250],'text_boxes':boxes,'trim_sha256':sha(trim.read_bytes()),'bleed_sha256':sha(bp.read_bytes()),'file':name})
    # Home sheet: exact 3x3, shared cut lines, single page; no scaling of cards.
    sheet=Image.new('RGB',(5100,6600),'white');draw=ImageDraw.Draw(sheet);pdf=out/'Genetic_Wars_Seven_Environments_Print.pdf';c=canvas.Canvas(str(pdf),pagesize=(612,792));c.setTitle('Genetic Wars - seven foundational environments - actual size print proof')
    for i,r in enumerate(rows):
        im=Image.open(out/'trim'/r['file']);x=300+(i%3)*1500;y=150+(i//3)*2100;sheet.paste(im,(x,y));c.drawImage(ImageReader(im),x*72/600,(6600-y-2100)*72/600,width=180,height=252);r['sheet_xy_px']=[x,y]
    c.setLineWidth(.55);c.setStrokeColorRGB(0,0,0)
    for x in (36,216,396,576):
        for y1,y2 in ((4,14),(778,788)):c.line(x,y1,x,y2);draw.line((round(x*600/72),round((792-y1)*600/72),round(x*600/72),round((792-y2)*600/72)),fill='black',width=4)
    for y in (18,270,522,774):
        for x1,x2 in ((14,31),(581,598)):c.line(x1,y,x2,y);draw.line((round(x1*600/72),round((792-y)*600/72),round(x2*600/72),round((792-y)*600/72)),fill='black',width=4)
    c.setFont('Helvetica-Bold',12);c.drawString(230,239,'GENESIS | ENV-001–007'.replace('–','-'));c.setFont('Helvetica',9)
    note=['Print at Actual Size / 100%.','Each card: 2.5 x 3.5 inches.','Disable fit-to-page.','Measure the calibration square.','Inspect colors, trim and legibility.','Design proof: owner approval pending.']
    for i,line in enumerate(note):c.drawString(230,219-i*14,line)
    c.rect(450,110,72,72);c.drawString(450,96,'1 inch / 25.4 mm');c.showPage();c.save()
    draw.text((1917,4520),'GENESIS | ENV-001-007',font=font(80,SANS),fill='black');
    for i,line in enumerate(note):draw.text((1917,4700+i*116),line,font=font(73,BODY),fill='black')
    draw.rectangle((3750,5083,4350,5683),outline='black',width=5);draw.text((3750,5730),'1 inch / 25.4 mm',font=font(70,BODY),fill='black');save(sheet,out/'Genetic_Wars_Seven_Environments_Print.png')
    preview=sheet.copy();preview.thumbnail((1100,1424),R);preview.save(out/'Preview.jpg',quality=94)
    manifest={'status':'corrected design proofs; physical proof and visual owner approval pending','game_source_commit':'58f115a3913d4485c37f951dc73d8adfa9276d3d','trim_inches':[2.5,3.5],'trim_px':[1500,2100],'bleed_master_px':[1650,2250],'safe_rect_trim_xywh':[75,75,1350,1950],'ppi_export':600,'sheet_inches':[8.5,11],'sheet_px':[5100,6600],'color':'sRGB embedded in PNGs','limitations':['600 PPI export does not add native artwork detail.','Bleed is continuous edge extension; match commercial printer requirements before ordering.','Physical printer scaling and visual owner approval remain unverified.','Frame and typography rebuilt from earlier artwork and deterministic plates.'], 'cards':rows};(out/'QA_manifest.json').write_text(json.dumps(manifest,indent=2))
    print('Validated seven cards; all trim/bleed dimensions, original emblem checksums and exact composite, text safe bounds, game values and 300+ native background PPI.')
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--source',type=Path,default=Path('/mnt/data'));p.add_argument('--out',type=Path,default=Path(__file__).parent);a=p.parse_args();build(a.source,a.out)
