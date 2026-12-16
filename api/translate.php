<?php
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, private');
header('X-Content-Type-Options: nosniff');
function reply(int $s,array $d):void{http_response_code($s);echo json_encode($d,JSON_UNESCAPED_UNICODE|JSON_INVALID_UTF8_SUBSTITUTE);exit;}
$root=realpath($_SERVER['DOCUMENT_ROOT']??'');$path=$root?realpath(dirname($root).'/mobtranslate-translation-config.php'):false;
$c=($path&&is_file($path)&&is_readable($path)&&!str_starts_with($path,$root.DIRECTORY_SEPARATOR))?require $path:[];
if(!is_array($c))$c=[];
$providers=[];foreach(['azure','google'] as $p){$v=$c[$p]??[];if(extension_loaded('curl')&&is_array($v)&&($v['enabled']??false)===true&&is_string($v['key']??null)&&strlen($v['key'])>=15&&!preg_match('/[\r\n]/',$v['key'])&&($p==='azure'?($v['f0_only']??false)===true&&is_string($v['region']??null)&&preg_match('/^[a-z0-9-]{1,50}$/D',$v['region']):($v['accept_billing_risk']??false)===true))$providers[]=$p;}
$m=$_SERVER['REQUEST_METHOD']??'';if($m==='GET')reply(200,['available'=>count($providers)>0]);if($m!=='POST')reply(405,['error'=>'POST required']);if(!$providers)reply(503,['error'=>'Not configured']);
$host=strtolower($_SERVER['HTTP_HOST']??'');if(!in_array($host,['mobtranslate.app','www.mobtranslate.app'],true)||($_SERVER['HTTP_ORIGIN']??'')!=='https://'.$host)reply(403,['error'=>'Origin denied']);
$raw=file_get_contents('php://input',false,null,0,16001);if(strlen($raw)>16000)reply(413,['error'=>'Too large']);$d=json_decode($raw,true);$t=$d['text']??null;$a=$d['source']??null;$b=$d['target']??null;
if(!is_string($t)||!is_string($a)||!is_string($b)||!preg_match('/^[a-z]{2,3}(-[A-Za-z0-9]{2,8})?$/D',$a)||!preg_match('/^[a-z]{2,3}(-[A-Za-z0-9]{2,8})?$/D',$b)||trim($t)===''||strlen($t)>2000)reply(400,['error'=>'Invalid input']);
if($a===$b)reply(200,['translation'=>$t]);
function reserve(string $path,string $p,int $n,array $v):bool{
 $limit=min($p==='azure'?1900000:450000,max(0,(int)($v['monthly_bytes']??0)));if(!$limit)return false;
 $file=dirname($path).'/mobtranslate-translation-quota.json';$f=@fopen($file,'c+');if(!$f)return false;if(!flock($f,LOCK_EX)){fclose($f);return false;}@chmod($file,0600);
 $raw=stream_get_contents($f);$data=$raw===''?[]:json_decode($raw,true);if(!is_array($data)){fclose($f);return false;}
 $month=gmdate('Y-m');$minute=intdiv(time(),60);$e=$data[$p]??[];if(!is_array($e)){fclose($f);return false;}
 $count=($e['month']??'')===$month?(int)($e['bytes']??0):0;$req=($e['minute']??-1)===$minute?(int)($e['requests']??0):0;
 if($count<0||$req<0||$count+$n>$limit||$req>=45){fclose($f);return false;}
 $data[$p]=['month'=>$month,'bytes'=>$count+$n,'minute'=>$minute,'requests'=>$req+1];$out=json_encode($data);rewind($f);$ok=ftruncate($f,0)&&fwrite($f,$out)===strlen($out)&&fflush($f);flock($f,LOCK_UN);fclose($f);return $ok;
}
function callApi(string $url,array $h,array $payload):?array{$ch=curl_init($url);curl_setopt_array($ch,[CURLOPT_POST=>true,CURLOPT_POSTFIELDS=>json_encode($payload),CURLOPT_HTTPHEADER=>array_merge(['Content-Type: application/json'],$h),CURLOPT_RETURNTRANSFER=>true,CURLOPT_CONNECTTIMEOUT=>3,CURLOPT_TIMEOUT=>7,CURLOPT_FOLLOWLOCATION=>false]);$body=curl_exec($ch);$status=(int)curl_getinfo($ch,CURLINFO_RESPONSE_CODE);curl_close($ch);if(!is_string($body)||$status!==200||strlen($body)>100000)return null;$d=json_decode($body,true);return is_array($d)?$d:null;}
foreach($providers as $p){$v=$c[$p];if(!reserve($path,$p,strlen($t),$v))continue;if($p==='azure'){$d=callApi('https://api.cognitive.microsofttranslator.com/translate?'.http_build_query(['api-version'=>'3.0','from'=>$a==='sr'?'sr-Latn':$a,'to'=>$b==='sr'?'sr-Latn':$b]),['Ocp-Apim-Subscription-Key: '.$v['key'],'Ocp-Apim-Subscription-Region: '.$v['region']],[['Text'=>$t]]);$out=$d[0]['translations'][0]['text']??null;}else{$d=callApi('https://translation.googleapis.com/language/translate/v2',['X-Goog-Api-Key: '.$v['key']],['q'=>$t,'source'=>$a,'target'=>$b,'format'=>'text']);$out=$d['data']['translations'][0]['translatedText']??null;if(is_string($out))$out=html_entity_decode($out,ENT_QUOTES|ENT_HTML5,'UTF-8');}if(is_string($out)&&trim($out)!=='')reply(200,['translation'=>$out,'provider'=>$p]);}
reply(429,['error'=>'Providers unavailable or capped']);
