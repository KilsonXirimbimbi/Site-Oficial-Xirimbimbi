"""Servidor estático local que aplica o ficheiro _headers (como o Cloudflare Pages) para testar a CSP.
Uso: python3 testes/servidor-local.py 8765   (a partir da raiz do projecto)"""
import sys, os, re, fnmatch
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..')); os.chdir(ROOT)
def rules():
    out, cur = [], None
    for line in open('_headers', encoding='utf-8'):
        if not line.strip(): continue
        if not line.startswith((' ', '\t')): cur = (line.strip(), []); out.append(cur)
        elif cur: k, v = line.strip().split(':', 1); cur[1].append((k.strip(), v.strip()))
    return out
RULES = rules()
class H(SimpleHTTPRequestHandler):
    def end_headers(self):
        path = self.path.split('?')[0]
        for pat, hs in RULES:
            if fnmatch.fnmatch(path, pat.replace('/*', '/*') ) or (pat == '/*'):
                for k, v in hs: self.send_header(k, v)
        super().end_headers()
    def log_message(self, *a): pass
ThreadingHTTPServer(('127.0.0.1', int(sys.argv[1]) if len(sys.argv) > 1 else 8765), H).serve_forever()
