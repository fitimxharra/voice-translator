# v10.22 free engines

Browser OPUS: Settings > OPUS-MT > choose a direction > Download / Load. Five vetted model IDs, one active model per tab. Model downloads and device storage may be substantial. Models cached by the browser may be evicted. No text is sent to the model CDN for inference. No Albanian browser model claimed.

Model attribution: Helsinki-NLP OPUS-MT; ONNX exports by Xenova. See model cards https://huggingface.co/Xenova/opus-mt-tr-en and corresponding en-de, de-en, en-fr, fr-en cards; preserve licenses and notices. Verify model weights and revision before production.

## Self-hosted engines (not running on PHP hosting)
LibreTranslate uses Argos, AGPL-3.0. Use an owner-operated HTTPS instance, configure API keys, character/request limits, and comply with upstream licenses; no public free endpoints. See https://docs.libretranslate.com/guides/installation/ and https://docs.libretranslate.com/guides/manage_api_keys/.

For separate Argos/OPUS: copy gateway.py and requirements.txt to a separate trusted Python host. Install reviewed pinned dependencies in a virtual environment; install reviewed Argos packages via its package manager; place reviewed Helsinki-NLP Marian models in /models/opus/<pair> (en-sq, sq-en, tr-en, en-de, de-en, en-fr, fr-en). Models are NOT downloaded by the gateway. Check individual model license, quality and resource requirements; only configure tested directions. Run with private environment MT_GATEWAY_KEY (>=24 random characters), behind TLS reverse proxy, firewall and rate limits: gunicorn --workers 1 --threads 2 --timeout 60 --bind 127.0.0.1:8080 gateway:app. The existing PHP HTTP timeout is 5 seconds; prewarm and benchmark before enabling; timeouts fall through to other providers. A server may have operating costs; no paid server purchased.

In private mobtranslate-engine-config.php outside public_html add a selfhost array (keep existing secret, origins, and ledger). Example only, do not commit real credentials:

```php
'selfhost' => [
  'libretranslate'=>['enabled'=>false,'url'=>'https://YOUR-LIBRE-HOST','key'=>'YOUR_PRIVATE_KEY','pairs'=>['en-de','de-en']],
  'argos'=>['enabled'=>false,'url'=>'https://YOUR-GATEWAY','key'=>'YOUR_PRIVATE_KEY','pairs'=>['en-de']],
  'opus'=>['enabled'=>false,'url'=>'https://YOUR-GATEWAY','key'=>'YOUR_PRIVATE_KEY','pairs'=>['en-sq','sq-en','tr-en']],
],
```

Only enable after deployment, license check, privacy review and live tests. No model requests are routed to inactive engines. MyMemory remains subject to its existing daily ledger. No change to Google/Azure activation rules. NLLB research CLI is deliberately isolated; CC-BY-NC-4.0, not for production or commercial use: https://huggingface.co/facebook/nllb-200-distilled-600M. Do not expose as an API or enable for the public app.

## v10.23: M2M100 multilingual option
Original model: https://huggingface.co/facebook/m2m100_418M (MIT); ONNX conversion: https://huggingface.co/Xenova/m2m100_418M. Source and target use M2M100 language codes. The opt-in browser download is large; use Wi-Fi and sufficient device memory. No automatic downloads or remote inference. Browser support and quality must be tested before production. NLLB remains isolated.
