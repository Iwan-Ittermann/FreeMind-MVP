import asyncio
from pathlib import Path
from playwright.async_api import async_playwright, expect

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        page = await browser.new_page(viewport={"width":1280,"height":1800})
        errors=[]
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('console', lambda m: print('CONSOLE ERROR:',m.text) if m.type=='error' else None)
        try:
            confirmation_requests=[]
            page.on('request', lambda r: confirmation_requests.append(r.url) if any(endpoint in r.url for endpoint in ['/functions/v1/contact-channel','/functions/v1/wedium-signup-confirm','/functions/v1/gutefrage-signup-confirm','/auth/v1/token']) else None)
            for slug in ['wedium','gutefrage','Wedium','Gutefrage']:
                for query in ['', '?token=retired-test', '?c=retired-test', '?p=retired-test']:
                    await page.goto('http://localhost:8080/'+slug+'/confirm'+query,wait_until='domcontentloaded')
                    await expect(page).to_have_url('http://localhost:8080/')
                    await expect(page.get_by_role('heading',level=1)).to_be_visible()
                    assert not confirmation_requests, confirmation_requests
                    print('PASS retired confirmation',slug,query,'→ / without confirmation or login request')
            await page.goto('http://localhost:8080/confirm',wait_until='domcontentloaded')
            await expect(page.get_by_role('heading',name='Diesen Link kennen wir nicht.',exact=True)).to_be_visible()
            await expect(page).to_have_url('http://localhost:8080/confirm')
            print('PASS /confirm remains available')
            await page.goto('http://localhost:8080/berlin/confirm',wait_until='domcontentloaded')
            await expect(page.get_by_role('status').filter(has_text='Dieser Link ist ungültig oder wurde schon benutzt.')).to_be_visible()
            await expect(page).to_have_url('http://localhost:8080/berlin/confirm')
            print('PASS other event confirmation remains available')
            for path in ['/passphrase-vergessen','/wedium','/gutefrage','/go?p=retired#old','/sim','/test','/gutefrage/admin','/wedium/admin','/aug-test/admin','/main/go','/missing-event-2026/go','/missing-path-2026']:
                await page.goto('http://localhost:8080'+path,wait_until='domcontentloaded')
                await expect(page).to_have_url('http://localhost:8080/')
                await expect(page.get_by_role('heading',level=1)).to_be_visible()
                print('PASS',path,'→ wildcard/unknown-slug fallback /')
            await page.goto('http://localhost:8080/admin/main',wait_until='domcontentloaded')
            await expect(page.get_by_role('link',name='Zum Admin',exact=True)).to_be_visible()
            await expect(page).to_have_url('http://localhost:8080/admin/main')
            print('PASS /admin/main → ordinary role-gated event admin, no Berlin redirect')
            await page.goto('http://localhost:8080/berlin/go?embed=1&lang=de&dataset=social',wait_until='domcontentloaded')
            await expect(page).to_have_url('http://localhost:8080/berlin/go?embed=1&lang=de&dataset=social')
            await expect(page.get_by_role('status').filter(has=page.get_by_text('Stunde', exact=False))).to_be_visible()
            print('PASS known Berlin slug renders demo directly')
            assert not errors, errors
        except Exception:
            print('FAILED',page.url)
            print(await page.locator('body').aria_snapshot())
            await page.screenshot(path=str(Path(__file__).parent/'failure.png'))
            raise
        await browser.close()
asyncio.run(main())
