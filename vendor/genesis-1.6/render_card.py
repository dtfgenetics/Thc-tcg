"""Deterministic card composition; AI provides only the unlettered background artwork.
All typography, approved emblems, values and placement come from the master register.
Outputs are PROOFS, not released cards. Requires Pillow and DejaVu fonts (system installed).
"""
import argparse,hashlib,json
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont,ImageOps
ROOT=Path(__file__).resolve().parent
M=json.loads((ROOT/'master.json').read_text()); TYPES={t['id']:t for t in M['environment_types']}
FONT_ROOT=Path('/usr/share/fonts/truetype/dejavu')
def emblem(t,size):
    d=TYPES[t];p=ROOT/d['emblem_asset'];b=p.read_bytes()
    if hashlib.sha256(b).hexdigest()!=d['sha256']:raise ValueError(f'Noncanonical asset: {t}')
    with Image.open(p) as im:
        if im.mode!='RGBA' or im.size!=(d['width'],d['height']):raise ValueError(f'Unexpected image format: {t}')
        return im.resize((size,size),Image.Resampling.LANCZOS)
def validate_types(types):
    if not 1<=len(types)<=2 or len(set(types))!=len(types) or any(t not in TYPES for t in types):raise ValueError('One or two distinct canonical types required')
def placements(types,kind,w,h):
    validate_types(types)
    if kind not in ('environment','strain'):raise ValueError('Unknown card kind')
    if w*7!=h*5:raise ValueError('Expected 5:7 portrait canvas')
    size=round(w*(.31 if kind=='environment' and len(types)==1 else .25 if kind=='environment' else .19 if len(types)==1 else .145));gap=round(w*.015)
    x=(w-(len(types)*size+(len(types)-1)*gap))//2 if kind=='environment' else round(w*.027)
    y=round(h*.32) if kind=='environment' else round(h*.025)
    return [(t,x+i*(size+gap),y,size) for i,t in enumerate(types)]
def place(im,types,kind):
    for t,x,y,size in placements(types,kind,*im.size):im.alpha_composite(emblem(t,size),(x,y))
    return im
def font(size,bold=False,serif=False):
    name=('DejaVuSerif' if serif else 'DejaVuSans')+('-Bold' if bold else '')+'.ttf'
    return ImageFont.truetype(str(FONT_ROOT/name),size)
def fittext(d,xy,text,width,size,bold=False,serif=False,fill='#fff2cb'):
    for n in range(size,11,-1):
        f=font(n,bold,serif)
        if d.textlength(text,font=f)<=width:break
    else:raise ValueError(f'Text too wide: {text}')
    d.text(xy,text,font=f,fill=fill,anchor='mm',stroke_width=1,stroke_fill='#17121d')
def wrap(d,text,f,maxw):
    lines=[];line=''
    for word in text.split():
        nxt=(line+' '+word).strip()
        if d.textlength(nxt,font=f)>maxw and line:lines.append(line);line=word
        else:line=nxt
    if line:lines.append(line)
    return lines
def get_card(cid):
    for e in M['environment_card_register']:
        if e['collector_id']==cid:return e,'environment',e['eligible_type_ids']
    for s in M['strains']:
        if s['collector_id']==cid:return s,'strain',s['environment_type_ids']
    raise ValueError(f'Unknown collector ID {cid}')
def render(source,output,cid):
    c,kind,types=get_card(cid);validate_types(types);w,h=1000,1400
    im=Image.new('RGBA',(w,h),'#101724');d=ImageDraw.Draw(im)
    # Standard crop, no stretching; source is artwork only, never a collage or pre-lettered card.
    with Image.open(source) as src:
        if src.width<900 or src.height<700:raise ValueError('Artwork too small for 300 PPI proof')
        art=ImageOps.fit(src.convert('RGBA'),(936,692 if kind=='environment' else 680),method=Image.Resampling.LANCZOS)
    im.alpha_composite(art,(32,150 if kind=='environment' else 200))
    d=ImageDraw.Draw(im)
    for inset,color,thick in [(8,'#dab75d',8),(18,'#534085',4),(28,'#a77c36',3)]:d.rounded_rectangle((inset,inset,w-inset,h-inset),radius=34,outline=color,width=thick)
    d.rectangle((36,36,964,145),fill='#101724');fittext(d,(500,92),'THC',500,72,True,True)
    title=c['name']; subtitle='DUO ENVIRONMENT' if kind=='environment' and len(types)==2 else 'ENVIRONMENT' if kind=='environment' else ' · '.join(filter(None,[c['generation'],c['character']]))
    if kind=='environment':
        d.rectangle((36,770,964,892),fill='#17243a',outline='#bd974d',width=3);fittext(d,(500,810),title.upper(),900,58,True,True);fittext(d,(500,866),subtitle,900,33,True)
        place(im,types,kind);d=ImageDraw.Draw(im)
        d.rounded_rectangle((50,912,950,1220),radius=22,fill='#152233',outline='#bd974d',width=4)
        # Each row names its type explicitly, so a Duo never implies a flat combined bonus for ordinary strains.
        for i,t in enumerate(types):
            y=964+i*104 if len(types)==2 else 995;b=c['type_bonuses'][t]
            fittext(d,(500,y),TYPES[t]['name'].upper(),880,37,True)
            fittext(d,(270,y+51),f"+{b['atk']} ATK",440,47,True,fill='#ffa28f');fittext(d,(730,y+51),f"+{b['def']} DEF",440,47,True,fill='#a8d9ff')
        if len(types)==1:fittext(d,(500,1148),'Both players’ revealed matching strains.',870,33)
        else:fittext(d,(500,1188),'Both players · bonus per matching revealed type.',870,29)
    else:
        d.rectangle((36,151,964,247),fill='#17243a');left=max(x+size for _,x,_,size in placements(types,kind,w,h))+20;available=964-left;center=left+available//2;fittext(d,(center,174),title.upper(),available-16,51,True,True);fittext(d,(center,220),subtitle,available-16,27)
        place(im,types,kind);d=ImageDraw.Draw(im)
        d.rectangle((36,859,964,922),fill='#152233',outline='#bd974d',width=3);fittext(d,(500,890),c['pedigree'] or 'Lineage unverified',900,34)
        fittext(d,(270,968),f"{c['atk']} ATK",450,48,True,fill='#ffa28f');fittext(d,(730,968),f"{c['defense']} DEF",450,48,True,fill='#a8d9ff')
        d.rounded_rectangle((50,1011,950,1220),radius=18,fill='#152233',outline='#bd974d',width=3);fittext(d,(500,1045),c['ability_name'].upper(),870,33,True)
        f=font(31);lines=wrap(d,c.get('engine_effect_text') or c['ability_text'],f,860)
        if len(lines)>4:raise ValueError('Ability overflows; shorten in master register')
        for i,line in enumerate(lines):fittext(d,(500,1091+i*35),line,860,31)
        fittext(d,(500,1261),c['breeder'] or 'BREEDER UNVERIFIED',640,36,True,True)
    fittext(d,(500,1320),'GENETIC WARS TCG',660,37,True,True);fittext(d,(855,1360),cid,220,28,True);fittext(d,(160,1360),'PROOF',200,22)
    im.convert('RGB').save(output,dpi=(400,400))
def repair_existing(source,output,cid):
    """Legacy proof only: assumes old circular center glyph at 43% height."""
    c,kind,types=get_card(cid);im=Image.open(source).convert('RGBA');w,h=im.size
    if w*7!=h*5:raise ValueError('Expected exact 5:7 portrait base')
    if kind=='environment':
        if len(types)!=1:raise ValueError('Duo requires clean artwork, not legacy overlay')
        d=ImageDraw.Draw(im);x=w/2;y=h*.43;rr=w*.137;d.ellipse((x-rr,y-rr,x+rr,y+rr),fill='#101c2b',outline='#b88632',width=3)
    place(im,types,kind);im.convert('RGB').save(output,dpi=(w/2.5,h/3.5))
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('source');p.add_argument('output');p.add_argument('--card',required=True);p.add_argument('--repair-existing',action='store_true',help='Overlay original emblem on a legacy proof; does not validate text/branding');a=p.parse_args();(repair_existing if a.repair_existing else render)(a.source,a.output,a.card)
