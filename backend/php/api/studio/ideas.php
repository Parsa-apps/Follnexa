<?php
declare(strict_types=1);

require_once __DIR__ . '/../_shared.php';
applyCors();
enforceHttps();
requireMethod('POST');

$user = requireUser();
$body = jsonBody();
$niche = requireString($body, 'niche', 2, 80);
$audience = requireString($body, 'audience', 2, 80);
$goal = requireString($body, 'goal', 2, 80);
$platform = requireString($body, 'platform', 2, 40);
$tone = requireString($body, 'tone', 2, 40);
$locale = requireString($body, 'locale', 2, 8);

$isFa = str_starts_with(strtolower($locale), 'fa');
$formats = $isFa
    ? ['ویدیوی کوتاه', 'پست متنی', 'اسلاید کاروسل']
    : ['short video', 'text post', 'carousel'];

$hooks = $isFa
    ? [' سه اشتباه رایج در {niche} را اصلاح کنید', 'روشی ساده برای {goal} بدون اتلاف زمان', 'آنچه {audience} درباره {niche} نمیدانند']
    : ['3 common {niche} mistakes and how to fix them', 'A simple way to reach {goal} without wasted time', 'What {audience} rarely hears about {niche}'];

$ctas = $isFa
    ? ['نظر شما چیست؟ تجربهتان را به اشتراک بگذارید.', 'برای دیدن نکات بیشتر دنبال کنید.', 'این نکته را ذخیره کنید.']
    : ['Share your experience in the comments.', 'Follow for more practical tips.', 'Save this for later.'];

$ideas = [];
for ($i = 0; $i < 3; $i++) {
    $format = $formats[$i % count($formats)];
    $hook = str_replace(
        ['{niche}', '{audience}', '{goal}'],
        [$niche, $audience, $goal],
        $hooks[$i % count($hooks)]
    );
    $title = $isFa
        ? $niche . ' — ایده ' . ($i + 1) . ' (' . $platform . ')'
        : $niche . ' — idea ' . ($i + 1) . ' (' . $platform . ')';
    $outline = $isFa
        ? [
            'مشکل: ' . $audience . ' با ' . $niche . ' چه چالشی دارد؟',
            'راهکار: گام عملی نخست برای ' . $goal,
            'نتیجه: چگونه پیشرفت را اندازه بگیریم؟',
            'فراخوان: ' . $ctas[$i % count($ctas)],
        ]
        : [
            'Problem: what ' . $audience . ' struggles with in ' . $niche,
            'Solution: one practical step toward ' . $goal,
            'Result: how to measure progress',
            'Closing: ' . $ctas[$i % count($ctas)],
        ];
    $hashtagWords = preg_split('/\s+/u', $niche) ?: [$niche];
    $tag = mb_substr($hashtagWords[0], 0, 24);
    $ideas[] = [
        'title'    => $title,
        'hook'     => ltrim($hook),
        'format'   => $format . ' · ' . $tone,
        'outline'  => $outline,
        'cta'      => $ctas[$i % count($ctas)],
        'hashtags' => ['#' . preg_replace('/[^\p{L}\p{N}]/u', '', $tag), '#' . preg_replace('/[^\p{L}\p{N}]/u', '', mb_substr($goal, 0, 24))],
    ];
}

writeAudit((string) $user['id'], 'studio.ideas', 'user', (string) $user['id'], ['platform' => $platform, 'locale' => $locale]);
apiOk(['ideas' => $ideas, 'generatedAt' => nowIso()]);
