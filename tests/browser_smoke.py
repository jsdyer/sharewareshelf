import csv
import os
from pathlib import Path
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright

class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory='dist', **kw)
    def log_message(self,*args):
        pass

server = ThreadingHTTPServer(('127.0.0.1',0),Handler)
threading.Thread(target=server.serve_forever,daemon=True).start()
Path('browser-checks').mkdir(exist_ok=True)
with sync_playwright() as pl:
    browser=pl.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
    for width in (1280,390,320):
        page=browser.new_page(viewport={'width':width,'height':850},accept_downloads=True)
        page.set_default_timeout(5000)
        errors=[]
        page.on('pageerror',lambda exc:errors.append(str(exc)))
        page.goto('http://127.0.0.1:%d/'%server.server_port)
        page.wait_for_selector('main h1')
        def fits():
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),width
        page.wait_for_selector('#shelf button')
        assert page.inner_text('#time')=='10 min 53 s'
        page.screenshot(path=f'browser-checks/home-{width}.png',full_page=True)
        fits()
        page.click('#picks button:nth-child(2)')
        assert 'Netscape' in page.inner_text('#title')
        page.select_option('#speed','14.4')
        assert '3 h' in page.inner_text('#time')
        page.select_option('#sized','yes')
        page.fill('#q','Winamp')
        assert page.locator('#shelf button').count()>=2
        page.fill('#q','absentzz998833')
        assert page.locator('#random').is_disabled()
        page.click('#reset')
        page.click('#next')
        page.click('#shelf button')
        assert page.inner_text('#time')=='—'
        page.click('summary')
        page.fill('#bytes','14400')
        assert page.inner_text('#time')=='8 s'
        fits()
        assert not errors,errors
        page.close()
    browser.close()
server.shutdown()
