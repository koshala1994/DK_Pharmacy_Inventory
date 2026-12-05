<?php

namespace App\Services;

use App\Models\Product;
use App\Models\ProductBatch;

class PrescriptionMatcher
{
    // AI කියවපු හැම item එකකටම, ඔයාගේ products වලින් candidates (stock / batches එක්ක)
    public static function match(array $items, int $branchId): array
    {
        $today = now()->toDateString();
        $out = [];

        foreach ($items as $it) {
            $name = trim((string) ($it['name'] ?? ''));
            $scored = [];

            if ($name !== '') {
                $first = preg_split('/[\s\-\/(),]+/u', mb_strtolower($name), -1, PREG_SPLIT_NO_EMPTY)[0] ?? $name;

                $prods = Product::where('is_active', true)
                    ->where(fn ($w) => $w->where('name', 'like', "%$first%")->orWhere('generic_name', 'like', "%$first%"))
                    ->limit(40)->get();

                foreach ($prods as $p) {
                    $scored[] = ['p' => $p, 'score' => self::score($p, $it, $name)];
                }
            }

            usort($scored, fn ($a, $b) => $b['score'] <=> $a['score']);
            $top = array_slice($scored, 0, 4);

            $ids = array_map(fn ($s) => $s['p']->id, $top);
            $batches = $ids
                ? ProductBatch::whereIn('product_id', $ids)->where('branch_id', $branchId)
                    ->where('qty_on_hand', '>', 0)->whereDate('expiry_date', '>=', $today)
                    ->orderBy('expiry_date')->orderBy('id')
                    ->get(['id', 'product_id', 'batch_no', 'expiry_date', 'selling_price', 'qty_on_hand'])
                    ->groupBy('product_id')
                : collect();

            $cands = array_map(function ($s) use ($batches) {
                $p = $s['p'];
                $bs = $batches->get($p->id, collect());

                return [
                    'id' => $p->id,
                    'name' => $p->name,
                    'strength' => $p->strength,
                    'dosage_form' => $p->dosage_form,
                    'requires_prescription' => (bool) $p->requires_prescription,
                    'score' => $s['score'],
                    'stock_qty' => (int) $bs->sum('qty_on_hand'),
                    'batches' => $bs->map(fn ($b) => [
                        'id' => $b->id,
                        'batch_no' => $b->batch_no,
                        'expiry_date' => $b->expiry_date,
                        'selling_price' => $b->selling_price,
                        'qty_on_hand' => $b->qty_on_hand,
                    ])->values()->all(),
                ];
            }, $top);

            // සමාන score වලදී stock තියෙන එක කලින්
            usort($cands, fn ($a, $b) => [$b['score'], $b['stock_qty'] > 0 ? 1 : 0] <=> [$a['score'], $a['stock_qty'] > 0 ? 1 : 0]);

            $out[] = $it + [
                'candidates' => $cands,
                'suggested_id' => (($cands[0]['score'] ?? 0) >= 3) ? $cands[0]['id'] : null,   // අඩු match එකක් auto තෝරන්නේ නැහැ
            ];
        }

        return $out;
    }

    private static function score(Product $p, array $it, string $name): int
    {
        $n = mb_strtolower($name);
        $pn = mb_strtolower($p->name);
        $pg = mb_strtolower((string) $p->generic_name);

        $s = 1;
        if ($pn === $n || ($pg !== '' && $pg === $n)) {
            $s = 5;
        } elseif (str_contains($pn, $n) || str_contains($n, $pn)
            || ($pg !== '' && (str_contains($pg, $n) || str_contains($n, $pg)))) {
            $s = 3;
        }

        $str = self::norm($it['strength'] ?? '');
        if ($str !== '' && self::norm((string) $p->strength) === $str) $s += 3;

        $form = mb_strtolower((string) ($it['form'] ?? ''));
        if ($form !== '' && $p->dosage_form
            && mb_substr(mb_strtolower($p->dosage_form), 0, 3) === mb_substr($form, 0, 3)) $s += 1;

        return $s;
    }

    private static function norm(?string $s): string
    {
        return preg_replace('/\s+/', '', mb_strtolower((string) $s));
    }
}