"""Optional end-to-end check. Run with Python Playwright and Chromium installed."""
import json
import os
import sys
import tempfile
from pathlib import Path

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
target = Path(sys.argv[1]) if len(sys.argv) > 1 else root / "dist" / "index.html"

with tempfile.TemporaryDirectory() as temp, sync_playwright() as pw:
    opts = {}
    if os.environ.get("CHROME_BIN"):
        opts["executable_path"] = os.environ["CHROME_BIN"]
    browser = pw.chromium.launch(**opts)
    # This exercises a phone layout and touch input in Chromium, not Safari itself.
    phone = os.environ.get("HAND_ECHO_PHONE") == "1"
    context = dict(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True) if phone else {}
    page = browser.new_page(offline=True, **context)
    requests, errors = [], []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.on("request", lambda req: requests.append(req.url) if req.url.startswith("http") else None)
    page.set_default_timeout(12000)
    # Use a generated stream to exercise camera start and stop without a physical device.
    page.add_init_script("""navigator.mediaDevices.getUserMedia=async()=>{
      const c=document.createElement('canvas');c.width=400;c.height=240;
      const g=c.getContext('2d');function draw(){
        g.fillStyle='#123';g.fillRect(0,0,400,240);g.fillStyle='white';
        g.fillRect(performance.now()*.13%400,80,36,68);requestAnimationFrame(draw);
      }draw();window.testStream=c.captureStream(24);return window.testStream;
    }""")
    page.goto(target.resolve().as_uri())
    page.wait_for_timeout(600)
    if phone:
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        assert page.locator("#camera").is_visible() and page.locator("#import").is_visible()
    page.evaluate("""() => {const s=document.querySelector('#seek');
      s.value=2.25;s.dispatchEvent(new Event('input'));}""")
    page.wait_for_timeout(300)
    def image():
        return page.evaluate("document.querySelector('canvas').toDataURL()")
    woven = image()
    page.click('[data-value="front"]')
    assert woven != image()
    page.click("#reset")
    page.click("#mark")
    page.wait_for_function("document.querySelector('#total').textContent==='1'")
    page.click("#takesTab")
    page.click(".take button")
    with page.expect_download() as info:
        page.click("#json")
    record = json.loads(info.value.path().read_text())["takes"][0]
    assert record["sampledSourceTimes"] == [2, 1.75, 1.5]
    assert record["rawFile"].endswith("source.png")
    page.click("#load")
    page.wait_for_timeout(300)
    page.click("#record")
    page.wait_for_timeout(800)
    page.click('[title="Solar"]')
    page.wait_for_timeout(800)
    page.click("#record")
    page.wait_for_function("document.querySelector('#total').textContent==='2'")
    page.reload()
    page.wait_for_function("document.querySelector('#total').textContent==='2'")
    page.click("#takesTab")
    page.click(".take:first-child button")
    with page.expect_download() as download:
        page.click("#save")
    clip = Path(temp) / download.value.suggested_filename
    download.value.save_as(clip)
    assert clip.stat().st_size > 100
    page.click("#dismiss")
    page.click("#studioTab")
    page.set_input_files("#pick", str(clip))
    page.wait_for_function("document.querySelector('#engineState').textContent.includes('estimation') && document.querySelector('#now').textContent !== '00:00.00'")
    assert page.inner_text("#sourceName") == clip.name
    page.click('[data-value="motion"]')
    page.click('[data-value="led"]')
    page.click("#camera")
    page.wait_for_function("document.querySelector('video').srcObject?.active && document.querySelector('#now').textContent !== '00:00.00'")
    if phone:
        page.wait_for_function("document.querySelector('#progress').hidden")
        page.tap("#record")
        page.wait_for_timeout(900)
        page.tap("#record")
        page.wait_for_function("document.querySelector('#total').textContent==='3'")
    page.click("#camera")
    assert not page.evaluate("testStream.active")
    assert not requests and not errors, (requests, errors)
    browser.close()
    print("Offline studio checks passed")
