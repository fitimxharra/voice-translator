<?php
declare(strict_types=1);
// Private single-owner ElevenLabs pilot. No public API keys, arbitrary voices or anonymous synthesis.
header('Cache-Control: no-store, private');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: no-referrer');
function reply(int $status, string $message, array $extra = []): void {
    http_response_code($status); header('Content-Type: application/json; charset=utf-8');
    echo json_encode(array_merge(['message'=>$message], $extra)); exit;
}
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') reply(405, 'POST required');
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
$host = strtolower($_SERVER['HTTP_HOST'] ?? '');
if ($origin !== 'https://mobtranslate.app' && $origin !== 'https://www.mobtranslate.app') reply(403, 'Origin not allowed');
if ($origin !== 'https://' . $host) reply(403, 'Same origin required');
if ((int)($_SERVER['CONTENT_LENGTH'] ?? 0) > 20000) reply(413, 'Request too large');
if (!extension_loaded('curl') || !extension_loaded('mbstring')) reply(503,'Server extensions missing');
$root = realpath($_SERVER['DOCUMENT_ROOT'] ?? '');
if (!$root) reply(503,'Not configured');
$path = realpath(dirname($root) . '/mobtranslate-voice-config.php');
if (!$path || !is_file($path) || !is_readable($path) || str_starts_with($path, $root . DIRECTORY_SEPARATOR)) reply(503,'My Voice AI not configured');
$config = require $path;
if (!is_array($config)) reply(503,'Not configured');
$key = $config['api_key'] ?? ''; $voice = $config['voice_id'] ?? ''; $hash = $config['access_sha256'] ?? '';
if (!is_string($key) || strlen($key)<20 || preg_match('/[\r\n]/',$key) || !is_string($voice) || !preg_match('/^[A-Za-z0-9_-]{10,80}$/D',$voice) || !is_string($hash) || !preg_match('/^[a-f0-9]{64}$/D',$hash)) reply(503,'My Voice AI not configured');
$auth = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';
if (!preg_match('/^Bearer ([A-Za-z0-9_-]{32,128})$/D', $auth, $m) || !hash_equals($hash,hash('sha256',$m[1]))) reply(401,'Invalid private access code');
$raw = file_get_contents('php://input',false,null,0,20001);
if ($raw===false || strlen($raw)>20000) reply(413,'Request too large');
$data=json_decode($raw,true);
if (!is_array($data)) reply(400,'Invalid request');
$languages=explode(' ','en ja zh de hi fr ko pt it es id nl tr fil pl sv bg ro ar cs el fi hr ms sk da ta uk ru');
if (($data['action'] ?? '') === 'status') reply(200,'Private voice configured',['languages'=>$languages]);
if (($data['action'] ?? '') !== 'speak' || ($data['consent'] ?? false) !== true) reply(400,'Consent and speech action required');
$text=$data['text'] ?? ''; $lang=$data['language'] ?? '';
if (!is_string($text) || !mb_check_encoding($text,'UTF-8') || trim($text)==='' || mb_strlen($text,'UTF-8')>4000 || !is_string($lang) || !in_array($lang,$languages,true)) reply(400,'Unsupported language or text length');
// Shared quota covers all devices and sessions. Fail closed if the private counter cannot be written.
$limit=max(1,min(100000,(int)($config['daily_characters']??10000))); $chars=mb_strlen($text,'UTF-8');
$quota=dirname($path).'/mobtranslate-voice-quota.json';
$fp=@fopen($quota,'c+');
if (!$fp || !flock($fp,LOCK_EX)) {if($fp)fclose($fp);reply(503,'Quota storage unavailable');}
@chmod($quota,0600);
$contents=stream_get_contents($fp);$old=json_decode($contents?:'{}',true);
if ($contents!=='' && (!is_array($old) || !isset($old['date'],$old['chars'],$old['minute'],$old['requests']))) {flock($fp,LOCK_UN);fclose($fp);reply(503,'Quota storage invalid');}
$today=gmdate('Y-m-d');$minute=intdiv(time(),60);
$used=(($old['date']??'')===$today)?max(0,(int)$old['chars']):0;
$requests=(($old['minute']??-1)===$minute)?max(0,(int)$old['requests']):0;
if ($used+$chars>$limit || $requests>=6) {flock($fp,LOCK_UN);fclose($fp);reply(429,'Voice usage limit reached');}
$next=json_encode(['date'=>$today,'chars'=>$used+$chars,'minute'=>$minute,'requests'=>$requests+1]);
rewind($fp);$ok=ftruncate($fp,0)&&fwrite($fp,$next)===strlen($next)&&fflush($fp);flock($fp,LOCK_UN);fclose($fp);
if (!$ok) reply(503,'Quota storage unavailable');
$payload=json_encode(['text'=>$text,'model_id'=>'eleven_multilingual_v2'],JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR);
$ch=curl_init('https://api.elevenlabs.io/v1/text-to-speech/'.rawurlencode($voice).'?output_format=mp3_44100_128');
$audio='';$max=12*1024*1024;
curl_setopt_array($ch,[CURLOPT_POST=>true,CURLOPT_POSTFIELDS=>$payload,CURLOPT_HTTPHEADER=>['xi-api-key: '.$key,'Content-Type: application/json','Accept: audio/mpeg'],CURLOPT_CONNECTTIMEOUT=>10,CURLOPT_TIMEOUT=>90,CURLOPT_FOLLOWLOCATION=>false,CURLOPT_WRITEFUNCTION=>static function($ch,$chunk)use(&$audio,$max){if(strlen($audio)+strlen($chunk)>$max)return 0;$audio.=$chunk;return strlen($chunk);}]);
$ok=curl_exec($ch);$code=(int)curl_getinfo($ch,CURLINFO_RESPONSE_CODE);$type=(string)curl_getinfo($ch,CURLINFO_CONTENT_TYPE);curl_close($ch);
if (!$ok || $code!==200 || !str_starts_with(strtolower($type),'audio/') || strlen($audio)<128) reply($code===429?429:502,'ElevenLabs could not generate audio. Check configuration, voice verification and credits.');
header('Content-Type: audio/mpeg');header('Content-Length: '.strlen($audio));echo $audio;
