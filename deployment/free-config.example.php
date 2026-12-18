<?php
// Copy OUTSIDE public_html as mobtranslate-translation-config.php. Never commit actual credentials.
// Generate hash using php -r 'echo password_hash(trim(fgets(STDIN)), PASSWORD_DEFAULT), PHP_EOL;'
// Only enable LibreTranslate after confirming your own endpoint and zero additional billing.
return [
 // Optional shared MyMemory contact. Fill in only in the private copy.
 // 'mymemory_email'=>'',
 'lara'=>['enabled'=>false,'free_plan_only'=>false,'id'=>'','secret'=>''],
 'cloudflare'=>['enabled'=>false,'free_plan_only'=>false,'account_id'=>'','token'=>''],
 'admin_user'=>'admin',
 'admin_password_hash'=>'',
 'libretranslate'=>['enabled'=>false,'self_hosted_no_billing'=>false,'url'=>'http://127.0.0.1:5000/translate','api_key'=>''],
];
