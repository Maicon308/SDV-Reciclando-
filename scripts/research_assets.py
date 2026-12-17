"""Download publicly accessible reference HTML; never collects logged-in content."""
import json
import re
import urllib.request
from pathlib import Path
from html import unescape

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / '.research'
OUT.mkdir(exist_ok=True)
URLS = {
    'colabora': 'https://projetocolabora.com.br/ods12/mulheres-formam-linha-de-frente-na-reciclagem-e-nas-iniciativas-de-lixo-zero/',
    'expo': 'https://expofavelariograndedosul.com.br/top-5',
    'avesol': 'https://www.avesol.org.br/2020/10/e-as-gurias.html',
    'facebook': 'https://www.facebook.com/photo/?fbid=480767540726437&set=a.480767507393107',
    'cozinha': 'https://diariogaucho.clicrbs.com.br/dia-a-dia/noticia/2025/03/cozinha-solidaria-de-cooperativa-de-reciclagem-da-capital-busca-doacoes-50227718.html',
    'brecho': 'https://www.jornaldocomercio.com/colunas/pensar-a-cidade/2022/08/861381-o-brecho-de-moda-sustentavel-na-vila-dos-herdeiros-em-porto-alegre.html',
}
for name, url in URLS.items():
    try:
        req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
        with urllib.request.urlopen(req, timeout=30) as response:
            html = response.read().decode('utf-8', errors='replace')
        (OUT / f'{name}.html').write_text(html, encoding='utf-8')
        images = re.findall(r'<img\b[^>]*>', html)
        metadata = re.findall(r'<meta\b[^>]*(?:og:image|og:title)[^>]*>', html)
        print(json.dumps({'name': name, 'images': [unescape(i)[:1500] for i in images], 'metadata': metadata}, ensure_ascii=False))
    except Exception as exc:
        print(name, str(exc))
