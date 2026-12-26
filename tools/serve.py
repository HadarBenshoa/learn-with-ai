"""שרת מקומי לבדיקות: python tools/serve.py 8127"""
import functools, pathlib, sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
class S(ThreadingHTTPServer): request_queue_size = 128
class H(SimpleHTTPRequestHandler):
    def end_headers(self): self.send_header("Cache-Control", "no-cache"); super().end_headers()
S(("127.0.0.1", int(sys.argv[1])), functools.partial(H, directory=str(pathlib.Path(__file__).parent.parent))).serve_forever()
