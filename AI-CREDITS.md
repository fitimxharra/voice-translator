# Optional AI credits for MobTranslate

This extension is off by default. Chat subscriptions do not supply a shared API quota. Only use dedicated API accounts whose provider billing settings prevent all paid usage, with no auto recharge, postpaid spending, or automatic paid fallback. If this cannot be confirmed, leave the entry disabled. A request cap does not measure tokens or guarantee free usage.

On the hosting server put mobtranslate-ai.php one directory above DOCUMENT_ROOT, outside public_html. Use private environment variables or a secure secret store. Keep all keys out of this repository, the app and chat. This example intentionally enables nothing.

```php
<?php
return [
 'openai'=>['enabled'=>false,'no_paid_usage'=>false,'key'=>getenv('MT_OPENAI_KEY'),'model'=>getenv('MT_OPENAI_MODEL'),'expires'=>0,'request_cap'=>0],
 'claude'=>['enabled'=>false,'no_paid_usage'=>false,'key'=>getenv('MT_CLAUDE_KEY'),'model'=>getenv('MT_CLAUDE_MODEL'),'expires'=>0,'request_cap'=>0],
 'grok'=>['enabled'=>false,'no_paid_usage'=>false,'key'=>getenv('MT_GROK_KEY'),'model'=>getenv('MT_GROK_MODEL'),'expires'=>0,'request_cap'=>0],
];
```

Select models eligible for each actual credit grant. The OpenAI and Grok models must support Responses with store disabled. Claude uses Messages. For each eligible provider set expires to an integer Unix time before grant expiry and request_cap to a positive integer count of attempts for the entire grant, including failures. Budget conservatively for up to 6000 UTF-8 input bytes plus instructions and up to 2048 output tokens per call. Correction and translation are separate calls. One submission may involve multiple segments or providers.

For a new grant initialize a private PHP-writable file named mobtranslate-grant-openai.json, mobtranslate-grant-claude.json or mobtranslate-grant-grok.json next to the config with {"used":0}. Restrict permissions to the hosting account. Do not overwrite an existing ledger. Confirm billing safeguards before setting both flags true. Usage persists across deployments and only a reviewed new grant warrants a new ledger. Disable a provider by setting enabled to false. Missing or unreadable ledgers prevent requests.

GET /api/ai-credits.php lists configured provider names only, not verified balances. Visitors must opt in under Settings in online mode. A changed provider list requires renewed consent. Local matches and cached results can avoid remote calls. The gateway attempts OpenAI, Claude and Grok in order until a usable response arrives. If none is available, the existing correction and translation system continues. No text is written to the usage ledgers. Review each provider's data terms and update the site's privacy notice before enabling.
