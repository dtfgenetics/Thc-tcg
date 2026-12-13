"""Browser smoke test against an HTTP server, using bundled or system Chromium."""
from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
import shutil
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parent
class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(QuietHandler,directory=str(ROOT)))
Thread(target=server.serve_forever,daemon=True).start()
try:
    with sync_playwright() as p:
        browser=p.chromium.launch(headless=True,**({'executable_path':shutil.which('chromium')} if shutil.which('chromium') else {}))
        for viewport in [{'width':390,'height':844},{'width':1366,'height':900}]:
            page=browser.new_page(viewport=viewport);errors=[];page.on('pageerror',lambda error:errors.append(str(error)))
            page.goto(f'http://127.0.0.1:{server.server_port}/index.html',timeout=15000);page.get_by_text('Canonical Environment card gallery (prototype)',exact=True).click(timeout=5000);page.get_by_text('Genesis strain roster (prototype)',exact=True).click(timeout=5000)
            assert page.locator('#strainGallery .gw-card').count()==137
            assert page.locator('#strainGallery .gw-corner img').count()==137
            cards=page.locator('#environmentGallery .gw-card');assert cards.count()==28
            for c in cards.all():
                images=c.locator('.gw-center img');assert images.count() in (1,2)
                for im in images.all():assert im.evaluate('(i)=>i.complete && i.naturalWidth===1254 && i.naturalHeight===1254')
            assert cards.locator('.gw-center img').count()==49
            assert page.locator('#print .gw-card').count()==page.evaluate('new Set([...GW.starter,...GW.starterTwo,...GW.starterExpansion]).size')
            assert page.locator('#board').inner_text().startswith('Player')
            page.get_by_role('button',name='Draw',exact=True).click();page.get_by_role('button',name='Next phase',exact=True).click();page.get_by_role('button',name='Reveal / hide current hand').click()
            assert page.evaluate('s.phase')=='deploy'
            assert page.locator('.hand button').count()==8
            page.locator('#matchMode').select_option('expansion');page.get_by_role('button',name='New match',exact=True).click();assert page.evaluate('s.p[1].hand.concat(s.p[1].deck).includes("S27")');assert not errors,errors
            page.close()
        browser.close()
finally:
    server.shutdown();server.server_close()
print('Browser gallery, exact loaded asset dimensions, print cards, mobile/desktop startup and draw/deploy flow passed.')
