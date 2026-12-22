import os
import re
import io
import shlex
import builtins
import importlib
import pyodide_http_fork as pyodide_http

pyodide_http.patch_all()

from pyodide.ffi import run_sync, to_js
from yt_dlp.utils import _utils
from yt_dlp.postprocessor import ffmpeg
from yt_dlp import downloader
from js import (
    FFMpegBridge, Object, Sandbox, AddResolution, AddAudio, SetIsAudio,
    NativeFSActive, NativeFSWriteChunk, NativeFSClose, NativeFSRename, NativeFSUnlink, NativeFSGetSize, NativeFSStat,
    FFmpegOutputs,  # NEW: Blob registry from the TS bridge (has / url / release / rename / remove)
)

def RunSync(func):
    try:
        return run_sync(func)
    except RuntimeError as e:
        from js import firefox_jspi_warning
        firefox_jspi_warning()

if importlib.util.find_spec("yt_dlp.extractor.youtube.jsc"):
    print("Adding custom challenge solver...")
    from yt_dlp.extractor.youtube.jsc.provider import (
        register_provider,
        register_preference,
    )

    from yt_dlp.extractor.youtube.jsc._builtin.deno import DenoJCP

    @register_provider
    class VexJCP(DenoJCP):
        PROVIDER_NAME = 'ProjectVex'
        JS_RUNTIME_NAME = 'VexSandox'

        def is_available(self, /) -> bool:
            return True

        def _run_deno(self, stdin, options) -> str:
            print("Requesting JS challenge handler...")
            res = RunSync(Sandbox(stdin))
            return res

        def _npm_packages_cached(self, stdin: str) -> bool:
            return False

    @register_preference(VexJCP)
    def preference(*_) -> int:
        return 99999999999999999

def popen_run(_, args, **kwargs):
    if args[0] in ["ffmpeg", "ffprobe"]:
        return RunSync(
            FFMpegBridge(
                args[0],
                to_js(args[1:], dict_converter=Object.fromEntries),
                kwargs.get("stderr", -1) == -2 
            )
        ).to_py()
    raise FileNotFoundError(f"yt-dlp attempted to call {args}, which isn't supported.")

def patched_init(self, args, *_, **kwargs):
    stdout, stderr, self.returncode = popen_run(None, args, **kwargs)
    self.stdout = io.StringIO(stdout)
    self.stderr = io.StringIO(stderr)
    self.stdin = io.StringIO("")

_utils.Popen.run = classmethod(popen_run)
_utils.Popen.__init__ = patched_init
_utils.Popen.wait = lambda self, *_: self.returncode

import yt_dlp
from yt_dlp import YoutubeDL

def live_filter(info, *, incomplete):
    if info.get("is_live"):
        return "Livestreams cannot be downloaded"

os.makedirs(Destination, exist_ok=True)

_OUTPUT_PREFIX = Destination.rstrip("/") + "/"
_CHUNK_FLUSH_SIZE = 4 * 1024 * 1024

class _NativeFSWritableFile(io.RawIOBase):
    def __init__(self, rel_name, append=False, truncate=False):
        self._name = rel_name
        self._buf = bytearray()
        self._truncate = truncate
        self._pos = 0
        if append:
            size = RunSync(NativeFSGetSize(rel_name))
            if size > 0:
                self._pos = size
        self._closed = False

    def writable(self):
        return True

    def seekable(self):
        return True

    def tell(self):
        return self._pos + len(self._buf)

    def _flush_buf(self):
        if self._buf:
            RunSync(NativeFSWriteChunk(self._name, self._pos, to_js(bytes(self._buf)), self._truncate))
            self._pos += len(self._buf)
            self._buf.clear()
            self._truncate = False

    def seek(self, offset, whence=io.SEEK_SET):
        self._flush_buf()
        if whence == io.SEEK_SET:
            self._pos = offset
        elif whence == io.SEEK_CUR:
            self._pos += offset
        elif whence == io.SEEK_END:
            size = RunSync(NativeFSGetSize(self._name))
            self._pos = max(0, (size if size >= 0 else 0) + offset)
        return self._pos

    def write(self, b):
        data = memoryview(b)
        self._buf.extend(data)
        if len(self._buf) >= _CHUNK_FLUSH_SIZE:
            self._flush_buf()
        return len(data)

    def flush(self):
        if not self._closed:
            self._flush_buf()

    def close(self):
        if not self._closed:
            self._flush_buf()
            RunSync(NativeFSClose(self._name))
            self._closed = True

    def __enter__(self):
        return self

    def __exit__(self, *args):
        self.close()

def _is_native_path(path):
    return isinstance(path, str) and path.startswith(_OUTPUT_PREFIX) and NativeFSActive()

def _rel_name(path):
    return path[len(_OUTPUT_PREFIX):]

# ---------------------------------------------------------------------------
# NEW: Blob registry mirroring.
# ffmpeg outputs live as Blobs in JS (FFmpegOutputs) with a 0-byte dummy file in
# Pyodide's FS. Any rename/remove of that dummy must be mirrored onto the Blob,
# otherwise the dummy moves but the bytes stay stuck under the old name.
# ---------------------------------------------------------------------------
def _out_path(path):
    try:
        p = os.fspath(path)
    except TypeError:
        return None
    return p if isinstance(p, str) and p.startswith(_OUTPUT_PREFIX) else None

def _mirror_rename(src, dst):
    s, d = _out_path(src), _out_path(dst)
    if s and d:
        FFmpegOutputs.rename(s, d)

def _mirror_remove(path):
    p = _out_path(path)
    if p:
        FFmpegOutputs.remove(p)

_orig_open = builtins.open
_orig_rename = os.rename
_orig_replace = os.replace
_orig_remove = os.remove
_orig_unlink = os.unlink
_orig_exists = os.path.exists
_orig_isfile = os.path.isfile
_orig_getsize = os.path.getsize
_orig_stat = os.stat

def _patched_stat(path, *args, **kwargs):
    # yt-dlp's ffmpeg merger does os.stat(path).st_mtime on its input files.
    # os.path.getmtime/getsize/etc. call os.stat at call time, so this covers them too.
    if _is_native_path(path):
        info = RunSync(NativeFSStat(_rel_name(path)))
        if info is None:
            import errno
            raise FileNotFoundError(errno.ENOENT, os.strerror(errno.ENOENT), path)
        size, mtime = info.to_py()
        # 10 required fields, then float st_atime / st_mtime / st_ctime
        return os.stat_result((0o100644, 0, 0, 1, 0, 0, int(size), int(mtime), int(mtime), int(mtime), mtime, mtime, mtime))
    return _orig_stat(path, *args, **kwargs)

def _patched_open(file, mode="r", *args, **kwargs):
    if _is_native_path(file) and ("w" in mode or "a" in mode) and "b" in mode:
        return _NativeFSWritableFile(_rel_name(file), append=("a" in mode), truncate=("w" in mode))
    return _orig_open(file, mode, *args, **kwargs)

def _patched_rename(src, dst, *args, **kwargs):
    if _is_native_path(src) and _is_native_path(dst):
        RunSync(NativeFSRename(_rel_name(src), _rel_name(dst)))
        return
    res = _orig_rename(src, dst, *args, **kwargs)  # moves the dummy
    _mirror_rename(src, dst)                       # moves the Blob
    return res

def _patched_replace(src, dst, *args, **kwargs):
    if _is_native_path(src) and _is_native_path(dst):
        RunSync(NativeFSRename(_rel_name(src), _rel_name(dst)))
        return
    res = _orig_replace(src, dst, *args, **kwargs)
    _mirror_rename(src, dst)
    return res

def _patched_remove(path, *args, **kwargs):
    if _is_native_path(path):
        RunSync(NativeFSUnlink(_rel_name(path)))
        return
    res = _orig_remove(path, *args, **kwargs)
    _mirror_remove(path)
    return res

def _patched_exists(path):
    if _is_native_path(path):
        return RunSync(NativeFSGetSize(_rel_name(path))) >= 0
    return _orig_exists(path)

def _patched_isfile(path):
    if _is_native_path(path):
        return RunSync(NativeFSGetSize(_rel_name(path))) >= 0
    return _orig_isfile(path)

def _patched_getsize(path):
    if _is_native_path(path):
        size = RunSync(NativeFSGetSize(_rel_name(path)))
        if size < 0:
            raise FileNotFoundError(path)
        return size
    return _orig_getsize(path)

builtins.open = _patched_open
os.rename = _patched_rename
os.replace = _patched_replace
os.remove = _patched_remove
os.unlink = _patched_unlink = _patched_remove
os.path.exists = _patched_exists
os.path.isfile = _patched_isfile
os.path.getsize = _patched_getsize
os.stat = _patched_stat

ydl_opts = {
    "outtmpl": Destination + "/%(title)s.%(ext)s",
    "merge_output_format": "mp4",
    "format": "bv*[vcodec^=avc1]+ba[acodec^=m4a]/bv*[ext=mp4]+ba[ext=m4a]/b[ext=mp4]/b",
    "verbose": False,
    "noplaylist": True,
    "match_filter": live_filter,
    "external_downloader": "native",
    "hls_prefer_native": True,
    "remote_components": ["ejs:github", "ejs:npm"],
}

with YoutubeDL(ydl_opts) as ydl:
    info = ydl.extract_info(url, download=False)

    for f in info.get("formats", []):
        vcodec = f.get("vcodec")
        acodec = f.get("acodec")
        protocol = f.get("protocol", "")
        fmt_id = str(f.get("format_id", ""))
        size_bytes = f.get("filesize") or f.get("filesize_approx")

        if protocol not in ("https", "http") or fmt_id.endswith("-drc"):
            continue

        if vcodec != "none":
            AddResolution(f.get("resolution"), f.get("ext"), size_bytes, fmt_id)
        elif vcodec == "none" and acodec != "none":
            note = (f.get("format_note") or "").lower()

            if fmt_id.isdigit() or "original" in note:
                AddAudio(f.get("abr"), f.get("ext"), size_bytes, fmt_id)

    selection = await DesiredFormat
    template = await OutputTemplate
    raw_ExtraYTDLPArgs = await ExtraYTDLPArgs
    target_remux = await DesiredRemuxFormat
    audio_flag = await IsAudioMode

    if info.get("title"):
        cleaned_title = re.sub(r"#\S+", "", info["title"])
        cleaned_title = re.sub(r"\s+", " ", cleaned_title).strip()
        info["title"] = cleaned_title or info.get("id") or "video"

    is_ad_channel = not (info.get("channel") or info.get("uploader")) or not (
        info.get("uploader_url") or info.get("channel_url") or info.get("uploader_id")
    )

    if template and isinstance(template, str) and template.strip():
        safe_tmpl = template.strip().replace("/", "_").replace("\\", "_")
        replacements = {
            "{title}": "%(title)s",
            "{creator}": "%(creator,uploader,channel)s",
            "{id}": "%(id)s",
            "{date}": "%(upload_date)s",
            "{resolution}": "%(resolution)s"
        }
        has_ext = "{ext}" in safe_tmpl
        for key, val in replacements.items():
            safe_tmpl = safe_tmpl.replace(key, val)
        if not has_ext:
            safe_tmpl += ".%(ext)s"

        outtmpl_path = Destination + "/" + safe_tmpl
        if isinstance(ydl.params.get("outtmpl"), dict):
            ydl.params["outtmpl"]["default"] = outtmpl_path
        else:
            ydl.params["outtmpl"] = outtmpl_path
    elif is_ad_channel:
        outtmpl_path = Destination + "/random_ads.%(ext)s"
        if isinstance(ydl.params.get("outtmpl"), dict):
            ydl.params["outtmpl"]["default"] = outtmpl_path
        else:
            ydl.params["outtmpl"] = outtmpl_path

    if isinstance(selection, str):
        fmt = selection
        media_type = None
    else:
        sel_dict = selection.to_py() if hasattr(selection, "to_py") else dict(selection)
        fmt = sel_dict.get("format", "")
        media_type = sel_dict.get("mediaType") or sel_dict.get("type")

    is_audio = bool(audio_flag) or (media_type == "audio") or fmt.startswith("worstvideo")

    for stale_key in ("requested_formats", "requested_entries", "format", "format_id", "ext", "url"):
        info.pop(stale_key, None)

    if raw_ExtraYTDLPArgs and isinstance(raw_ExtraYTDLPArgs, str) and raw_ExtraYTDLPArgs.strip():
        blocked_flags = {
            "-f", "--format",
            "-o", "--output",
            "--merge-output-format",
            "--external-downloader",
            "--ffmpeg-location",
            "--paths", "-P",
        }
        protected_keys = {
            "outtmpl", "format", "external_downloader",
            "hls_prefer_native", "match_filter", "paths",
        }
        tokens = shlex.split(raw_ExtraYTDLPArgs.strip())
        safe_tokens = []
        skip_next = False
        for tok in tokens:
            if skip_next:
                skip_next = False
                if not tok.startswith("-"):
                    continue
            flag = tok.split("=", 1)[0]
            if flag in blocked_flags:
                if "=" not in tok:
                    skip_next = True
                continue
            safe_tokens.append(tok)

        if safe_tokens:
            _, _, _, default_parsed_opts = yt_dlp.parse_options([])
            _, _, _, extra_parsed_opts = yt_dlp.parse_options(safe_tokens)
            for key, val in extra_parsed_opts.items():
                if key not in protected_keys and val != default_parsed_opts.get(key):
                    ydl.params[key] = val

    if is_audio:
        SetIsAudio(True)
        ydl.params["keepvideo"] = True
    
    ydl.params["format"] = fmt
    ydl.format_selector = ydl.build_format_selector(fmt)

    video_data = ydl.process_ie_result(info, download=True)
    downloads = video_data.get("requested_downloads") or []
    merged_path = ydl.prepare_filename(video_data)

    if is_audio and len(downloads) >= 2:
        video_path = downloads[0].get("filepath")
        audio_path = downloads[1].get("filepath")

        for temp_path in (merged_path, video_path):
            if temp_path and temp_path != audio_path and os.path.exists(temp_path):
                os.remove(temp_path)

        filepath = audio_path
    else:
        if len(downloads) >= 2:
            for d in downloads:
                raw_path = d.get("filepath")
                if raw_path and raw_path != merged_path and os.path.exists(raw_path):
                    os.remove(raw_path)

        filepath = merged_path
        if not os.path.exists(filepath):
            filepath = os.path.splitext(filepath)[0] + ".mp4"

    if is_audio and target_remux and isinstance(target_remux, str) and filepath and os.path.exists(filepath):
        current_ext = os.path.splitext(filepath)[1].lstrip(".").lower()
        target_ext = target_remux.strip().lower()
        if target_ext and current_ext != target_ext:
            pp = ffmpeg.FFmpegExtractAudioPP(ydl, preferredcodec=target_ext)
            pp_info = dict(video_data)
            pp_info["filepath"] = filepath
            pp_info["ext"] = current_ext
            files_to_delete, updated_info = pp.run(pp_info)
            new_filepath = updated_info.get("filepath")
            if new_filepath and os.path.exists(new_filepath):
                for old_file in files_to_delete:
                    if old_file and old_file != new_filepath and os.path.exists(old_file):
                        os.remove(old_file)
                filepath = new_filepath

    # NEW: if the final file is an ffmpeg output it lives as a Blob, not in Pyodide's FS.
    # JS should use `output_object_url` when it's not None, else read `filepath` from the FS as before.
    output_name = os.path.basename(filepath) if filepath else None
    output_object_url = None
    if output_name and _out_path(filepath) and FFmpegOutputs.has(output_name):
        output_object_url = FFmpegOutputs.url(output_name)