#!/usr/bin/env python3
"""Generate the images in requests.json with open models (Apache 2.0) on Hugging Face Inference Providers.

  python generate.py --spend 25 [--group craft] [--max 12]
COSTS MONEY: about 2 US cents per image, taken from the account's prepaid credit (76 images = 1.60 USD).
There is no free allowance, so it does nothing without --spend, which names the most you allow in US cents.
Skips images that exist, runs 4 at a time, stops for good on the first billing refusal.
Needs HF_TOKEN, or a proxy that adds the credential (the cloud environment does).
"""
import argparse, base64, io, json, os, sys, threading, time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
CA = '/root/.ccr/ca-bundle.crt'
if os.path.exists(CA):
    os.environ.setdefault('REQUESTS_CA_BUNDLE', CA); os.environ.setdefault('SSL_CERT_FILE', CA)
from huggingface_hub import InferenceClient

HERE = Path(__file__).parent
TEXT_MODEL, EDIT_MODEL = 'Tongyi-MAI/Z-Image-Turbo', 'black-forest-labs/FLUX.2-klein-4B'
SIZES = {'16:9': (1536, 864), '1:1': (1024, 1024)}
CENTS = 2.2
stop = threading.Event()

def run(r):
    out = HERE / 'out' / f"{r['id']}.jpg"
    if out.exists() or stop.is_set(): return None
    client = InferenceClient(provider='fal-ai', api_key=os.environ.get('HF_TOKEN') or 'hf_' + 'x' * 34, timeout=55)
    t = time.time()
    try:
        if r.get('from'):
            src = HERE / 'out' / f"{r['from']}.jpg"
            if not src.exists(): return f"WAIT {r['id']} needs {r['from']}"
            im = client.image_to_image(src.read_bytes(), prompt=r['prompt'], model=EDIT_MODEL)
        else:
            w, h = SIZES[r['aspect_ratio']]
            im = client.text_to_image(r['prompt'], model=TEXT_MODEL, width=w, height=h, seed=r.get('seed', 7))
        im.convert('RGB').save(out, quality=90)
        return f"OK   {r['id']} {im.size} {time.time() - t:.1f}s"
    except Exception as e:
        s = str(e)
        if '402' in s or 'credits' in s.lower(): stop.set()
        return f"FAIL {r['id']} {type(e).__name__} {s[:220]}"

if __name__ == '__main__':
    a = argparse.ArgumentParser(); a.add_argument('--group'); a.add_argument('--max', type=int, default=999); a.add_argument('--spend', type=float, default=0); a = a.parse_args()
    rs = [r for r in json.loads((HERE / 'requests.json').read_text())['requests'] if (not a.group or r['group'] == a.group) and not (HERE / 'out' / f"{r['id']}.jpg").exists()]
    rs = sorted(rs, key=lambda r: r['priority'])[:a.max]
    allowed = int(a.spend // CENTS)
    print(f"{len(rs)} images wanted, about {len(rs) * CENTS:.0f} cents; --spend {a.spend:g} allows {allowed}")
    rs = rs[:allowed]
    if not rs: sys.exit()
    with ThreadPoolExecutor(4) as ex:
        for m in ex.map(run, rs):
            if m: print(m, flush=True)
    if stop.is_set(): print('STOPPED: the account refused the charge')
