<?php
declare(strict_types=1);
require __DIR__.'/engine-lib.php';
header('Content-Type: application/json; charset=utf-8');header('Cache-Control: no-store, private');header('X-Content-Type-Options: nosniff');header('Referrer-Policy: no-referrer');
function mt_reply(int $code,array $data): never {http_response_code($code);echo json_encode($data,JSON_UNESCAPED_UNICODE|JSON_INVALID_UTF8_SUBSTITUTE);exit;}
if(($_SERVER['REQUEST_METHOD']??'')!=='POST')mt_reply(405,['error'=>'POST required']);
try{$c=mt_config();$origin=$_SERVER['HTTP_ORIGIN']??'';if(!in_array($origin,$c['origins']??[],true))mt_reply(403,['error'=>'Origin not allowed']);
if(!str_starts_with(strtolower($_SERVER['CONTENT_TYPE']??''),'application/json'))mt_reply(415,['error'=>'JSON required']);
$max=8500000;if((int)($_SERVER['CONTENT_LENGTH']??0)>$max)mt_reply(413,['error'=>'Too large']);
$raw=file_get_contents('php://input',false,null,0,$max+1);if($raw===false||strlen($raw)>$max)mt_reply(413,['error'=>'Too large']);
$d=json_decode($raw,true);if(!is_array($d))mt_reply(400,['error'=>'Invalid JSON']);$action=$d['action']??'';
if(!mt_visit($c))mt_reply(429,['error'=>'Rate limit']);
if($action==='visit')mt_reply(200,['ok'=>true]);
if($action==='translate'){$t=$d['text']??null;$a=$d['source']??null;$b=$d['target']??null;
if(!is_string($t)||trim($t)===''||strlen($t)>20000||!preg_match('//u',$t)||mt_count($t)>5000||!is_string($a)||!is_string($b)||!preg_match('/^[a-z]{2,3}(?:-[A-Za-z]{2,8})?$/D',$a)||!preg_match('/^[a-z]{2,3}(?:-[A-Za-z]{2,8})?$/D',$b))mt_reply(400,['error'=>'Invalid translation']);
$r=mt_translate($c,$t,$a,$b,($d['cache']??false)===true);if(isset($r['error']))mt_reply(503,$r);mt_visit($c,true,$r['cached'],false);mt_pair($c,$a,$b);mt_reply(200,$r);}
if($action==='vision'){
if(($d['consent']??false)!==true)mt_reply(400,['error'=>'Consent required']);$image=$d['image']??null;if(!is_string($image)||strlen($image)>8000000||!($binary=base64_decode($image,true)))mt_reply(400,['error'=>'Invalid image']);
$info=@getimagesizefromstring($binary);if(!$info||!in_array($info['mime'],['image/jpeg','image/png'],true)||$info[0]*$info[1]>7000000)mt_reply(400,['error'=>'Invalid image size']);unset($binary);
if(!mt_reserve($c,'vision',1))mt_reply(429,['error'=>'Vision disabled or quota exhausted']);
try{$r=mt_http('https://vision.googleapis.com/v1/images:annotate',['requests'=>[['image'=>['content'=>$image],'features'=>[['type'=>'DOCUMENT_TEXT_DETECTION']]]]],['X-Goog-Api-Key: '.$c['google_vision_key']]);$text=$r['responses'][0]['fullTextAnnotation']['text']??'';if(!is_string($text)||trim($text)==='')mt_reply(422,['error'=>'No text']);mt_reply(200,['text'=>$text,'provider'=>'vision']);}catch(Throwable $e){mt_reply(502,['error'=>'Vision unavailable']);}}
mt_reply(400,['error'=>'Unknown action']);
}catch(Throwable $e){mt_reply(503,['error'=>'Engine unavailable or not configured']);}
