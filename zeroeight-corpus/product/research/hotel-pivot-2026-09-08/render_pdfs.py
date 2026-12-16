"""Print local offer HTML with a separate temporary Chrome profile per document."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import os
import signal
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parent
CHROME = Path('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome')


def render(source):
    destination = source.with_suffix('.pdf')
    with tempfile.TemporaryDirectory(prefix='zeroeight-pdf-') as profile:
        command = [str(CHROME), '--headless', '--disable-gpu',
                   '--disable-background-networking', '--disable-component-update',
                   '--disable-sync', '--no-first-run', '--no-default-browser-check',
                   '--no-pdf-header-footer', f'--user-data-dir={profile}',
                   f'--print-to-pdf={destination}', source.as_uri()]
        process = subprocess.Popen(command, stdout=subprocess.PIPE,
                                   stderr=subprocess.PIPE, start_new_session=True)
        try:
            _, error = process.communicate(timeout=35)
        except subprocess.TimeoutExpired:
            # Stop only this renderer's process group, never the user's browser.
            os.killpg(process.pid, signal.SIGTERM)
            _, error = process.communicate(timeout=10)
        if not destination.exists() or destination.stat().st_mtime < source.stat().st_mtime:
            raise RuntimeError(f'{source.name}: PDF was not written. {error[-700:]!r}')
        return f'{destination.name}: {destination.stat().st_size:,} bytes'


if __name__ == '__main__':
    if not CHROME.exists():
        raise SystemExit(f'Chrome not found: {CHROME}')
    with ThreadPoolExecutor(max_workers=2) as executor:
        for result in executor.map(render, sorted((ROOT / 'offers').glob('*.html'))):
            print(result, flush=True)
