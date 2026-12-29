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
        page.set_default_timeout(15000)
        errors=[]
        page.on('pageerror',lambda exc:errors.append(str(exc)))
        page.goto('http://127.0.0.1:%d/'%server.server_port)
        page.wait_for_selector('main h1')
        def fits():
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),width
        page.wait_for_selector('#q:enabled')
        def reveal(node):
            if not page.locator(node).evaluate('el=>el.open'):
                page.click(node+' > summary')
        assert page.locator('#shelf button').first.is_hidden()
        assert page.locator('#q').bounding_box()['y']<240
        assert page.locator('#time').bounding_box()['y']<570
        assert page.inner_text('#time')=='10 min 53 s'
        page.screenshot(path=f'browser-checks/home-{width}.png',full_page=True)
        fits()
        example=page.locator('#shortcuts button').first
        assert 'Netscape' in example.inner_text()
        assert example.locator('small').inner_text()=='1 h 26 s'
        assert example.locator('small').bounding_box()['y']<315
        page.select_option('#eff','80')
        assert example.locator('small').inner_text()=='1 h 15 min 32 s'
        page.select_option('#eff','100')
        example.click()
        assert page.inner_text('#title')=='Netscape'
        assert page.inner_text('#time')=='1 h 26 s'
        page.fill('#q','Netscape')
        assert page.locator('#shelf button').first.get_attribute('data-id')=='tucows_193763_Netscape'
        first=page.locator('#shelf button').first
        assert 'NSSetup-Full.exe' in first.inner_text()
        assert 'Featured' in first.inner_text()
        assert first.locator('.estimate').inner_text()=='1 h 26 s'
        assert '56 kbps' in page.inner_text('#result-rate')
        assert first.locator('.estimate').bounding_box()['y']<410
        assert 'NETSCAPE.ZIP' in page.locator('#shelf button').nth(1).inner_text()
        assert page.is_hidden('#next')
        fits()
        page.press('#q','Enter')
        assert page.inner_text('#title')=='Netscape'
        assert page.locator('#title').evaluate('el=>el===document.activeElement')
        assert page.locator('#shelf button').first.is_hidden()
        assert 'NSSetup-Full.exe' in page.inner_text('#display')
        assert page.locator('#link').bounding_box()['y'] < 780
        page.fill('#q','Winamp')
        page.click('#search')
        assert 'item=tucows_193563_Winamp' in page.get_attribute('#link','href')
        reveal('#library')
        page.click('#reset')
        page.click('#goBudget')
        assert ' of ' in page.inner_text('#fitCount')
        page.select_option('#budgetSpeed','53.2')
        page.select_option('#budgetEff','90')
        page.click('#bands [data-minutes="5"]')
        assert '1,795,500' in page.inner_text('#limit')
        assert page.input_value('#speed')=='53.2' and page.input_value('#eff')=='90'
        before=page.inner_text('#fitCount')
        page.click('#fits')
        assert int(page.inner_text('#total').split(' of ')[0].replace(',',''))==int(before.split(' of ')[0].replace(',',''))
        page.fill('#q','Winamp')
        assert 'sized=fit' in page.get_attribute('#budgetLink','href')
        page.click('#long')
        with page.expect_download() as down:page.click('#csv')
        data=list(csv.DictReader(down.value.path().open()))
        assert data and all(int(row['bytes'])>1795500 and int(row['seconds'])>300 for row in data)
        page.fill('#minutes','0')
        assert page.locator('#fits').is_disabled()
        page.fill('#minutes','5')
        page.select_option('#budgetEff','100')
        page.click('#showTimed')
        assert page.input_value('#sized')=='yes'
        reveal('#library')
        reveal('#refine')
        page.select_option('#sized','large')
        assert 'Timed' in page.locator('#shelf button').first.inner_text()
        reveal('#library')
        page.click('#reset')
        page.get_by_role('button',name='MSN Messenger',exact=True).first.click()
        assert page.locator('#variant option').count()>=2
        page.select_option('#variant','msnmessenger9X.EXE')
        assert '6,909,352' in page.inner_text('#filename')
        page.click('#picks button:nth-child(2)')
        assert 'Netscape' in page.inner_text('#title')
        page.select_option('#speed','14.4')
        assert '3 h' in page.inner_text('#time')
        reveal('#library')
        reveal('#refine')
        page.select_option('#sized','yes')
        page.fill('#q','Winamp')
        assert page.locator('#shelf button').count()>=2
        page.fill('#q','absentzz998833')
        assert page.locator('#random').is_disabled()
        reveal('#library')
        page.click('#reset')
        page.click('#next')
        page.click('#preset')
        assert page.locator('#queue li').count()==4
        assert '5 h 42 min 25 s' in page.inner_text('#summary')
        page.select_option('#batchSpeed','56')
        assert '1 h 28 min 4 s' in page.inner_text('#summary')
        assert 'queue=pc' in page.get_attribute('#sharePreset','href')
        page.select_option('#batchSpeed','14.4')
        queue_before=page.inner_text('#summary')
        page.select_option('#eff','80')
        assert queue_before!=page.inner_text('#summary')
        page.select_option('#eff','100')
        page.click('#preset')
        assert page.locator('#queue li').count()==4
        page.click('#queue button')
        assert page.locator('#queue li').count()==3
        page.click('#clear')
        reveal('#library')
        reveal('#refine')
        page.select_option('#sized','preview')
        page.locator('#shelf button').first.click()
        assert 'Original image only' in page.inner_text('#previewFiles')
        assert page.is_disabled('#enqueue')
        fits()
        assert page.inner_text('#time')=='—'
        page.click('#custom > summary')
        page.fill('#bytes','14400')
        assert page.inner_text('#time')=='8 s'
        assert page.is_hidden('#filename')
        assert '14,400 bytes' in page.inner_text('#bits')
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
        reveal('#library')
        page.click('#reset')
        page.fill('#q','y.exe')
        assert page.locator('#shelf button').count()>0
        reveal('#library')
        page.click('#reset')
        page.unroute('https://archive.org/**')
        page.route('https://archive.org/**',lambda route:route.fulfill(status=503,headers={'access-control-allow-origin':'*'}))
        reveal('#library')
        reveal('#refine')
        page.select_option('#sized','preview')
        page.locator('#shelf button').first.click()
        assert 'Original image only' in page.inner_text('#previewFiles')
        assert page.is_disabled('#enqueue')
        fits()
        page.click('#check')
        page.wait_for_function("document.querySelector('#notice').textContent.includes('Could not')")
        assert page.inner_text('#time')=='—' and page.is_enabled('#check')
        fits()
        page.goto('http://127.0.0.1:%d/#item=tucows_193763_Netscape&speed=56&eff=100&edition=2026-12-24'%server.server_port)
        page.wait_for_function("document.getElementById('title').textContent==='Netscape'")
        assert page.inner_text('#time')=='1 h 26 s'
        assert 'NSSetup-Full.exe' in page.inner_text('#display')
        assert page.is_hidden('#shortcuts') and page.is_visible('#record')
        fits()
        page.goto('http://127.0.0.1:%d/#minutes=5&speed=53.2&eff=90&edition=2026-12-24&sized=fit'%server.server_port)
        page.wait_for_function("document.querySelector('#sized').value==='fit'")
        assert page.inner_text('#fitCount')==before
        assert page.locator('#sized').is_visible()
        fits()
        page.goto('http://127.0.0.1:%d/#folders=tucows_10852_Lotto3a&inside=Pong&edition=2026-12-24'%server.server_port)
        page.wait_for_function("document.querySelector('#folders').open && document.querySelector('#inside').value==='Pong'")
        assert 'psionpong.zip' in page.inner_text('#nested') and '4,843 bytes' in page.inner_text('#nested')
        assert 'inside=Pong' in page.get_attribute('#folderLink','href')
        assert page.locator('#nested a').first.get_attribute('href').endswith('/tucows_10852_Lotto3a/files')
        assert page.locator('#queue li').count()==0
        page.click('#folderShowAll')
        page.click('#folderNext')
        assert page.inner_text('#folderPage').startswith('7')
        page.fill('#inside','no-match-8746639900')
        assert page.inner_text('#folderPage')=='No matching folder'
        fits()
        page.goto('http://127.0.0.1:%d/#item=tucows_34374_HandyShopper&edition=2026-12-24'%server.server_port)
        page.wait_for_selector('#handy')
        assert '89,019 bytes' in page.inner_text('#filename')
        assert page.inner_text('#time')=='13 s'
        assert page.locator('#time').bounding_box()['y']<570
        assert page.inner_text('#title')=='HandyShopper'
        assert page.get_attribute('#handy a','href').endswith('/handyshopper.zip/')
        page.goto('http://127.0.0.1:%d/#disk=1&edition=2026-12-24'%server.server_port)
        page.wait_for_function("document.querySelector('#diskCount').textContent.includes('19,163')")
        assert '14 bytes to spare' in page.inner_text('#edges')
        assert '95 bytes too big' in page.inner_text('#edges')
        fits()
        page.locator('#floppy').screenshot(path=f'browser-checks/floppy-{width}.png')
        page.locator('#edges button').first.click()
        assert 'Magic Mail Maker' in page.inner_text('#title')
        assert '1 floppy' in page.inner_text('#fileDisks')
        page.click('#enqueue')
        page.locator('#edges button').last.click()
        assert '2 floppies' in page.inner_text('#fileDisks')
        page.click('#enqueue')
        assert '3 floppies' in page.inner_text('#queueDisks')
        page.click('#switchDisk')
        assert '94 of 32,312' in page.inner_text('#total')
        page.fill('#q','MacTelnet')
        page.locator('#shelf button').first.click()
        page.select_option('#variant','mactelnet.sit')
        assert '1 floppy' in page.inner_text('#fileDisks')
        page.select_option('#variant','MacTelnetXPreview7osx.sit')
        assert '4 floppies' in page.inner_text('#fileDisks')
        page.goto('http://127.0.0.1:%d/#all=1&speed=53.2&eff=90&edition=2026-12-24'%server.server_port)
        page.wait_for_function("document.querySelector('#wholeTime').textContent.includes('134 d 11 h 39 min 3 s')")
        assert '69,452,024,676' in page.inner_text('#wholeBytes')
        page.select_option('#allSpeed','56')
        assert '134 d' not in page.inner_text('#wholeTime')
        page.click('#v90')
        assert 'all=1' in page.get_attribute('#wholeLink','href')
        page.select_option('#disks','2')
        assert '24,301 of 30,181' in page.inner_text('#diskCount')
        page.click('#smallDisk')
        assert '24,301 of 32,312' in page.inner_text('#total')
        assert 'disk=2' in page.get_attribute('#diskLink','href')
        page.fill('#q','987654ZZZnothing')
        assert page.is_disabled('#smallDisk') and page.is_disabled('#bigDisk')
        reveal('#library')
        page.click('#reset')
        fits()
        page.locator('#picks button',has_text='ICQ Pro').click()
        assert page.get_attribute('#skinMix','href')=='./skinparade/#a=ICQ&b=Messenger'
        page.click('#skinMix')
        page.wait_for_function("document.querySelector('#ac').textContent==='9'")
        assert page.inner_text('#bc')=='9'
        assert page.get_attribute('body','data-tool-id')=='skinparade'
        assert page.locator('script[src="/assets/tool-metrics.js"]').count()==1
        assert page.get_attribute('link[rel="canonical"]','href')=='https://coolcode.ca/sharewareshelf/skinparade/'
        fits()
        page.click('#toHost')
        page.wait_for_selector('#skinMix')
        assert page.get_attribute('body','data-tool-id')=='sharewareshelf'
        assert not errors,errors
        page.close()
    browser.close()
server.shutdown()
