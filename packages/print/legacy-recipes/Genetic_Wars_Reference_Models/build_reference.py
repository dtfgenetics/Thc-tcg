from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageOps, ImageEnhance, ImageFilter
import hashlib,json
ROOT=Path(__file__).resolve().parent
W,H=1060,1484
# Reference inputs: original approved PNG and two existing card illustrations.
# No generative model is allowed to redraw the emblem or typeset gameplay text.
ASSET=ROOT/'tropical.png'
EXPECTED='efa8da0287c3f57af59f56fc4b931e90d40f2a6f5fd62dca090a17a8797d5900'
assert hashlib.sha256(ASSET.read_bytes()).hexdigest()==EXPECTED
icon=Image.open(ASSET).convert('RGBA')
base=Image.open(ROOT/'strain_art_source.png').convert('RGBA')
land=Image.open(ROOT/'environment_art_source.png').convert('RGBA')
serif='/usr/share/fonts/truetype/noto/NotoSerifDisplay-Bold.ttf'
sans='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
regular='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
def font(n,p=serif): return ImageFont.truetype(p,n)
def text(im,s,xy,maxw,n,p=serif,fill='#fff0c0',gold=False):
 d=ImageDraw.Draw(im)
 while d.textlength(s,font=font(n,p))>maxw:n-=1
 f=font(n,p); x,y=xy
 d.text((x,y+3),s,font=f,anchor='mm',fill='#000',stroke_width=4,stroke_fill='#080913')
 if not gold:d.text(xy,s,font=f,anchor='mm',fill=fill,stroke_width=1,stroke_fill='#10101a');return
 mask=Image.new('L',im.size); md=ImageDraw.Draw(mask);md.text(xy,s,font=f,anchor='mm',fill=255)
 bb=mask.getbbox(); g=Image.new('RGBA',(W,H));gd=ImageDraw.Draw(g)
 stops=[(0,(255,248,207)),(.34,(255,211,111)),(.56,(180,111,29)),(.62,(255,238,158)),(1,(236,176,65))]
 for yy in range(bb[1],bb[3]):
  t=(yy-bb[1])/max(1,bb[3]-bb[1]-1)
  for (a,c),(b,e) in zip(stops,stops[1:]):
   if a<=t<=b:
    v=(t-a)/(b-a); col=tuple(round(x+(z-x)*v) for x,z in zip(c,e));break
  gd.line((bb[0],yy,bb[2],yy),fill=col+(255,))
 im.paste(g,(0,0),mask)
def panel(im,box,top='#172a49',bottom='#080d20',edge='#f1ca70',cut=20):
 x,y,r,b=box; ww,hh=r-x,b-y; m=Image.new('L',(ww,hh)); d=ImageDraw.Draw(m); poly=[(cut,0),(ww-cut-1,0),(ww-1,cut),(ww-1,hh-cut-1),(ww-cut-1,hh-1),(cut,hh-1),(0,hh-cut-1),(0,cut)];d.polygon(poly,fill=255)
 from PIL import ImageColor
 a=ImageColor.getrgb(top); c=ImageColor.getrgb(bottom);g=Image.new('RGBA',(ww,hh));gd=ImageDraw.Draw(g)
 for j in range(hh):
  t=j/max(1,hh-1);gd.line((0,j,ww,j),fill=tuple(round(q+(v-q)*t) for q,v in zip(a,c))+(255,))
 im.paste(g,(x,y),m); d=ImageDraw.Draw(im); pts=[(x+u,y+v) for u,v in poly];d.line(pts+[pts[0]],fill='#68441c',width=9,joint='curve');d.line(pts+[pts[0]],fill=edge,width=4,joint='curve')
 # small inner highlights
 d.line((x+cut+10,y+8,r-cut-10,y+8),fill='#fff3ad',width=2);d.line((x+cut+10,b-8,r-cut-10,b-8),fill='#a5742e',width=2)
def emblem(im,xy,size):
 # Use the original asset, with uniform resampling only.
 a=icon.resize((size,size),Image.Resampling.LANCZOS);im.alpha_composite(a,xy);return a

def canvas():
 im=Image.new('RGBA',(W,H),'#080d1b');d=ImageDraw.Draw(im)
 for y in range(H):
  t=1-abs(y-H/2)/(H/2);d.line((0,y,W,y),fill=(int(8+8*t),int(12+14*t),int(25+23*t),255))
 # Reuse original ornamental outer frame pixels as a consistent border.
 for box in [(0,0,30,H),(W-30,0,W,H),(0,0,W,7),(0,H-38,W,H)]:im.alpha_composite(base.crop(box),(box[0],box[1]))
 d=ImageDraw.Draw(im);d.rounded_rectangle((30,15,W-31,H-34),radius=36,outline='#a97830',width=5);d.rounded_rectangle((39,24,W-40,H-43),radius=30,outline='#f6cf77',width=2)
 return im

def foot(im,cid,breeder=None):
 if breeder:text(im,breeder,(530,1315),340,67,gold=True)
 panel(im,(220,1360,840,1419),'#25274a','#0a1022',cut=15);text(im,'GENETIC WARS TCG',(530,1389),590,33,gold=True)
 panel(im,(850,1355,1011,1424),'#232946','#0b1021',cut=12);text(im,cid,(930,1390),144,29,p=sans)

def stats(im,a,b,at_y,bonus=False):
 for x,r,c,val,label in [(53,518,'#631820',a,'ATK'),(542,1007,'#123f78',b,'DEF')]:
  panel(im,(x,at_y,r,at_y+105),c,'#10101b',cut=25);text(im,label,((x+r)//2,at_y+25),400,28,p=sans);text(im,('+' if bonus else '')+str(val),((x+r)//2,at_y+69),400,59,gold=True)

def strain():
 im=canvas(); art=ImageOps.fit(base.crop((42,267,1018,855)),(976,620),method=Image.Resampling.LANCZOS);im.alpha_composite(art,(42,256))
 d=ImageDraw.Draw(im);d.rectangle((42,256,1017,876),outline='#d4a74e',width=3)
 panel(im,(43,32,1017,252),'#18243c','#0a1021',cut=25)
 text(im,'THC',(530,69),340,65,gold=True)
 text(im,'Blue Mango F1',(646,147),700,65,fill='#c4eaff')
 text(im,'F1 Reg · Sapphire Dragon',(646,209),700,31,p=sans)
 emblem(im,(37,21),254)
 panel(im,(53,878,1007,942),'#20234b','#0a1024',cut=14);text(im,'Somango XXL × Blueberry Butcher',(530,910),900,38)
 stats(im,2200,1800,954)
 panel(im,(53,1071,1007,1274),'#262344','#0b1125',cut=24)
 text(im,'ANCESTRAL ROAR',(530,1113),880,43,gold=True)
 text(im,'Strike — Gain 400 ATK if another',(530,1172),875,38,p=regular)
 text(im,'Mango strain is allied.',(530,1221),875,38,p=regular)
 foot(im,'016','DTF');return im

def environment():
 im=canvas();# scenery crop excludes old title, badge, and symbol.
 art=ImageOps.fit(land.crop((45,261,1016,493)),(974,620),method=Image.Resampling.LANCZOS);art=ImageEnhance.Brightness(art).enhance(.74);im.alpha_composite(art,(43,256))
 # Central original medallion is the primary illustration; no generated substitute.
 panel(im,(43,32,1017,249),'#18243c','#0a1021',cut=25)
 text(im,'THC',(530,70),440,66,gold=True);text(im,'TROPICAL PARADISE',(530,151),916,60,gold=True);text(im,'ENVIRONMENT',(530,212),870,34,p=sans)
 emblem(im,(234,280),592)
 panel(im,(53,887,1007,1090),'#12352e','#081d20',cut=25)
 text(im,'All revealed Tropical strains gain',(530,941),880,40,p=regular)
 text(im,'+300 ATK and +100 DEF.',(530,1002),880,48,gold=True)
 text(im,'Applies to both players.',(530,1051),880,30,p=regular,fill='#d2e3d9')
 stats(im,300,100,1107,True)
 # Decorative no-text bottom area; no breeder credit on environment.
 d=ImageDraw.Draw(im);d.line((160,1300,900,1300),fill='#b68c44',width=3);d.polygon([(530,1281),(549,1300),(530,1319),(511,1300)],fill='#2b87d3',outline='#f5cd72')
 foot(im,'ENV-001');return im

for kind,im in [('ENV-001_Tropical_Paradise_REFERENCE',environment()),('016_Blue_Mango_F1_REFERENCE',strain())]:
 im.convert('RGB').save(ROOT/(kind+'.png'),dpi=(424,424))
 assert im.size==(1060,1484) and im.width*7==im.height*5
print('Both references rendered; canonical PNG SHA-256 verified; 5:7 at 424 PPI.')
