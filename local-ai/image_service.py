"""
Local image and sticker generation microservice tailored for low-VRAM GPUs (4 GB+).

Endpoints:
  GET  /health   - Service status and model configuration
  POST /generate - Generate a PNG image or sticker and return base64
  POST /unload   - Immediately free model weights from GPU/RAM
"""

from __future__ import annotations

import base64
import gc
import io
import os
import random
import threading
import time
from typing import Literal, Optional

import torch
from diffusers import AutoPipelineForText2Image
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

MODEL_ID = os.getenv("IMAGE_MODEL_ID", "stabilityai/sd-turbo")
DEFAULT_STEPS = int(os.getenv("IMAGE_DEFAULT_STEPS", "4"))
MAX_SIZE = int(os.getenv("IMAGE_MAX_SIZE", "512"))
IDLE_UNLOAD_SECONDS = int(os.getenv("IMAGE_IDLE_UNLOAD_SECONDS", "180"))


def _resolve_default_guidance(model_id: str) -> float:
    env_val = os.getenv("IMAGE_GUIDANCE_SCALE")
    if env_val is not None:
        return float(env_val)
    lower = model_id.lower()
    if "turbo" in lower:
        return 0.0
    if "lcm" in lower:
        return 1.5
    return 7.0


DEFAULT_GUIDANCE = _resolve_default_guidance(MODEL_ID)

app = FastAPI(title="Local WhatsApp AI Image Service", version="1.0.0")


class GenerateRequest(BaseModel):
    prompt: str = Field(..., min_length=1, max_length=600)
    mode: Literal["image", "sticker"] = "image"
    width: int = Field(default=512, ge=256, le=1024)
    height: int = Field(default=512, ge=256, le=1024)
    steps: Optional[int] = Field(default=None, ge=1, le=50)
    guidance_scale: Optional[float] = Field(default=None, ge=0.0, le=20.0)
    seed: Optional[int] = None


class PipelineManager:
    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._pipeline = None
        self._device = "cuda" if torch.cuda.is_available() else "cpu"
        self._dtype = torch.float16 if self._device == "cuda" else torch.float32
        self._last_used = 0.0
        self._stop_event = threading.Event()
        self._watchdog = threading.Thread(target=self._idle_loop, daemon=True)
        self._watchdog.start()

    @property
    def is_loaded(self) -> bool:
        return self._pipeline is not None

    @property
    def device(self) -> str:
        return self._device

    def _load_locked(self):
        if self._pipeline is not None:
            return self._pipeline

        kwargs = {"torch_dtype": self._dtype}
        if self._dtype == torch.float16:
            kwargs["variant"] = "fp16"

        try:
            pipe = AutoPipelineForText2Image.from_pretrained(MODEL_ID, **kwargs)
        except Exception:
            # Retry without fp16 variant tag for repos that only publish default weights
            kwargs.pop("variant", None)
            pipe = AutoPipelineForText2Image.from_pretrained(MODEL_ID, **kwargs)

        if self._device == "cuda":
            pipe = pipe.to("cuda")
            if hasattr(pipe, "enable_attention_slicing"):
                pipe.enable_attention_slicing()
            if hasattr(pipe, "enable_vae_slicing"):
                pipe.enable_vae_slicing()
        else:
            pipe = pipe.to("cpu")

        if hasattr(pipe, "set_progress_bar_config"):
            pipe.set_progress_bar_config(disable=True)

        self._pipeline = pipe
        return pipe

    def unload(self) -> bool:
        with self._lock:
            if self._pipeline is None:
                return False
            self._pipeline = None
            gc.collect()
            if torch.cuda.is_available():
                torch.cuda.empty_cache()
            return True

    def _idle_loop(self) -> None:
        if IDLE_UNLOAD_SECONDS <= 0:
            return
        while not self._stop_event.wait(30):
            if (
                self._pipeline is not None
                and self._last_used > 0
                and (time.monotonic() - self._last_used) >= IDLE_UNLOAD_SECONDS
            ):
                self.unload()

    def generate(self, req: GenerateRequest) -> dict:
        width = min(req.width, MAX_SIZE)
        height = min(req.height, MAX_SIZE)
        # Diffusion UNets require dimensions divisible by 8
        width = max(256, (width // 8) * 8)
        height = max(256, (height // 8) * 8)
        steps = req.steps if req.steps is not None else DEFAULT_STEPS
        guidance = req.guidance_scale if req.guidance_scale is not None else DEFAULT_GUIDANCE
        seed = req.seed if req.seed is not None else random.randint(100000, 999999)

        with self._lock:
            pipe = self._load_locked()
            self._last_used = time.monotonic()

            generator = torch.Generator(device=self._device).manual_seed(seed)
            result = pipe(
                prompt=req.prompt,
                num_inference_steps=steps,
                guidance_scale=guidance,
                width=width,
                height=height,
                generator=generator,
            )
            image = result.images[0]
            self._last_used = time.monotonic()

            if self._device == "cuda":
                torch.cuda.empty_cache()

        buf = io.BytesIO()
        image.save(buf, format="PNG")
        encoded = base64.b64encode(buf.getvalue()).decode("ascii")

        return {
            "image_base64": encoded,
            "model": MODEL_ID,
            "mode": req.mode,
            "width": width,
            "height": height,
            "steps": steps,
            "seed": seed,
            "device": self._device,
        }


manager = PipelineManager()


@app.get("/health")
def health():
    return {
        "status": "ok",
        "model": MODEL_ID,
        "device": manager.device,
        "loaded": manager.is_loaded,
        "max_size": MAX_SIZE,
        "default_steps": DEFAULT_STEPS,
    }


@app.post("/generate")
def generate(req: GenerateRequest):
    try:
        return manager.generate(req)
    except torch.cuda.OutOfMemoryError as exc:
        manager.unload()
        raise HTTPException(
            status_code=503,
            detail="GPU out of memory. Close other GPU apps or lower IMAGE_MAX_SIZE.",
        ) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@app.post("/unload")
def unload():
    freed = manager.unload()
    return {"status": "ok", "unloaded": freed}


if __name__ == "__main__":
    import uvicorn

    port = int(os.getenv("IMAGE_SERVICE_PORT", "8000"))
    uvicorn.run("image_service:app", host="127.0.0.1", port=port, reload=False)
