"""Try a build: python3 serve.py OUTPUT_DIR [PORT], then open /play/.

python3 -m http.server drops connections when a page asks for many files at
once, so photos go missing and the offline copy is not saved.
"""
import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

if __name__ == "__main__":
    port = int(sys.argv[2]) if len(sys.argv) > 2 else 8771
    ThreadingHTTPServer.request_queue_size = 128
    handler = partial(SimpleHTTPRequestHandler, directory=sys.argv[1])
    print(f"http://127.0.0.1:{port}/play/", flush=True)
    ThreadingHTTPServer(("127.0.0.1", port), handler).serve_forever()
