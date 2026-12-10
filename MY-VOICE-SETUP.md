# My Voice AI — private pilot v10.3
This release uses the owner's existing ElevenLabs voice clone. Public users do not have access to the owner's clone or credits. No sample recording/upload or multi-tenant enrolment is included. Standard local voices remain available. ElevenLabs multilingual v2 supports Turkish, English, German and 26 other languages, not Albanian. Albanian source samples may give unpredictable cloning quality; record in a supported language if possible. No live API call was made in development.
## Hostinger setup
1. In ElevenLabs Voices, create your own Instant Voice Clone, following its consent and verification steps. Record about 1–2 minutes of clean speech. Obtain the voice ID. Use a plan supporting IVC and API access.
2. Create a restricted API key allowing text-to-speech with a credit cap. Never put it in GitHub or frontend code. Generate a private activation code (32 random bytes), e.g. PHP CLI: `php -r 'echo bin2hex(random_bytes(32)), PHP_EOL;'`. Calculate its SHA256 locally, e.g. PHP CLI interactively or a password manager; do not include the raw code in shell history. Retain the raw code privately.
3. In Hostinger File Manager create `mobtranslate-voice-config.php` **in the parent directory of this site's document root**, NOT public_html and NOT in the repository. Set restrictive file permissions (0600 if supported and PHP runs as owner). Content:
```php
<?php
return [
 'api_key' => 'YOUR_RESTRICTED_ELEVENLABS_KEY',
 'voice_id' => 'YOUR_VERIFIED_VOICE_ID',
 'access_sha256' => '64_LOWERCASE_HEX_SHA256_OF_PRIVATE_CODE',
 'daily_characters' => 10000
];
```
Use PHP 8.1+ with cURL and mbstring. The parent directory must be writable by the PHP process for the private quota counter. Deploy `api/personal-voice.php` from main through your usual Git deployment. Ensure the Authorization header is forwarded to PHP. Endpoint only permits same-origin HTTPS mobtranslate.app/www.mobtranslate.app, POST with private bearer and explicit consent. No CORS. Do not disable TLS verification. Disable public PHP error display.
4. Settings > My Voice AI: enter the private access code (not the API key), consent and activate. The session is memory-only; re-enter after closing/reloading. Dëgjo and Ndaj use the same generated MP3. Test Turkish first with a non-sensitive sentence. For unsupported languages the standard voice is used. Deactivate to stop sending text to ElevenLabs. To revoke access rotate the code hash and API key as needed; delete the cloned voice in ElevenLabs if desired.
5. Test invalid code, missing config, usage cap, supported and unsupported languages, and audio sharing. An authorized status response confirms configuration is present, not that ElevenLabs accepted the API credentials; test one actual generation. ElevenLabs may retain text/audio according to its plan and privacy terms; do not submit confidential data unless appropriate.
For public multi-user cloning, implement real per-user authentication, individual consent/verification, voice ownership checks, deletion, billing and quotas before enabling public enrolment. This pilot is not that system.
