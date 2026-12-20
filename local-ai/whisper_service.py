"""
Local Whisper speech-to-text microservice (OpenAI-compatible endpoint).

Runs on CPU (int8) by default so it uses 0 MB of GPU VRAM and never competes
with Ollama or the local image generator on 4 GB VRAM laptops.

Endpoints:
  GET  /health                    - Service status
  POST /v1/audio/transcriptions   - Transcribe uploaded audio file
  POST /unload                    - Free Whisper model from RAM
"""

from __future__ import annotations

import gc
import os
import tempfile
import threading
import time
from typing import Optional

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from faster_whisper import WhisperModel

MODEL_SIZE = os.getenv("WHISPER_MODEL", "base")
DEVICE = os.getenv("WHISPER_DEVICE", "cpu")
COMPUTE_TYPE = os.getenv("WHISPER_COMPUTE_TYPE", "int8")
IDLE_UNLOAD_SECONDS = int(os.getenv("WHISPER_IDLE_UNLOAD_SECONDS", "300"))

app = FastAPI(title="Local WhatsApp Whisper STT Service", version="1.0.0")


class WhisperManager:
    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._model: Optional[WhisperModel] = None
        self._last_used = 0.0
        self._stop_event = threading.Event()
        self._watchdog = threading.Thread(target=self._idle_loop, daemon=True)
        self._watchdog.start()

    @property
    def is_loaded(self) -> bool:
        return self._model is not None

    def _load_locked(self) -> WhisperModel:
        if self._model is None:
            self._model = WhisperModel(
                MODEL_SIZE,
                device=DEVICE,
                compute_type=COMPUTE_TYPE,
            )
        return self._model

    def unload(self) -> bool:
        with self._lock:
            if self._model is None:
                return False
            self._model = None
            gc.collect()
            return True

    def _idle_loop(self) -> None:
        if IDLE_UNLOAD_SECONDS <= 0:
            return
        while not self._stop_event.wait(30):
            if (
                self._model is not None
                and self._last_used > 0
                and (time.monotonic() - self._last_used) >= IDLE_UNLOAD_SECONDS
            ):
                self.unload()

    def transcribe(self, audio_path: str, language: Optional[str] = None) -> dict:
        with self._lock:
            model = self._load_locked()
            self._last_used = time.monotonic()
            segments, info = model.transcribe(
                audio_path,
                language=language or None,
                vad_filter=True,
            )
            text = " ".join(seg.text.strip() for seg in segments if seg.text.strip())
            self._last_used = time.monotonic()
            return {
                "text": text.strip(),
                "language": info.language,
            }


manager = WhisperManager()


@app.get("/health")
def health():
    return {
        "status": "ok",
        "model": MODEL_SIZE,
        "device": DEVICE,
        "compute_type": COMPUTE_TYPE,
        "loaded": manager.is_loaded,
    }


@app.post("/v1/audio/transcriptions")
async def transcribe(
    file: UploadFile = File(...),
    model: Optional[str] = Form(default=None),
    language: Optional[str] = Form(default=None),
    response_format: Optional[str] = Form(default="json"),
):
    del model, response_format
    suffix = os.path.splitext(file.filename or "audio.webm")[1] or ".webm"
    tmp_path = None

    try:
        content = await file.read()
        if not content:
            raise HTTPException(status_code=400, detail="Uploaded audio file is empty")

        with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
            tmp.write(content)
            tmp_path = tmp.name

        return manager.transcribe(tmp_path, language=language)
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc
    finally:
        if tmp_path and os.path.exists(tmp_path):
            try:
                os.remove(tmp_path)
            except OSError:
                pass


@app.post("/unload")
def unload():
    return {"status": "ok", "unloaded": manager.unload()}


if __name__ == "__main__":
    import uvicorn

    port = int(os.getenv("WHISPER_SERVICE_PORT", "8001"))
    uvicorn.run("whisper_service:app", host="127.0.0.1", port=port, reload=False)
