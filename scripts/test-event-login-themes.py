import asyncio,re
from pathlib import Path
from playwright.async_api import async_playwright,expect
from lovable_playwright_defaults import signed_in_context
expect.set_options(timeout=15000)
v={}
for line in Path('.env').read_text().splitlines():
 if '=' in line:
  k,x=line.split('=',1);v[k]=x.strip().strip('"').strip("'")
async def main():
 async with async_playwright() as p:
  browser=await p.chromium.launch(headless=True)
  admin=await signed_in_context(browser,viewport={'width':1280,'height':1800});ap=await admin.new_page()
  guest=await browser.new_context(viewport={'width':834,'height':893});page=await guest.new_page();errs=[];page.on('pageerror',lambda e:errs.append(str(e)))
  page.on('response',lambda r: print('NETWORK',r.status,r.url.split('/')[-1]) if ('event-join' in r.url or 'submit_opinion' in r.url) else None)
  slug='qa-appearance-1812';topic_id=None
  async def api(path,method='GET',data=None):
   return await ap.evaluate('''async ({base,key,path,method,data}) => {
    const token=Object.keys(localStorage).filter(k=>k.startsWith('sb-')&&k.endsWith('-auth-token')).map(k=>JSON.parse(localStorage.getItem(k))).find(v=>v?.access_token)?.access_token;
    const r=await fetch(base+path,{method,headers:{apikey:key,Authorization:'Bearer '+(token||key),'Content-Type':'application/json',Prefer:'return=representation'},body:data?JSON.stringify(data):undefined});return {status:r.status,body:await r.json().catch(()=>null)};
   }''',dict(base=v['VITE_SUPABASE_URL'],key=v['VITE_SUPABASE_PUBLISHABLE_KEY'],path=path,method=method,data=data))
  try:
   await ap.goto('http://localhost:8080/admin',wait_until='domcontentloaded')
   await ap.get_by_role('button',name='Neues Event',exact=True).click()
   dlg=ap.get_by_role('dialog');await dlg.get_by_label('Titel',exact=True).fill('QA Appearance 1812')
   await dlg.get_by_label('Diskussionsfrage',exact=True).fill('QA: Wie funktioniert Teilnahme?')
   await dlg.get_by_label('Kürzel (für Adresse)',exact=True).fill(slug)
   await dlg.get_by_label('Theme',exact=True).select_option('gradient')
   await dlg.get_by_role('button',name='Anlegen',exact=True).click()
   await expect(dlg.get_by_role('status')).to_contain_text('angelegt')
   row=await api('/rest/v1/events?slug=eq.'+slug+'&select=config');code=row['body'][0]['config']['topic_short_code']
   tr=await api('/rest/v1/topics?short_code=eq.'+code+'&select=id');topic_id=tr['body'][0]['id']
   sr=await api('/rest/v1/app_settings?key=eq.'+slug+'_theme&select=value');assert sr['body']==[{'value':'gradient'}],sr
   await api('/rest/v1/events?slug=eq.'+slug,'PATCH',{'phase':'live'})
   print('ok: creation stores Gradient')
   await page.goto('http://localhost:8080/'+slug+'/go',wait_until='domcontentloaded')
   await expect(page.get_by_role('link',name='Jetzt teilnehmen',exact=True)).to_have_attribute('href','/'+slug+'/join')
   await expect(page.get_by_role('button',name='Öffnen',exact=True)).to_have_count(0)
   await page.evaluate("localStorage.setItem('freemind_device_passphrase','brave-anchor-honor-91')")
   await page.reload(wait_until='domcontentloaded')
   await expect(page.get_by_role('button',name='Was ist deine Meinung zu dem Thema?',exact=True)).to_be_visible()
   await expect(page.get_by_role('button',name='Du hast bereits eine Passphrase?',exact=True)).to_have_count(0)
   await page.get_by_role('button',name='Was ist deine Meinung zu dem Thema?',exact=True).click()
   await page.get_by_role('textbox').fill('QA: Diese Meinung gehört zum isolierten Test.')
   async with page.expect_response(lambda r: '/rest/v1/rpc/submit_opinion' in r.url) as posting:
    await page.get_by_role('button',name='Posten',exact=True).click()
   posted=await posting.value
   assert posted.status==200, await posted.text()
   await expect(page.get_by_role('textbox')).to_have_count(0)
   rows=await api('/rest/v1/event_signups?event_slug=eq.'+slug+'&select=id');assert len(rows['body'])==1,rows
   await page.get_by_role('button',name='Settings & guide',exact=True).click()
   await expect(page.get_by_role('button',name='Abmelden',exact=True)).to_be_visible()
   await expect(page.get_by_role('button',name='Du hast bereits eine Passphrase?',exact=True)).to_have_count(0)
   sel=page.get_by_role('combobox',name='Theme',exact=True);await expect(sel).to_have_value('gradient')
   for theme in ['signal','nebula','gradient']:
    await sel.select_option(theme);await expect(page.locator('body')).to_have_class(re.compile('theme-'+theme))
    await expect(page.get_by_role('img',name='Wedium',exact=True)).to_have_count(0)
   await page.set_viewport_size({'width':390,'height':844});await expect(sel).to_be_visible()
   assert await page.evaluate('document.documentElement.scrollWidth <= innerWidth')
   await page.screenshot(path='/tmp/browser/event-login/mobile.png')
   await page.get_by_role('button',name='Abmelden',exact=True).click()
   await expect(page.get_by_role('link',name='Jetzt teilnehmen',exact=True)).to_be_visible()
   await page.get_by_role('button',name='Du hast bereits eine Passphrase?',exact=True).click()
   await page.get_by_role('textbox',name='Deine Passphrase:',exact=True).fill('brave-anchor-honor-91')
   await page.get_by_role('button',name='Anmelden',exact=True).click()
   await expect(page.get_by_role('textbox',name='Deine Passphrase:',exact=True)).to_have_count(0)
   await page.get_by_role('button',name='Settings & guide',exact=True).click()
   await expect(page.get_by_role('button',name='Abmelden',exact=True)).to_be_visible()
   await page.get_by_role('button',name='Abmelden',exact=True).click()
   await expect(page.get_by_role('link',name='Jetzt teilnehmen',exact=True)).to_be_visible()
   await page.evaluate("localStorage.setItem('freemind_device_passphrase','clear-delta-gleam-92')")
   await page.reload(wait_until='domcontentloaded')
   await page.get_by_role('button',name='Was ist deine Meinung zu dem Thema?',exact=True).click()
   await page.get_by_role('textbox').fill('QA: Zweites Konto für den Kontowechsel-Test.')
   async with page.expect_response(lambda r: '/rest/v1/rpc/submit_opinion' in r.url) as second_post:
    await page.get_by_role('button',name='Posten',exact=True).click()
   assert (await second_post.value).status==200
   await expect(page.get_by_role('textbox')).to_have_count(0)
   await page.get_by_role('button',name='Settings & guide',exact=True).click()
   await page.get_by_role('button',name='Abmelden',exact=True).click()
   await expect(page.get_by_role('link',name='Jetzt teilnehmen',exact=True)).to_be_visible()
   await page.get_by_role('button',name='Du hast bereits eine Passphrase?',exact=True).click()
   await page.get_by_role('textbox',name='Deine Passphrase:',exact=True).fill('brave-anchor-honor-91')
   await page.get_by_role('button',name='Anmelden',exact=True).click()
   await expect(page.get_by_role('textbox',name='Deine Passphrase:',exact=True)).to_have_count(0)
   await page.get_by_role('button',name='Settings & guide',exact=True).click()
   await expect(page.get_by_role('button',name='brave-anchor-honor-91',exact=True)).to_be_visible()
   print('ok: normal composer joins and posts; signed-in menu; three themes; mobile; logout/login and switching accounts')
   await page.goto('http://localhost:8080/play/go',wait_until='domcontentloaded')
   await expect(page.get_by_role('button',name='Settings & guide',exact=True)).to_be_visible()
   await page.get_by_role('button',name='Settings & guide',exact=True).click();sel=page.get_by_role('combobox',name='Theme',exact=True)
   await sel.select_option('signal')
   await page.goto('http://localhost:8080/berlin/go',wait_until='domcontentloaded')
   await page.get_by_role('button',name='Settings & guide',exact=True).click();await sel.select_option('gradient')
   await expect(page.get_by_role('button',name='Öffnen',exact=True)).to_have_count(0)
   await page.goto('http://localhost:8080/play/go',wait_until='domcontentloaded')
   await page.get_by_role('button',name='Settings & guide',exact=True).click();await expect(sel).to_have_value('signal')
   print('ok: per-event theme restored; Berlin without test access')
  except:
   print('FAIL',page.url,await page.locator('body').aria_snapshot());print('ADMIN',await ap.locator('body').aria_snapshot());raise
  finally:
   if topic_id:
    rows=await api('/rest/v1/event_signups?event_slug=eq.'+slug+'&select=id')
    for row in rows['body']:
     import json,urllib.request
     auth=json.loads(Path('/root/.cache/lovable-auth/session.json').read_text())
     request=urllib.request.Request(v['VITE_SUPABASE_URL']+'/functions/v1/event-user-admin',data=json.dumps({'action':'delete_signup','eventSlug':slug,'signupId':row['id']}).encode(),headers={'apikey':v['VITE_SUPABASE_PUBLISHABLE_KEY'],'Authorization':'Bearer '+auth['access_token'],'Content-Type':'application/json'})
     with urllib.request.urlopen(request) as response: assert response.status==200
    await api('/rest/v1/app_settings?key=eq.'+slug+'_theme','DELETE')
    await api('/rest/v1/events?slug=eq.'+slug,'DELETE');await api('/rest/v1/topics?id=eq.'+topic_id,'DELETE')
    print('cleanup: isolated event and accounts removed')
   assert not errs,errs
   await browser.close()
asyncio.run(main())
