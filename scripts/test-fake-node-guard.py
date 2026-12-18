import asyncio, json, sys
from pathlib import Path
from playwright.async_api import async_playwright, expect
from lovable_playwright_defaults import signed_in_context

async def main():
 async with async_playwright() as p:
  browser = await p.chromium.launch(headless=True)
  context = await signed_in_context(browser, viewport={"width":834,"height":893})
  page = await context.new_page()
  errors=[]
  page.on('pageerror', lambda e: errors.append(str(e)))
  try:
   await page.goto('http://localhost:8080/admin/play?lng=de', wait_until='domcontentloaded')
   await expect(page.get_by_role('tab', name='Fake', exact=True)).to_be_visible()
   await page.get_by_role('tab', name='Fake', exact=True).click()
   await expect(page.get_by_role('button', name='Mit KI generieren', exact=True)).to_be_visible()
   if '--generate' in sys.argv:
    await page.get_by_label('Anzahl', exact=True).fill('2')
    async with page.expect_response(lambda r: '/functions/v1/generate-fake-nodes' in r.url and r.request.method=='POST') as response:
     await page.get_by_role('button', name='Mit KI generieren', exact=True).click()
    result=await response.value
    body=await result.json()
    assert result.status==200 and body.get('created')==2, (result.status,body)
    await expect(page.get_by_role('status').filter(has_text='2 Fake-Nodes erstellt.')).to_be_visible()
   await expect(page.get_by_role('heading', name='Was willst du ausprobieren? · 2 Fake-Nodes', exact=True)).to_be_visible()
   panel=page.get_by_role('tabpanel')
   texts=await panel.locator('li p').all_text_contents()
   assert len(texts)>=2
   await page.screenshot(path='/tmp/browser/fake-node-guard/admin.png')
   print('OK: KI erzeugt und speichert zwei Fake Nodes, Erfolg im Admin sichtbar.')
   await page.goto('http://localhost:8080/play/go?lng=de', wait_until='domcontentloaded')
   await expect(page.get_by_role('tab', name='MEINUNGEN', exact=True)).to_be_visible()
   await page.get_by_role('tab', name='MEINUNGEN', exact=True).click()
   for text in texts:
    await expect(page.get_by_text(text, exact=True)).to_be_visible()
   await page.screenshot(path='/tmp/browser/fake-node-guard/opinions.png')
   print('OK: Erzeugte Meinungen auf /play/go sichtbar.')
   assert not errors, errors
  except Exception:
   print(await page.locator('body').aria_snapshot())
   await page.screenshot(path='/tmp/browser/fake-node-guard/failure.png')
   raise
  finally:
   await browser.close()
asyncio.run(main())
