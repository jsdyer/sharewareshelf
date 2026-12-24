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
        page.click('#showTimed')
        assert page.input_value('#sized')=='yes'
        page.select_option('#sized','large')
        assert 'Timed' in page.locator('#shelf button').first.inner_text()
        page.click('#reset')
        page.get_by_role('button',name='MSN Messenger',exact=True).first.click()
        assert page.locator('#variant option').count()>=2
        page.select_option('#variant','msnmessenger9X.EXE')
        assert '6,909,352' in page.inner_text('#filename')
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
        page.click('#preset')
        assert page.locator('#queue li').count()==4
        assert '5 h 42 min 25 s' in page.inner_text('#summary')
        page.select_option('#batchSpeed','56')
        assert '1 h 28 min 4 s' in page.inner_text('#summary')
        assert 'queue=pc' in page.get_attribute('#sharePreset','href')
        page.select_option('#batchSpeed','14.4')
        before=page.inner_text('#summary')
        page.select_option('#eff','80')
        assert before!=page.inner_text('#summary')
        page.select_option('#eff','100')
        page.click('#preset')
        assert page.locator('#queue li').count()==4
        page.click('#queue button')
        assert page.locator('#queue li').count()==3
        page.click('#clear')
        page.locator('#shelf button').filter(has_not_text='Timed').first.click()
        assert page.inner_text('#time')=='—'
        page.click('summary')
        page.fill('#bytes','14400')
        assert page.inner_text('#time')=='8 s'
        calls=[]
        def archive(route):
            calls.append(route.request.url)
            assert 'referer' not in route.request.headers
            assert route.request.url.endswith('/files')
            route.fulfill(status=200,headers={'access-control-allow-origin':'*'},json={'result':[
                {'name':'image.jpg','size':'1234','source':'original'},
                {'name':'x.zip','size':'14400','source':'original'},
                {'name':'y.exe','size':'1800','source':'original'}]})
        page.route('https://archive.org/**',archive)
        assert not calls
        page.click('#check')
        page.wait_for_selector('#variant')
        assert len(calls)==1
        page.select_option('#variant','y.exe')
        assert page.inner_text('#time')=='1 s' and 'file=y.exe' in page.get_attribute('#link','href')
        page.click('#enqueue')
        assert 'y.exe' in page.inner_text('#queue')
        page.fill('#q','y.exe')
        assert page.locator('#shelf button').count()>0
        page.click('#reset')
        page.unroute('https://archive.org/**')
        page.route('https://archive.org/**',lambda route:route.fulfill(status=503,headers={'access-control-allow-origin':'*'}))
        page.locator('#shelf button').filter(has_not_text='Timed').first.click()
        page.click('#check')
        page.wait_for_function("document.querySelector('#notice').textContent.includes('Could not')")
        assert page.inner_text('#time')=='—' and page.is_enabled('#check')
        fits()
        assert not errors,errors
        page.close()
    browser.close()
server.shutdown()
