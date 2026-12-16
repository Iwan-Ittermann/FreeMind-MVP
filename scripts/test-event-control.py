import asyncio
from pathlib import Path
from playwright.async_api import async_playwright,expect
from lovable_playwright_defaults import signed_in_context
values={}
for line in Path('.env').read_text().splitlines():
 if '=' in line:
  k,v=line.split('=',1);values[k]=v.strip().strip('"').strip("'")
BASE=values['VITE_SUPABASE_URL']; KEY=values['VITE_SUPABASE_PUBLISHABLE_KEY']
expect.set_options(timeout=15000)
D='/tmp/browser/event-control/'
async def main():
 async with async_playwright() as p:
  browser=await p.chromium.launch(headless=True)
  context=await signed_in_context(browser,viewport={'width':834,'height':893})
  page=await context.new_page();page.on('pageerror',lambda e:print('PAGEERROR',e))
  async def api(path,method='GET',data=None,anonymous=False):
   return await page.evaluate('''async ({base,key,path,method,data,anonymous}) => {
    const stored=Object.keys(localStorage).filter(k=>k.startsWith('sb-')&&k.endsWith('-auth-token')).map(k=>JSON.parse(localStorage.getItem(k))).find(v=>v?.access_token);
    const r=await fetch(base+'/rest/v1/'+path,{method,headers:{apikey:key,Authorization:'Bearer '+(!anonymous&&stored?.access_token||key),'Content-Type':'application/json',Prefer:'return=representation'},body:data?JSON.stringify(data):undefined});
    return {status:r.status,body:await r.json().catch(()=>null)};
   }''',dict(base=BASE,key=KEY,path=path,method=method,data=data,anonymous=anonymous))
  try:
   await page.goto('http://localhost:8080/admin/test',wait_until='domcontentloaded')
   form=page.get_by_role('form',name='Event-Steuerung',exact=True)
   await expect(form).to_be_visible()
   phase=form.get_by_label('Phase',exact=True); save=form.get_by_role('button',name='Speichern',exact=True)
   await expect(phase).to_have_value('draft'); await expect(save).to_be_disabled()
   print('ok 1: draft event shows control, save disabled when unchanged')
   await phase.select_option('live')
   await form.get_by_label('Start',exact=True).fill('2099-01-01')
   await expect(form.get_by_role('alert')).to_contain_text('Zukunft')
   await form.get_by_label('Ende',exact=True).fill('2098-01-01')
   await expect(form.get_by_role('alert')).to_contain_text('vor dem Start'); await expect(save).to_be_disabled()
   print('ok 2: warnings for future start and invalid dates')
   await form.screenshot(path=D+'warn.png')
   await form.get_by_label('Start',exact=True).fill('')
   await form.get_by_label('Ende',exact=True).fill('')
   await phase.select_option('preregistration')
   await save.click()
   await expect(form.get_by_role('status')).to_contain_text('Gespeichert')
   anon=await api('events?slug=eq.test&select=slug,phase,starts_at',anonymous=True)
   assert anon['body']==[{'slug':'test','phase':'preregistration','starts_at':None}],anon
   print('ok 3: saved; event is now publicly readable in preregistration')
   await page.reload(wait_until='domcontentloaded')
   await expect(phase).to_have_value('preregistration')
   assert await page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
   await form.screenshot(path=D+'saved.png')
   denied=await api('events?slug=eq.test','PATCH',{'phase':'live'},anonymous=True)
   assert denied['body'] in ([],None) or denied['status']>=400,denied
   assert (await api('events?slug=eq.test&select=phase'))['body']==[{'phase':'preregistration'}]
   print('ok 4: persists after reload; anonymous change has no effect')
   await page.set_viewport_size({'width':375,'height':800})
   await expect(form).to_be_visible()
   assert await page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
   await form.screenshot(path=D+'mobile.png')
   await phase.select_option('draft'); await save.click()
   await expect(form.get_by_role('status')).to_contain_text('Gespeichert')
   assert (await api('events?slug=eq.test&select=slug',anonymous=True))['body']==[]
   print('ok 5: mobile fits; back to draft hides the event from the public')
   await page.goto('http://localhost:8080/admin/berlin',wait_until='domcontentloaded')
   await expect(page.get_by_role('tab',name='Mails')).to_be_visible()
   await expect(page.get_by_role('form',name='Event-Steuerung',exact=True)).to_have_count(0)
   print('ok 6: first-generation event has no phase switch')
  except Exception:
   print('FAILED',page.url);print(await page.locator('body').aria_snapshot());await page.screenshot(path=D+'failure.png');raise
  finally:
   await api('events?slug=eq.test','PATCH',{'phase':'draft','starts_at':None,'ends_at':None})
   await browser.close()
asyncio.run(main())
