<?php
declare(strict_types=1);
// Single-host quota ledger. No provider request without a durably saved reservation.
function mt_config(): array {
    $root=realpath($_SERVER['DOCUMENT_ROOT']??'');
    if(!$root) throw new RuntimeException('Server configuration missing');
    // Staging only: anonymous free MyMemory with persistent quota ledger.
    // Paid providers remain disabled; existing private configuration is never replaced.
    $configPath=dirname($root).'/mobtranslate-engine-config.php';
    if(!file_exists($configPath)&&($_SERVER['HTTP_HOST']??'')==='frugal-aqua-gaur-56.hostingersite.com'){
        $private=dirname($root).'/.mobtranslate-private';
        if(!is_dir($private)&&!@mkdir($private,0700)&&!is_dir($private))throw new RuntimeException('Private storage unavailable');
        $privateReal=realpath($private);
        if(!$privateReal||$privateReal===$root||str_starts_with($privateReal,$root.'/')||!is_writable($privateReal))throw new RuntimeException('Private storage unavailable');
        $lock=fopen($privateReal.'/setup.lock','c');
        if(!$lock||!flock($lock,LOCK_EX))throw new RuntimeException('Setup lock unavailable');
        $tmp=null;
        try{
            clearstatcache(true,$configPath);
            if(!file_exists($configPath)){
                if(file_exists($privateReal.'/initialized')||file_exists($privateReal.'/ledger.json'))throw new RuntimeException('Restore private configuration');
                $initial=['secret'=>bin2hex(random_bytes(32)),'data_dir'=>$privateReal,'origins'=>['https://frugal-aqua-gaur-56.hostingersite.com'],'mymemory_allowed'=>true,'mymemory_limit'=>50000,'requests_per_minute'=>15,'cache_allowed_providers'=>[]];
                $tmp=tempnam(dirname($root),'.mt-config-');if(!$tmp)throw new RuntimeException('Setup unavailable');
                chmod($tmp,0600);$contents="<?php\nreturn ".var_export($initial,true).";\n";
                if(file_put_contents($tmp,$contents,LOCK_EX)!==strlen($contents)||!rename($tmp,$configPath))throw new RuntimeException('Setup unavailable');
                $tmp=null;
            }
        }finally{if($tmp&&is_file($tmp))@unlink($tmp);flock($lock,LOCK_UN);fclose($lock);}
    }
    $file=realpath($configPath);
    if(!$file || str_starts_with($file,$root.'/')) throw new RuntimeException('Engine not configured');
    $c=require $file;
    if(!is_array($c)||strlen((string)($c['secret']??''))<32) throw new RuntimeException('Engine not configured');
    $dir=realpath((string)($c['data_dir']??''));
    if(!$dir||$dir===$root||str_starts_with($dir,$root.'/')||!is_writable($dir)) throw new RuntimeException('Private storage not configured');
    // Upgrade the previous staging bootstrap's 4500-byte cap without resetting usage.
    // mt_limits still clamps anonymous requests to 5000; the 50000 tier needs a valid contact email.
    if(($_SERVER['HTTP_HOST']??'')==='frugal-aqua-gaur-56.hostingersite.com'
        &&($c['origins']??[])===['https://frugal-aqua-gaur-56.hostingersite.com']
        &&($c['mymemory_allowed']??false)===true
        &&($c['mymemory_limit']??null)===4500
        &&$dir===realpath(dirname($root).'/.mobtranslate-private')){
        $c['mymemory_limit']=50000;
    }
    $c['data_dir']=$dir;return $c;
}
function mt_limits(array $c): array {
    $mm=filter_var($c['mymemory_email']??'',FILTER_VALIDATE_EMAIL)?50000:5000;
    return ['azure'=>max(0,min(2000000,(int)($c['azure_limit']??2000000))), 'google'=>max(0,min(500000,(int)($c['google_limit']??500000))), 'mymemory'=>max(0,min($mm,(int)($c['mymemory_limit']??$mm))), 'vision'=>max(0,min(1000,(int)($c['vision_limit']??1000)))];
}
function mt_enabled(array $c,string $p): bool {
    return match($p){'azure'=>!empty($c['azure_key'])&&($c['azure_f0_confirmed']??false)===true,'google'=>!empty($c['google_translate_key'])&&($c['google_credit_confirmed']??false)===true&&($c['google_credit_exclusive']??false)===true,'vision'=>!empty($c['google_vision_key'])&&($c['vision_free_confirmed']??false)===true,'mymemory'=>($c['mymemory_allowed']??false)===true,default=>false};
}
function mt_tx(array $c, callable $fn): mixed {
    $dir=$c['data_dir'];$lock=fopen($dir.'/ledger.lock','c');
    if(!$lock||!flock($lock,LOCK_EX)) throw new RuntimeException('Quota storage unavailable');
    $tmp=null;
    try {
        $path=$dir.'/ledger.json';
        // An absent ledger is only acceptable before first installation. A sentinel prevents silent resets.
        if(is_file($path)) { $s=json_decode((string)file_get_contents($path),true,512,JSON_THROW_ON_ERROR); if(!is_array($s)||($s['schema']??null)!==1||!isset($s['usage'],$s['daily'],$s['cache'],$s['rate'])) throw new RuntimeException('Invalid ledger'); }
        else {if(is_file($dir.'/initialized')) throw new RuntimeException('Ledger missing; restore backup');$s=['schema'=>1,'usage'=>[],'daily'=>[],'cache'=>[],'rate'=>[]];}
        $now=time();$day=gmdate('Y-m-d',$now);$month=gmdate('Y-m',$now);
        foreach($s['usage'] as $k=>$v) if(substr($k,0,7)<gmdate('Y-m',$now-70*86400)) unset($s['usage'][$k]);
        foreach($s['daily'] as $k=>$v) if($k<gmdate('Y-m-d',$now-40*86400)) unset($s['daily'][$k]);
        foreach($s['cache'] as $k=>$v) if(($v['expires']??0)<=$now) unset($s['cache'][$k]);
        foreach($s['rate'] as $k=>$v) if(($v['minute']??0)<intdiv($now,60)-1) unset($s['rate'][$k]);
        $out=$fn($s);
        $tmp=tempnam($dir,'mt-');if(!$tmp)throw new RuntimeException('Storage unavailable');chmod($tmp,0600);
        $json=json_encode($s,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR);$fp=fopen($tmp,'wb');if(!$fp)throw new RuntimeException('Storage unavailable');
        $ok=fwrite($fp,$json)===strlen($json)&&fflush($fp)&&(!function_exists('fsync')||fsync($fp));fclose($fp);
        if(!$ok||!rename($tmp,$path))throw new RuntimeException('Storage unavailable');$tmp=null;
        if(!is_file($dir.'/initialized')&&file_put_contents($dir.'/initialized','1',LOCK_EX)!==1)throw new RuntimeException('Storage unavailable');
        return $out;
    } finally {if($tmp&&is_file($tmp))unlink($tmp);flock($lock,LOCK_UN);fclose($lock);}
}
function mt_period(string $p): string {if(in_array($p,['google','vision'],true))return (new DateTimeImmutable('now',new DateTimeZone('America/Los_Angeles')))->format('Y-m').':'.$p;return gmdate($p==='mymemory'?'Y-m-d':'Y-m').':'.$p;}
function mt_reserve(array $c,string $p,int $n): bool {
    if($n<1||!mt_enabled($c,$p))return false;$lim=mt_limits($c)[$p];
    return mt_tx($c,function(array &$s)use($p,$n,$lim){$k=mt_period($p);$used=(int)($s['usage'][$k]??0);if($used<0||$used+$n>$lim)return false;$s['usage'][$k]=$used+$n;return true;});
}
function mt_count(string $text): int { $n=preg_match_all('/./us',$text);if($n===false)throw new InvalidArgumentException('Invalid UTF-8');return $n; }
function mt_visit(array $c,bool $translation=false,bool $hit=false,bool $rate=true): bool {
    $day=gmdate('Y-m-d');$minute=intdiv(time(),60);$id=hash_hmac('sha256',$day.'|'.($_SERVER['REMOTE_ADDR']??'unknown'),$c['secret']);
    $visitor=$_COOKIE['mt_visit']??'';if(!is_string($visitor)||!preg_match('/^[a-f0-9]{32}$/D',$visitor)){$visitor=bin2hex(random_bytes(16));$_COOKIE['mt_visit']=$visitor;if(PHP_SAPI!=='cli')setcookie('mt_visit',$visitor,['expires'=>time()+86400,'path'=>'/','secure'=>true,'httponly'=>true,'samesite'=>'Strict']);}
    $vid=hash_hmac('sha256',$day.'|'.$visitor,$c['secret']);
    return mt_tx($c,function(array &$s)use($day,$minute,$id,$vid,$translation,$hit,$rate,$c){
        if($rate){$r=$s['rate'][$id]??[];$n=($r['minute']??-1)===$minute?(int)$r['n']:0;if($n>=max(1,min(120,(int)($c['requests_per_minute']??30))))return false;$s['rate'][$id]=['minute'=>$minute,'n'=>$n+1];}
        $d=$s['daily'][$day]??['visitors'=>[],'requests'=>0,'translations'=>0,'cache_hits'=>0,'pairs'=>[]];
        if(count($d['visitors'])<50000)$d['visitors'][$vid]=1;
        if($rate)$d['requests']++;if($translation)$d['translations']++;if($hit)$d['cache_hits']++;$s['daily'][$day]=$d;return true;
    });
}
function mt_pair(array $c,string $a,string $b): void {mt_tx($c,function(array &$s)use($a,$b){$d=gmdate('Y-m-d');if(isset($s['daily'][$d])){$k=$a.' → '.$b;$s['daily'][$d]['pairs'][$k]=1+(int)($s['daily'][$d]['pairs'][$k]??0);}});}
function mt_cache_key(array $c,string $p,string $a,string $b,string $text): string {return hash_hmac('sha256',json_encode([$p,$a,$b,$text],JSON_THROW_ON_ERROR),$c['secret']);}
function mt_cache_allowed(array $c,string $p): bool {return in_array($p,$c['cache_allowed_providers']??[],true)&&function_exists('sodium_crypto_secretbox');}
function mt_cache_get(array $c,string $p,string $key): ?string {
    if(!mt_cache_allowed($c,$p))return null;
    return mt_tx($c,function(array &$s)use($c,$key){$v=$s['cache'][$key]??null;if(!$v)return null;$raw=base64_decode($v['value'],true);if(!$raw||strlen($raw)<40)return null;$t=sodium_crypto_secretbox_open(substr($raw,24),substr($raw,0,24),hash('sha256',$c['secret'].'|cache',true));return is_string($t)?$t:null;});
}
function mt_cache_put(array $c,string $p,string $key,string $value): void {
    if(!mt_cache_allowed($c,$p))return;$nonce=random_bytes(24);$enc=base64_encode($nonce.sodium_crypto_secretbox($value,$nonce,hash('sha256',$c['secret'].'|cache',true)));
    mt_tx($c,function(array &$s)use($c,$key,$enc){if(count($s['cache'])>=1000)array_shift($s['cache']);$s['cache'][$key]=['value'=>$enc,'expires'=>time()+max(60,min(86400,(int)($c['cache_ttl']??3600)))];});
}
function mt_http(string $url,?array $payload,array $headers=[]): array {
    if(!function_exists('curl_init'))throw new RuntimeException('PHP cURL required');
    $ch=curl_init($url);$body='';$headers[]='Accept: application/json';
    $opts=[CURLOPT_HTTPHEADER=>$headers,CURLOPT_CONNECTTIMEOUT=>3,CURLOPT_TIMEOUT=>5,CURLOPT_FOLLOWLOCATION=>false,CURLOPT_SSL_VERIFYPEER=>true,CURLOPT_SSL_VERIFYHOST=>2,CURLOPT_WRITEFUNCTION=>static function($ch,$chunk)use(&$body){if(strlen($body)+strlen($chunk)>4000000)return 0;$body.=$chunk;return strlen($chunk);}];
    if($payload!==null){$opts[CURLOPT_POST]=true;$opts[CURLOPT_POSTFIELDS]=json_encode($payload,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR);$opts[CURLOPT_HTTPHEADER][]='Content-Type: application/json';}
    curl_setopt_array($ch,$opts);$ok=curl_exec($ch);$code=curl_getinfo($ch,CURLINFO_RESPONSE_CODE);curl_close($ch);
    if(!$ok||$code!==200)throw new RuntimeException('Provider unavailable');$data=json_decode($body,true,512,JSON_THROW_ON_ERROR);if(!is_array($data))throw new RuntimeException('Invalid provider response');return $data;
}
function mt_lang(string $p,string $lang): string { $maps=['azure'=>['zh'=>'zh-Hans','zh-TW'=>'zh-Hant','tl'=>'fil','no'=>'nb','sr'=>'sr-Cyrl','ku'=>'ku'],'google'=>['zh'=>'zh-CN','zh-TW'=>'zh-TW','fil'=>'tl'],'mymemory'=>[]];return $maps[$p][$lang]??$lang; }
function mt_translate_provider(array $c,string $p,string $text,string $a,string $b): string {
    $a=mt_lang($p,$a);$b=mt_lang($p,$b);
    if($p==='azure'){$h=['Ocp-Apim-Subscription-Key: '.$c['azure_key']];if(!empty($c['azure_region']))$h[]='Ocp-Apim-Subscription-Region: '.$c['azure_region'];$d=mt_http('https://api.cognitive.microsofttranslator.com/translate?'.http_build_query(['api-version'=>'3.0','from'=>$a,'to'=>$b,'textType'=>'plain']),[['Text'=>$text]],$h);$v=$d[0]['translations'][0]['text']??'';}
    elseif($p==='google'){$d=mt_http('https://translation.googleapis.com/language/translate/v2',['q'=>$text,'source'=>$a,'target'=>$b,'format'=>'text','model'=>'nmt'],['X-Goog-Api-Key: '.$c['google_translate_key']]);$v=html_entity_decode((string)($d['data']['translations'][0]['translatedText']??''),ENT_QUOTES|ENT_HTML5,'UTF-8');}
    else {$q=['q'=>$text,'langpair'=>$a.'|'.$b,'mt'=>1];if(filter_var($c['mymemory_email']??'',FILTER_VALIDATE_EMAIL))$q['de']=$c['mymemory_email'];$d=mt_http('https://api.mymemory.translated.net/get?'.http_build_query($q),null);if((int)($d['responseStatus']??0)!==200||!empty($d['quotaFinished']))throw new RuntimeException('MyMemory unavailable');$v=html_entity_decode((string)($d['responseData']['translatedText']??''),ENT_QUOTES|ENT_HTML5,'UTF-8');}
    if(!is_string($v)||trim($v)==='')throw new RuntimeException('Empty response');return $v;
}

/* Trusted, owner-operated HTTPS endpoints only; never accept a URL from a client.
 * An explicit enabled flag and a secret are required. No public community endpoints.
 */
function mt_selfhost_config(array $c,string $p): ?array {
    $v=$c['selfhost'][$p]??null;
    if(!is_array($v)||($v['enabled']??false)!==true||!is_string($v['url']??null)||!is_string($v['key']??null)||strlen($v['key'])<24)return null;
    $u=parse_url($v['url']);if(!$u||($u['scheme']??'')!=='https'||empty($u['host'])||isset($u['user'])||isset($u['pass'])||isset($u['query'])||isset($u['fragment'])||filter_var($u['host'],FILTER_VALIDATE_IP))return null;
    if(!is_array($v['pairs']??null))return null;
    return $v;
}
function mt_selfhost_translate(array $c,string $p,string $text,string $a,string $b): ?string {
    $v=mt_selfhost_config($c,$p);if(!$v||!in_array($a.'-'.$b,$v['pairs'],true))return null;
    $body=['q'=>$text,'source'=>$a,'target'=>$b,'format'=>'text'];
    $headers=[];
    if($p==='libretranslate')$body['api_key']=$v['key'];
    else {$body['engine']=$p;$headers[]='Authorization: Bearer '.$v['key'];}
    $r=mt_http(rtrim($v['url'],'/').'/translate',$body,$headers);
    $t=$r['translatedText']??null;
    return is_string($t)&&trim($t)!==''?$t:null;
}

function mt_translate(array $c,string $text,string $a,string $b,bool $allowCache=false,?callable $transport=null): array {
    if($a===$b)return ['text'=>$text,'provider'=>'identity','cached'=>false];$transport??='mt_translate_provider';
    // Keep cloud quota ledger unchanged. Self-hosting has compute costs but no per-character API fees.
    // Never use external self-hosted endpoints during injected-transport unit tests.
    if($transport==='mt_translate_provider'){
        foreach(['libretranslate','argos','opus'] as $p){
            if(!mt_selfhost_config($c,$p))continue;
            try{$v=mt_selfhost_translate($c,$p,$text,$a,$b);if($v!==null)return ['text'=>$v,'provider'=>$p,'cached'=>false];}catch(Throwable $e){continue;}
        }
    }
    foreach(['azure','google','mymemory'] as $p){if(!mt_enabled($c,$p)||($p==='mymemory'&&strlen($text)>500))continue;
        $key=mt_cache_key($c,$p,$a,$b,$text);if($allowCache&&($hit=mt_cache_get($c,$p,$key))!==null)return ['text'=>$hit,'provider'=>$p,'cached'=>true];
        // Azure conservative UTF-16 count; Google Unicode codepoints; MyMemory bytes (conservative).
        $n=$p==='mymemory'?strlen($text):mt_count($text)+($p==='azure'?(preg_match_all('/[\x{10000}-\x{10FFFF}]/u',$text)?:0):0);
        if(!mt_reserve($c,$p,$n))continue;
        try{$v=$transport($c,$p,$text,$a,$b);if(!is_string($v)||trim($v)==='')continue;}catch(Throwable $e){continue;}
        if($allowCache)mt_cache_put($c,$p,$key,$v);return ['text'=>$v,'provider'=>$p,'cached'=>false];
    }return ['error'=>'quota_or_unavailable'];
}
function mt_stats(array $c): array {return mt_tx($c,function(array &$s)use($c){$providers=[];foreach(mt_limits($c) as $p=>$limit){$used=(int)($s['usage'][mt_period($p)]??0);$providers[$p]=['enabled'=>mt_enabled($c,$p),'limit'=>$limit,'reserved'=>$used,'remaining'=>max(0,$limit-$used),'period'=>$p==='mymemory'?'day':'month'];}$days=[];foreach($s['daily'] as $k=>$d){$d['visitors']=count($d['visitors']);$days[$k]=$d;}ksort($days);return ['providers'=>$providers,'days'=>$days,'cache_entries'=>count($s['cache']),'utc'=>gmdate('c')];});}
