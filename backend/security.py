"""Request limits, rate limiting, security headers and redaction of personal identifiers."""
import re, time
from collections import defaultdict, deque
from flask import jsonify, request
from werkzeug.middleware.proxy_fix import ProxyFix

hits = defaultdict(deque)  # per process; use Redis if there are several servers
PATTERNS = [r"[\w.+-]+@[\w-]+\.[\w.]+", r"(?i)\b[a-z]{5}\d{4}[a-z]\b",  # email, PAN
            r"\b(?:\d[ -]?){11,18}\d\b", r"(?<!\d)(?:\+91[ -]?)?[6-9]\d{9}(?!\d)"]  # card/Aadhaar, phone
CSP = ("default-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; "
       "font-src 'self' https://fonts.gstatic.com; frame-ancestors 'none'; base-uri 'self'; form-action 'self'")

def redact(text):
    for pattern in PATTERNS:
        text = re.sub(pattern, "[removed]", text)
    return text

def install(app):
    app.config["MAX_CONTENT_LENGTH"] = 4096
    app.wsgi_app = ProxyFix(app.wsgi_app, x_for=1)  # one trusted proxy (Render)

    @app.before_request
    def limit():
        if request.method not in ("POST", "PATCH"):
            return None
        chat = request.path == "/api/chat"
        queue, now = hits[(request.remote_addr, chat)], time.monotonic()
        while queue and now - queue[0] > 60:
            queue.popleft()
        if len(queue) >= (10 if chat else 60):
            return jsonify(error="Too many requests. Wait a minute."), 429
        queue.append(now)

    @app.after_request
    def headers(response):
        response.headers.update({"Content-Security-Policy": CSP, "X-Content-Type-Options": "nosniff",
                                 "X-Frame-Options": "DENY", "Referrer-Policy": "no-referrer"})
        if request.path.startswith("/api/"):
            response.headers["Cache-Control"] = "no-store"
        return response
