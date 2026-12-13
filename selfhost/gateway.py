"""Owner-operated Argos/OPUS gateway. Run behind HTTPS, not a public anonymous service."""
import os, hmac, threading
from functools import lru_cache
from flask import Flask, request, jsonify
app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 32000
KEY = os.environ.get("MT_GATEWAY_KEY", "")
if len(KEY) < 24:
    raise RuntimeError("Set a private MT_GATEWAY_KEY of at least 24 characters")
# Use only models installed and license-reviewed by the owner. No automatic downloads.
OPUS_ROOT = os.environ.get("MT_OPUS_ROOT", "/models/opus")
PAIRS = {"en-sq", "sq-en", "tr-en", "en-de", "de-en", "en-fr", "fr-en"}
LOCK = threading.Lock()

@lru_cache(maxsize=1)
def opus_model(pair):
    from transformers import MarianMTModel, MarianTokenizer
    path = os.path.join(OPUS_ROOT, pair)
    return (MarianTokenizer.from_pretrained(path, local_files_only=True),
            MarianMTModel.from_pretrained(path, local_files_only=True).eval())

def translate_opus(text, pair):
    if pair not in PAIRS:
        raise ValueError("Unsupported direction")
    import torch
    tokenizer, model = opus_model(pair)
    data = tokenizer(text, return_tensors="pt", truncation=False)
    if data["input_ids"].shape[-1] > 512:
        raise ValueError("Input too long")
    with torch.inference_mode():
        output = model.generate(**data, max_new_tokens=512)
    return tokenizer.decode(output[0], skip_special_tokens=True)

def translate_argos(text, source, target):
    from argostranslate import translate
    langs = {lang.code: lang for lang in translate.get_installed_languages()}
    if source not in langs or target not in langs:
        raise ValueError("Unsupported direction")
    model = langs[source].get_translation(langs[target])
    if model is None:
        raise ValueError("Unsupported direction")
    return model.translate(text)

@app.post("/translate")
def translate_request():
    if not hmac.compare_digest(request.headers.get("Authorization", ""), "Bearer " + KEY):
        return jsonify(error="Unauthorized"), 401
    d = request.get_json(silent=True)
    if not isinstance(d, dict):
        return jsonify(error="Invalid JSON"), 400
    q, a, b, e = (d.get(x) for x in ("q", "source", "target", "engine"))
    if not all(isinstance(x, str) for x in (q,a,b,e)) or not q.strip() or len(q.encode("utf-8")) > 500 or len(a)>8 or len(b)>8:
        return jsonify(error="Invalid input"), 400
    if e not in ("argos", "opus"):
        return jsonify(error="Unsupported engine"), 400
    if not LOCK.acquire(blocking=False):
        return jsonify(error="Busy"), 429
    try:
        result = q if a == b else (translate_argos(q,a,b) if e == "argos" else translate_opus(q,a+"-"+b))
        if not isinstance(result,str) or not result.strip():
            raise ValueError("Empty result")
        return jsonify(translatedText=result)
    except (ValueError, FileNotFoundError):
        return jsonify(error="Unsupported or not installed"), 422
    except Exception:
        return jsonify(error="Engine unavailable"), 503
    finally:
        LOCK.release()
