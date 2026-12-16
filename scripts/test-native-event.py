"""Live regression: uses the approved editor session from lovable auth-session.
Creates only QA events, tests atomic topic creation and native access rules, and removes its rows.
Run after obtaining the approved session: python3 scripts/test-native-event.py
"""
import asyncio,json,os
from pathlib import Path
from playwright.async_api import async_playwright,expect
from lovable_playwright_defaults import signed_in_context
values={}
for line in Path('.env').read_text().splitlines():
 if '=' in line:
  k,v=line.split('=',1);values[k]=v.strip().strip('"').strip("'")
BASE=values['VITE_SUPABASE_URL']; KEY=values['VITE_SUPABASE_PUBLISHABLE_KEY']
expect.set_options(timeout=15000)
async def main():
 async with async_playwright() as p:
  browser=await p.chromium.launch(headless=True)
  context=await signed_in_context(browser,viewport={'width':1280,'height':1800})
  page=await context.new_page();page.on('pageerror',lambda e:print('PAGEERROR',e))
  created=[]
  async def api(path,method='GET',data=None,anonymous=False):
   result=await page.evaluate('''async ({base,key,path,method,data,anonymous}) => {
    const stored=Object.keys(localStorage).filter(k=>k.startsWith('sb-')&&k.endsWith('-auth-token')).map(k=>JSON.parse(localStorage.getItem(k))).find(v=>v?.access_token);
    const r=await fetch(base+'/rest/v1/'+path,{method,headers:{apikey:key,Authorization:'Bearer '+(!anonymous&&stored?.access_token||key),'Content-Type':'application/json',Prefer:'return=representation'},body:data?JSON.stringify(data):undefined});
    return {status:r.status,body:await r.json().catch(()=>null)};
   }''',dict(base=BASE,key=KEY,path=path,method=method,data=data,anonymous=anonymous))
   return result
  try:
   await page.goto('http://localhost:8080/admin',wait_until='domcontentloaded')
   await expect(page.get_by_role('button',name='Neues Event',exact=True)).to_be_visible()
   for slug,title,question in [('qa-question-a','QA Klimaabend','Wie schützen wir das Klima?'),('qa-question-b','QA Weltabend','Was läuft heute in der Welt schief?')]:
    await page.get_by_role('button',name='Neues Event',exact=True).click()
    await page.get_by_label('Titel',exact=True).fill(title)
    await expect(page.get_by_role('button',name='Anlegen',exact=True)).to_be_disabled()
    await page.get_by_label('Diskussionsfrage',exact=True).fill(question)
    await page.get_by_label('Kürzel (für Adresse)',exact=True).fill(slug)
    await page.get_by_role('button',name='Anlegen',exact=True).click()
    await expect(page.get_by_role('status')).to_contain_text('angelegt')
    row=(await api('events?slug=eq.'+slug+'&select=*'))['body'][0]
    topic=(await api('topics?short_code=eq.'+row['config']['topic_short_code']+'&select=*'))['body'][0]
    created.append((row['slug'],topic['id']))
    assert topic['title']==question and row['title']==title
    await page.get_by_role('dialog').screenshot(path=f'/tmp/browser/native-event/{slug}.png')
    await page.keyboard.press('Escape')
   print('PASS: dialog creates two distinct questions, preserves event titles')
   slug,tid=created[0]
   response=await api('rpc/create_event_with_question','POST',{'p_slug':slug,'p_title':'Duplicate','p_question':'Must roll back'})
   assert response['status']==409,response
   assert (await api('topics?url_slug=eq.'+slug+'&select=id'))['body']==[{'id':tid}]
   print('PASS: duplicate event rolls back the new topic')
   response=await api('rpc/create_event_with_question','POST',{'p_slug':'qa-unauthorized','p_title':'Denied','p_question':'Denied'},True)
   assert response['status'] in (401,403),response
   print('PASS: anonymous creation denied')
   # RPC path must enforce the same event lock as direct inserts.
   response=await api('rpc/submit_opinion','POST',{'_topic_id':tid,'_text':'Must not be saved'})
   assert response['status']==403,response
   denied=await api('opinions','POST',{'topic_id':tid,'user_id':await page.evaluate("Object.keys(localStorage).filter(k=>k.startsWith('sb-')&&k.endsWith('-auth-token')).map(k=>JSON.parse(localStorage.getItem(k))).find(v=>v?.user)?.user.id"),'text':'Direct write must fail'})
   assert denied['status']==403,denied
   # Admin Fake tool's own test opinions are supported, without allowing real writes.
   fake=await api('fake_nodes','POST',{'topic_id':tid,'opinion_text':'QA simulated opinion'})
   assert fake['status']==201,fake
   fake_id=fake['body'][0]['id']
   await api('fake_nodes?id=eq.'+fake_id,'DELETE')
   print('PASS: draft blocks real opinions but allows admin Fake tool')
   for slug,tid in created:
    await page.goto('http://localhost:8080/'+slug+'/go',wait_until='domcontentloaded')
    await expect(page.get_by_role('heading',name="Bald geht's los",exact=True)).to_be_visible()
    await page.screenshot(path=f'/tmp/browser/native-event/{slug}-locked.png')
   print('PASS: both native draft discussions show their lock screen')
   slug,tid=created[0]
   await api('events?slug=eq.'+slug,'PATCH',{'phase':'live'})
   await page.goto('http://localhost:8080/'+slug+'/go',wait_until='domcontentloaded')
   await expect(page.get_by_role('heading',name="Bald geht's los",exact=True)).not_to_be_visible()
   response=await api('rpc/submit_opinion','POST',{'_topic_id':tid,'_text':'Not a member of this event'})
   assert response['status']==403,response
   print('PASS: live event rejects participation from another event or admin alone')
   await api('events?slug=eq.'+slug,'PATCH',{'phase':'ended'})
   response=await api('rpc/submit_opinion','POST',{'_topic_id':tid,'_text':'Event ended'})
   assert response['status']==403,response
   print('PASS: ended event rejects new opinions')
   await api('events?slug=eq.'+slug,'PATCH',{'phase':'live','starts_at':'2099-01-01'})
   response=await api('rpc/submit_opinion','POST',{'_topic_id':tid,'_text':'Before event start'})
   assert response['status']==403,response
   print('PASS: future live event stays locked')
   await page.goto('http://localhost:8080/admin/'+created[1][0],wait_until='domcontentloaded')
   await expect(page.get_by_role('heading',name='QA Weltabend',exact=True)).to_be_visible()
   await page.get_by_role('tab',name='Fake',exact=True).click()
   await expect(page.get_by_role('heading',name='Was läuft heute in der Welt schief? · 0 Fake-Nodes',exact=True)).to_be_visible()
   print('PASS: event Fake tool uses its own topic')
   await page.goto('http://localhost:8080/admin',wait_until='domcontentloaded')
   await page.set_viewport_size({'width':390,'height':844})
   await page.get_by_role('button',name='Neues Event',exact=True).click()
   await expect(page.get_by_label('Diskussionsfrage',exact=True)).to_be_visible()
   assert await page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
   await page.get_by_role('dialog').screenshot(path='/tmp/browser/native-event/mobile.png')
   print('PASS: question dialog fits mobile')
  except Exception:
   print('FAILED',page.url);print(await page.locator('body').aria_snapshot());await page.screenshot(path='/tmp/browser/native-event/failure.png');raise
  finally:
   # Return to the same origin, removing only exact rows this check created.
   for slug,tid in created:
    await api('events?slug=eq.'+slug,'DELETE')
    await api('topics?id=eq.'+tid,'DELETE')
   await browser.close()
asyncio.run(main())
