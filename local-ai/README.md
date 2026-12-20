# Local AI Services (Zero Cloud API Keys)

This folder provides the two local Python microservices that pair with **Ollama**:

| Service | Port | Purpose | Hardware profile (RTX 3050 4 GB) |
| :--- | :--- | :--- | :--- |
| **Ollama** (already installed) | `11434` | Chat, summarize, translate, smart replies, rewrite, intent routing, vision | `qwen2.5:1.5b` (~1 GB VRAM) + `moondream` (auto-unloads after 1 min) |
| `image_service.py` | `8000` | `/imagine` & `/sticker` generation | `stabilityai/sd-turbo` FP16 (~2–2.5 GB VRAM, auto-unloads after 3 min idle) |
| `whisper_service.py` | `8001` | Voice note transcription | `faster-whisper` `base` on **CPU `int8`** (0 MB VRAM) |

## Setup (one time)

```powershell
cd local-ai
python -m venv .venv
.\.venv\Scripts\Activate.ps1

# Install CUDA PyTorch first for your NVIDIA RTX 3050
pip install torch --index-url https://download.pytorch.org/whl/cu124
pip install -r requirements.txt
```

Pull the optional local vision model for Ollama image analysis:

```powershell
ollama pull moondream
```

## Run

Image service only (saves RAM):

```powershell
.\local-ai\start-local-ai.ps1
```

Image service + local Whisper voice transcription:

```powershell
.\local-ai\start-local-ai.ps1 -WithWhisper
```

Use **DreamShaper 8 LCM** instead of `sd-turbo`:

```powershell
.\local-ai\start-local-ai.ps1 -ModelId "Lykon/dreamshaper-8-lcm"
```
