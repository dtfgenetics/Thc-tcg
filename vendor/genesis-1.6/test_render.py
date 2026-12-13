import unittest,tempfile,hashlib
from pathlib import Path
from PIL import Image
import render_card as r
class CardTests(unittest.TestCase):
    def test_exact_original_pixels_and_placements(self):
        for kind in ('strain','environment'):
            for types in (['tropical'],['berry','gas']):
                im=Image.new('RGBA',(1000,1400),(0,0,0,0));r.place(im,types,kind)
                for t,x,y,s in r.placements(types,kind,1000,1400):
                    expected=Image.new("RGBA",(s,s));expected.alpha_composite(r.emblem(t,s));actual=im.crop((x,y,x+s,y+s));self.assertEqual(actual.tobytes(),expected.tobytes());self.assertEqual(hashlib.sha256((r.ROOT/r.TYPES[t]['emblem_asset']).read_bytes()).hexdigest(),r.TYPES[t]['sha256'])
                if kind=='environment':self.assertLessEqual(abs((im.getbbox()[0]+im.getbbox()[2])/2-500),4)
                else:self.assertLess(im.getbbox()[0],40)
    def test_wrong_types(self):
        for t in ([],['bad'],['gas','gas'],['gas','earth','forest']):
            with self.assertRaises(ValueError):r.placements(t,'strain',1000,1400)
    def test_proof_dimensions(self):
        with tempfile.TemporaryDirectory() as d:
            a=Path(d)/'art.png';Image.new('RGB',(1200,900),'#203d55').save(a)
            for cid in ['ENV-001','ENV-008','ENV-028','016','021','032','086','140']:
                b=Path(d)/(cid+'.png');r.render(a,b,cid)
                with Image.open(b) as im:self.assertEqual(im.size,(1000,1400));self.assertAlmostEqual(im.info['dpi'][0],400,places=0)
if __name__=='__main__':unittest.main()
