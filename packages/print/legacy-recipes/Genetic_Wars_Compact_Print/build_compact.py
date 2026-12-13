from pathlib import Path
import fitz, json, hashlib
from collections import Counter
ROOT=Path('/mnt/data')
source=ROOT/'Genetic_Wars_Complete_Environment_Print/All_28_Environments_9up_Actual_Size.pdf'
out=ROOT/'Genetic_Wars_Compact_Print'
src=fitz.open(source)
images=[]
for p in src:
    for info in p.get_image_info(xrefs=True):
        assert (info['width'],info['height'])==(1500,2100)
        assert abs(fitz.Rect(info['bbox']).width-180)<1e-6 and abs(fitz.Rect(info['bbox']).height-252)<1e-6
        data=src.extract_image(info['xref'])['image']
        images.append((data,hashlib.sha256(data).hexdigest()))
assert len(images)==28 and len(set(h for _,h in images))==28

def build(name, ids):
    doc=fitz.open(); refs={}; records=[]
    for i in range(0,len(ids),9):
        subset=ids[i:i+9]; page=doc.new_page(width=612,height=792)
        boxes=[]
        for j,n in enumerate(subset):
            r,c=divmod(j,3); x,y=36+c*180,18+r*252; rect=fitz.Rect(x,y,x+180,y+252)
            if n in refs: page.insert_image(rect,xref=refs[n],keep_proportion=True)
            else: refs[n]=page.insert_image(rect,stream=images[n-1][0],keep_proportion=True)
            boxes.append(rect)
            records.append({'page':page.number+1,'slot':j+1,'id':f'ENV-{n:03d}','rect_pt':list(rect),'extra_copy':i+j>=28})
        # A single tick at one end of each cut axis: 8 on a full page.
        xs=sorted({v for b in boxes for v in (b.x0,b.x1)}); ys=sorted({v for b in boxes for v in (b.y0,b.y1)})
        for x in xs: page.draw_line((x,11),(x,17),color=(0,0,0),width=.5)
        for y in ys: page.draw_line((26,y),(34,y),color=(0,0,0),width=.5)
    doc.set_metadata({'title':'Genetic Wars - Compact shared-cut Environment cards','subject':'US Letter; 2.5 x 3.5 inches per card; print Actual Size / 100%','creator':'Genetic Wars print production'})
    path=out/name; doc.save(path,garbage=4,deflate=True); doc.close()
    check=fitz.open(path); actual=[]; allmarks=[]
    for p in check:
        assert tuple(p.rect)==(0.,0.,612.,792.)
        ii=p.get_image_info(xrefs=True); marks=p.get_drawings(); allmarks.append(len(marks))
        for inf in ii:
            r=fitz.Rect(inf['bbox']); assert (r.width,r.height)==(180.,252.) and (inf['width'],inf['height'])==(1500,2100)
            h=hashlib.sha256(check.extract_image(inf['xref'])['image']).hexdigest(); actual.append(h)
            assert all(not r.intersects(fitz.Rect(m['rect'])+(-.3,-.3,.3,.3)) for m in marks)
        assert len(marks)==(8 if len(ii)==9 else 4)
    assert actual==[images[n-1][1] for n in ids]
    check[0].get_pixmap(matrix=fitz.Matrix(1.25,1.25),alpha=False).save(out/(name.replace('.pdf','_Preview.png')))
    if len(ids)==36: check[-1].get_pixmap(matrix=fitz.Matrix(1.25,1.25),alpha=False).save(out/'Full_Sheet_4_Preview.png')
    check.close()
    return {'file':name,'pages':(len(ids)+8)//9,'card_count':len(ids),'unique_cards':len(set(ids)),'extra_copies':ids[28:],'marks_per_page':allmarks,'image_streams_unchanged':True,'placements':records}
result=[build('Genetic_Wars_28_Compact_Actual_Size.pdf',list(range(1,29))),build('Genetic_Wars_36_Full_Sheets_Actual_Size.pdf',list(range(1,29))+list(range(1,9)))]
qa={'source':source.name,'trim_inches':[2.5,3.5],'card_px':[1500,2100],'effective_pdf_ppi':600,'sheet_inches':[8.5,11],'full_sheet_card_coverage_percent':round(9*2.5*3.5/(8.5*11)*100,2),'full_sheet_grid':[3,3],'gap_inches':0,'side_margin_inches':.5,'top_bottom_margin_inches':.25,'mark_strategy':'One reference tick per axis, no line through art; square guillotine or guided rotary trimmer required. Use physical ruler if printer clips ticks.','limitations':'No individual bleed between touching cards; physical printer scaling and final artwork approval not verified. Existing PDF image streams reused without re-encoding.','outputs':result}
(out/'Compact_Print_QA.json').write_text(json.dumps(qa,indent=2))
print(json.dumps([{k:v for k,v in r.items() if k!='placements'} for r in result],indent=2))
