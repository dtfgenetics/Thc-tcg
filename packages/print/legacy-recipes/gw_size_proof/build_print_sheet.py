"""Exact-size US Letter review exporter. Final release requires verified card art."""
from pathlib import Path
from PIL import Image, ImageOps, ImageCms, ImageDraw
from reportlab.pdfgen import canvas
from reportlab.lib.utils import ImageReader
import json, hashlib, argparse

PPI=600; CARD=(1500,2100); PAGE=(5100,6600)
NAMES=['tropical_paradise_trading_card.png','berry_highlands_genetic_wars_card.png','sweet_candy_kingdom_trading_card.png','gas_wasteland_environment_card.png','frost_aurora_environment_card.png','earth_temple_genetic_wars_environment_card.png','forest_sanctuary_environment_card.png']
def main():
 p=argparse.ArgumentParser();p.add_argument('--source',type=Path,default=Path('/mnt/data'));p.add_argument('--out',type=Path,default=Path(__file__).parent);a=p.parse_args();a.out.mkdir(exist_ok=True,parents=True);(a.out/'trim').mkdir(exist_ok=True)
 icc=ImageCms.ImageCmsProfile(ImageCms.createProfile('sRGB')).tobytes(); sheet=Image.new('RGB',PAGE,'white'); draw=ImageDraw.Draw(sheet)
 pdf=a.out/'Genetic_Wars_Environment_Size_Proof.pdf'; c=canvas.Canvas(str(pdf),pagesize=(612,792)); c.setTitle('Genetic Wars - size proof only, artwork not approved')
 rows=[]
 for i,n in enumerate(NAMES):
  src=a.source/n; original=Image.open(src); im=original.convert('RGB'); w,h=im.size; ratio=min(CARD[0]/w,CARD[1]/h); scaled=ImageOps.contain(im,CARD,Image.Resampling.LANCZOS); normalized=Image.new('RGB',CARD,'white'); offset=((CARD[0]-scaled.width)//2,(CARD[1]-scaled.height)//2);normalized.paste(scaled,offset)
  out=a.out/'trim'/f'ENV-{i+1:03d}_REVIEW.png';normalized.save(out,dpi=(PPI,PPI),icc_profile=icc)
  x=300+(i%3)*1500;y=150+(i//3)*2100;sheet.paste(normalized,(x,y));c.drawImage(ImageReader(normalized),x/PPI*72,(PAGE[1]-y-2100)/PPI*72,width=180,height=252)
  rows.append({'id':f'ENV-{i+1:03d}','source':n,'original_px':[w,h],'trim_px':list(CARD),'scale':ratio,'native_effective_ppi':round(PPI/ratio,2),'padding_xy':list(offset),'sheet_xy_px':[x,y],'sha256':hashlib.sha256(out.read_bytes()).hexdigest(),'approved_for_gameplay':False})
 # Crop marks only outside card grid, leaving artwork undisturbed.
 c.setLineWidth(.45);c.setStrokeColorRGB(0,0,0)
 for x in (36,216,396,576):
  for y1,y2 in ((3,14),(778,789)):
   c.line(x,y1,x,y2);draw.line((round(x/72*PPI),round((792-y1)/72*PPI),round(x/72*PPI),round((792-y2)/72*PPI)),fill='black',width=3)
 for y in (18,270,522,774):
  for x1,x2 in ((14,31),(581,598)):
   c.line(x1,y,x2,y);draw.line((round(x1/72*PPI),round((792-y)/72*PPI),round(x2/72*PPI),round((792-y)/72*PPI)),fill='black',width=3)
 # Notice in empty card slots: not part of any card.
 c.setFont('Helvetica-Bold',12);c.drawString(229,239,'SIZE PROOF ONLY');c.setFont('Helvetica',9)
 for i,t in enumerate(['Existing artwork is NOT approved.','Print actual size / 100%.','Disable fit-to-page and expansion.','Every card box: 2.5 x 3.5 in.','Measure the calibration square.','Do not use these cards as final game cards.']):c.drawString(229,222-i*14,t)
 c.rect(440,110,72,72);c.setFont('Helvetica',9);c.drawString(440,96,'1 inch / 25.4 mm');c.showPage();c.save()
 # PNG sheet matches PDF placement; add notices and 600-pixel calibration square.
 from PIL import ImageFont
 font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',75);fontb=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',92)
 draw.text((1908,4520),'SIZE PROOF ONLY',font=fontb,fill='black')
 for i,t in enumerate(['Existing artwork is NOT approved.','Print actual size / 100%.','Disable fit-to-page and expansion.','Each box: 2.5 x 3.5 in.','Do not use as final game cards.']):draw.text((1908,4650+i*115),t,font=font,fill='black')
 draw.rectangle((3667,5083,4267,5683),outline='black',width=5);draw.text((3667,5735),'1 inch / 25.4 mm',font=font,fill='black');sheet.save(a.out/'Genetic_Wars_Environment_Size_Proof.png',dpi=(600,600),icc_profile=icc)
 for r in rows:
  p=a.out/'trim'/f"{r['id']}_REVIEW.png";im=Image.open(p);assert im.size==CARD and abs(im.info['dpi'][0]-600)<.1 and im.info['icc_profile']
 (a.out/'manifest.json').write_text(json.dumps({'status':'DIMENSION PROOF ONLY - all artwork held','sheet_inches':[8.5,11],'sheet_px':PAGE,'ppi':600,'card_inches':[2.5,3.5],'trim_px':CARD,'bleed_master_target_px':[1650,2250],'cards':rows},indent=2))
 print('7 normalized proofs; 9-slot grid; 600 PPI; no cropping or distortion')
if __name__=='__main__':main()
