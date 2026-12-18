<?php
declare(strict_types=1);
ini_set('display_errors','0');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: private, no-store');
header('X-Content-Type-Options: nosniff');
function respond(array $data,int $code=200):void{
 http_response_code($code);echo json_encode($data);exit;
}
function failAccount(string $msg,int $status=400):void{respond(['error'=>$msg],$status);}
set_exception_handler(static function(Throwable $e){failAccount('Account service unavailable. Please retry.',503);});
$host=strtolower($_SERVER['HTTP_HOST']??'');
if(!in_array($host,['mobtranslate.app','www.mobtranslate.app','frugal-aqua-gaur-56.hostingersite.com'],true))failAccount('Site unavailable',403);
$post=($_SERVER['REQUEST_METHOD']??'')==='POST';
if(!$post&&($_SERVER['REQUEST_METHOD']??'')!=='GET')failAccount('Unsupported method',405);
if($post&&(('https://'.$host)!==($_SERVER['HTTP_ORIGIN']??'')||!str_starts_with(strtolower($_SERVER['CONTENT_TYPE']??''),'application/json')))failAccount('Invalid origin',403);
$root=realpath($_SERVER['DOCUMENT_ROOT']??'');
if(!$root)failAccount('Storage unavailable',503);
$dir=dirname($root).'/.mt-members-v1';
umask(0077);
if((!is_dir($dir)&&!@mkdir($dir,0700)&&!is_dir($dir))||realpath($dir)!==$dir||!is_writable($dir))failAccount('Storage unavailable',503);
ini_set('session.use_strict_mode','1');ini_set('session.use_only_cookies','1');
ini_set('session.gc_maxlifetime','2592000');
session_name('__Host-MTaccess');
session_set_cookie_params(['lifetime'=>2592000,'secure'=>true,'httponly'=>true,'samesite'=>'Lax','path'=>'/']);
if(!session_start())failAccount('Could not start session',503);
if(($_SESSION['expires']??PHP_INT_MAX)<time())unset($_SESSION['uid']);
function state():array{return ['member'=>isset($_SESSION['uid']),'used'=>(int)($_SESSION['character_usage']??0)];}
if(!$post)respond(state());
$d=json_decode(file_get_contents('php://input',false,null,0,2049),true);
if(!is_array($d))failAccount('Invalid request');
$action=$d['action']??'';
if($action==='logout'){
 $_SESSION=['character_usage'=>(int)($_SESSION['character_usage']??0)];session_regenerate_id(true);respond(state());
}
if($action==='reserve'){
 if(isset($_SESSION['uid']))respond(state());
 $n=$d['characters']??null;
 if(!is_int($n)||$n<1||$n>12000)failAccount('Invalid character count');
 $_SESSION['character_usage']=max((int)($_SESSION['character_usage']??0),min(20,(int)($d['used']??0)));
 $pending=0;
 foreach($_SESSION['pending_chars']??[] as $id=>$entry){
  if($entry[1]<time())unset($_SESSION['pending_chars'][$id]);else $pending+=$entry[0];
 }
 if($_SESSION['character_usage']+$pending+$n>20)respond(state()+['blocked'=>true]);
 $id=bin2hex(random_bytes(16));$_SESSION['pending_chars'][$id]=[$n,time()+510];respond(state()+['ticket'=>$id]);
}
if($action==='finish'){
 $id=$d['ticket']??'';
 if(is_string($id)&&isset($_SESSION['pending_chars'][$id])){
  if(($d['success']??false)===true)$_SESSION['character_usage']=min(20,($_SESSION['character_usage']??0)+$_SESSION['pending_chars'][$id][0]);
  unset($_SESSION['pending_chars'][$id]);
 }
 respond(state());
}
if(!in_array($action,['register','login'],true))failAccount('Unknown action');
$email=is_string($d['email']??null)?strtolower(trim($d['email'])):'';
$password=$d['password']??null;
if(strlen($email)>254||!filter_var($email,FILTER_VALIDATE_EMAIL))failAccount('Enter a valid email.');
if(!is_string($password)||strlen($password)<10||strlen($password)>72)failAccount('Use a password between 10 and 72 bytes.');
$id=hash('sha256',$email);
foreach(['ip:'.($_SERVER['REMOTE_ADDR']??''),'account:'.$id] as $key){
 $f=fopen($dir.'/limit-'.hash('sha256',$key),'c+');
 if(!$f||!flock($f,LOCK_EX))failAccount('Try again later',503);
 $rate=json_decode(stream_get_contents($f),true);$window=intdiv(time(),900);
 $tries=($rate[0]??0)===$window?($rate[1]??0)+1:1;
 if($tries>15)failAccount('Too many attempts. Try again in 15 minutes.',429);
 rewind($f);ftruncate($f,0);fwrite($f,json_encode([$window,$tries]));fclose($f);
}
$path=$dir.'/member-'.$id;
if($action==='register'){
 $hash=password_hash($password,PASSWORD_DEFAULT);
 $f=@fopen($path,'x');
 if(!$f)failAccount('Cannot create this account. Try signing in.',409);
 if(fwrite($f,$hash)!==strlen($hash)){fclose($f);@unlink($path);failAccount('Cannot save account.',503);}
 fclose($f);
}else{
 $hash=is_file($path)?file_get_contents($path):'';
 if(!$hash||!password_verify($password,$hash))failAccount('Check your email and password.',401);
}
if(!session_regenerate_id(true))failAccount('Please sign in again.',503);
$_SESSION['uid']=$id;$_SESSION['expires']=time()+2592000;
respond(state());
