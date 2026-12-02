<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Models\ProductBatch;
use App\Support\CurrentBranch;
use Illuminate\Http\Request;

class PosController extends Controller
{
    // (fallback) server-side search
    public function products(Request $request)
    {
        $branch = CurrentBranch::id();
        $s = trim((string) $request->query('q', ''));

        $valid = fn ($b) => $b->where('branch_id', $branch)
            ->where('qty_on_hand', '>', 0)
            ->whereDate('expiry_date', '>=', now()->toDateString());

        $q = Product::where('is_active', true)->whereHas('batches', $valid);

        if ($s !== '') {
            $q->where(function ($w) use ($s) {
                $w->where('name', 'like', "%$s%")
                  ->orWhere('generic_name', 'like', "%$s%")
                  ->orWhere('barcode', 'like', "%$s%")
                  ->orWhere('code', 'like', "%$s%");
            });
        }

        return $q->with(['batches' => fn ($b) => $valid($b)->orderBy('expiry_date')->orderBy('id')])
            ->orderBy('name')->limit(20)->get()
            ->map(fn ($p) => $this->shape($p, $p->batches));
    }

    // මේ location එකේ stock තියෙන හැම product එකක්ම batches එක්ක (browser memory එකට)
    public function catalog()
    {
        $branch = CurrentBranch::id();

        $batches = $this->inStock($branch)
            ->orderBy('expiry_date')->orderBy('id')
            ->get(['id', 'product_id', 'batch_no', 'expiry_date', 'selling_price', 'qty_on_hand'])
            ->groupBy('product_id');

        $products = $batches->keys()->chunk(5000)->flatMap(
            fn ($ids) => Product::where('is_active', true)->whereIn('id', $ids)
                ->get(['id', 'code', 'name', 'generic_name', 'strength', 'dosage_form', 'barcode', 'requires_prescription'])
        );

        return [
            'version' => $this->version($branch),
            'products' => $products->map(fn ($p) => $this->shape($p, $batches[$p->id]))->values(),
        ];
    }

    // සැහැල්ලු check එකක්: catalog එක අලුත් වෙලාද කියලා
    public function catalogVersion()
    {
        return ['version' => $this->version(CurrentBranch::id())];
    }

    private function inStock(int $branch)
    {
        return ProductBatch::where('branch_id', $branch)
            ->where('qty_on_hand', '>', 0)
            ->whereDate('expiry_date', '>=', now()->toDateString());
    }

    // qty වෙනස්වීම් වලට නෙවෙයි, batch එකතු/හිස් වීම, product වෙනස්කම්, දවස මාරුවීම වලට
    private function version(int $branch): string
    {
        $b = $this->inStock($branch)->selectRaw('count(*) as c, coalesce(max(id), 0) as i')->first();
        $p = Product::max('updated_at');

        return md5(json_encode([$b->c, $b->i, (string) $p, now()->toDateString()]));
    }

    private function shape($p, $batches): array
    {
        return [
            'id' => $p->id,
            'code' => $p->code,
            'name' => $p->name,
            'generic_name' => $p->generic_name,
            'strength' => $p->strength,
            'dosage_form' => $p->dosage_form,
            'barcode' => $p->barcode,
            'requires_prescription' => (bool) $p->requires_prescription,
            'batches' => collect($batches)->map(fn ($b) => [
                'id' => $b->id,
                'batch_no' => $b->batch_no,
                'expiry_date' => $b->expiry_date,
                'selling_price' => $b->selling_price,
                'qty_on_hand' => $b->qty_on_hand,
            ])->values(),
        ];
    }
}