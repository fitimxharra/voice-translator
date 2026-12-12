<?php
declare(strict_types=1);
require __DIR__.'/../api/engine-lib.php';
function check(bool $ok):void{if(!$ok)throw new RuntimeException('quota regression');}
check(mt_limits([])===['azure'=>2000000,'google'=>500000,'mymemory'=>5000,'vision'=>1000]);
check(mt_limits(['mymemory_limit'=>50000])['mymemory']===5000);
check(mt_limits(['mymemory_email'=>'test@example.com','mymemory_limit'=>50000])['mymemory']===50000);
check(mt_limits(['azure_limit'=>999999999,'google_limit'=>999999999,'vision_limit'=>999999999])===['azure'=>2000000,'google'=>500000,'mymemory'=>5000,'vision'=>1000]);
check(!mt_enabled([], 'azure')&&!mt_enabled([], 'google')&&!mt_enabled([], 'vision'));
check(mt_limits(['azure_limit'=>10,'google_limit'=>20,'mymemory_limit'=>30,'vision_limit'=>40])===['azure'=>10,'google'=>20,'mymemory'=>30,'vision'=>40]);
echo "PASS maximum free limits and provider activation guards\n";
