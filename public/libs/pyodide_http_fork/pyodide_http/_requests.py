from io import BytesIO, IOBase
from requests.adapters import BaseAdapter
from requests.utils import get_encoding_from_headers, CaseInsensitiveDict
from ._core import Request, send
from ._core import _StreamingError, _StreamingTimeout

_IS_PATCHED = False
class PyodideHTTPAdapter(BaseAdapter):
    def __init__(self):
        super().__init__()

    def send(self, request, **kwargs):
        stream = kwargs.get("stream", False)
        pyodide_request = Request(request.method, request.url)
        pyodide_request.timeout = kwargs.get("timeout", 0)
        if isinstance(pyodide_request.timeout, tuple):
            if len(pyodide_request.timeout) > 1:
                pyodide_request.timeout = (pyodide_request.timeout[0] or 0) + (
                    pyodide_request.timeout[1] or 0
                )
            elif len(pyodide_request.timeout) > 0:
                pyodide_request.timeout = pyodide_request.timeout[0] or 0
        if not pyodide_request.timeout:
            pyodide_request.timeout = 0
        pyodide_request.params = None  
        pyodide_request.headers = dict(request.headers)
        if request.body:
            pyodide_request.set_body(request.body)
        try:
            resp = send(pyodide_request, stream)
        except _StreamingTimeout:
            from requests import ConnectTimeout
            raise ConnectTimeout(request=pyodide_request)
        except _StreamingError:
            from requests import ConnectionError
            raise ConnectionError(request=pyodide_request)
        import requests

        response = requests.Response()
        response.status_code = getattr(resp, "status_code", None)
        response.headers = CaseInsensitiveDict(resp.headers)
        response.encoding = get_encoding_from_headers(response.headers)

        if isinstance(resp.body, IOBase):
            response.raw = resp.body
        else:
            response.raw = BytesIO(resp.body)

        def new_read(self, amt=None, decode_content=False, cache_content=False):
            return self.old_read(amt)

        response.raw.old_read = response.raw.read
        response.raw.read = new_read.__get__(response.raw, type(response.raw))
        response.reason = ""
        response.url = request.url
        response.request = request
        return response

    def close(self):
        """Cleans up adapter specific items."""
        pass

def patch():
    global _IS_PATCHED
    if _IS_PATCHED:
        return

    import requests
    requests.sessions.Session._old_init = requests.sessions.Session.__init__

    def new_init(self):
        self._old_init()
        self.mount("https://", PyodideHTTPAdapter())
        self.mount("http://", PyodideHTTPAdapter())

    requests.sessions.Session._old_init = requests.sessions.Session.__init__
    requests.sessions.Session.__init__ = new_init
    _IS_PATCHED = True