<?php

namespace App\Services;

use App\Models\ProductBatch;
use App\Models\StockMovement;
use App\Models\TransferNote;
use App\Models\TransferNoteItem;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use App\Models\Product;

class TransferService
{
    private const PREFIX = ['tgn' => 'TGN', 'item' => 'ITR'];

    // මේ location එකේ stock තියෙන, expire නොවුණු හැම batch එකක්ම (TGN / Item transfer form වලට)
    public static function availableBatches(int $branchId, string $q = '')
    {
        return ProductBatch::with('product:id,code,name,strength,dosage_form')
            ->where('branch_id', $branchId)
            ->where('qty_on_hand', '>', 0)
            ->whereDate('expiry_date', '>=', now()->toDateString())
            ->when($q !== '', fn ($b) => $b->whereHas('product', function ($p) use ($q) {
                $p->where('name', 'like', "%$q%")
                  ->orWhere('generic_name', 'like', "%$q%")
                  ->orWhere('code', 'like', "%$q%")
                  ->orWhere('barcode', 'like', "%$q%");
            }))
            ->orderBy(Product::select('name')->whereColumn('products.id', 'product_batches.product_id'))
            ->orderBy('expiry_date')->orderBy('id')
            ->limit(500)->get();
    }

    // Issue: sender ගේ stock එකෙන් අඩු වෙනවා (බඩු ගමන් කරමින්). $items = [['batch_id'=>, 'qty'=>], ...]
    public static function issue(string $kind, int $fromId, int $toId, array $items, ?string $notes, int $userId): TransferNote
    {
        return DB::transaction(function () use ($kind, $fromId, $toId, $items, $notes, $userId) {
            $tgn = TransferNote::create([
                'tgn_no' => 'TMP-' . Str::random(12),
                'kind' => $kind,
                'from_branch_id' => $fromId,
                'to_branch_id' => $toId,
                'status' => 'pending',
                'notes' => $notes,
                'created_by' => $userId,
            ]);

            foreach ($items as $it) {
                $batch = ProductBatch::where('id', $it['batch_id'])->where('branch_id', $fromId)->lockForUpdate()->first();

                abort_if(!$batch, 422, 'Batch එකක් ඔබේ location එකේ නැහැ.');
                abort_if($batch->expiry_date < now()->toDateString(), 422, "Batch {$batch->batch_no} expire වෙලා.");
                abort_if($batch->qty_on_hand < $it['qty'], 422, "Batch {$batch->batch_no} එකේ තියෙන්නේ {$batch->qty_on_hand} යි.");

                $batch->decrement('qty_on_hand', $it['qty']);

                // batch no, expiry, cost, selling price ඔක්කොම යනවා
                TransferNoteItem::create([
                    'transfer_note_id' => $tgn->id,
                    'product_id' => $batch->product_id,
                    'source_batch_id' => $batch->id,
                    'batch_no' => $batch->batch_no,
                    'expiry_date' => $batch->expiry_date,
                    'qty' => $it['qty'],
                    'cost_price' => $batch->cost_price,
                    'selling_price' => $batch->selling_price,
                ]);

                StockMovement::create([
                    'product_id' => $batch->product_id,
                    'batch_id' => $batch->id,
                    'branch_id' => $fromId,
                    'type' => 'transfer_out',
                    'qty' => -$it['qty'],
                    'ref_type' => 'tgn',
                    'ref_id' => $tgn->id,
                    'user_id' => $userId,
                ]);
            }

            $tgn->update(['tgn_no' => self::PREFIX[$kind] . '-' . str_pad($tgn->id, 6, '0', STR_PAD_LEFT)]);

            return $tgn;
        });
    }

    // Receiver Accept කළාම විතරයි ඒ location එකේ stock එකතු වෙන්නේ
    public static function accept(TransferNote $transfer, int $userId): void
    {
        DB::transaction(function () use ($transfer, $userId) {
            $t = TransferNote::with('items')->lockForUpdate()->find($transfer->id);
            abort_unless($t->status === 'pending', 422, "මේ note එක දැනටමත් {$t->status}.");

            foreach ($t->items as $it) {
                $key = [
                    'product_id' => $it->product_id,
                    'branch_id' => $t->to_branch_id,
                    'batch_no' => $it->batch_no,
                    'expiry_date' => $it->expiry_date,
                    'cost_price' => $it->cost_price,
                    'selling_price' => $it->selling_price,
                ];

                $batch = ProductBatch::where($key)->lockForUpdate()->first();
                if ($batch) {
                    $batch->increment('qty_on_hand', $it->qty);
                } else {
                    $batch = ProductBatch::create($key + ['qty_on_hand' => $it->qty]);
                }

                StockMovement::create([
                    'product_id' => $it->product_id,
                    'batch_id' => $batch->id,
                    'branch_id' => $t->to_branch_id,
                    'type' => 'transfer_in',
                    'qty' => $it->qty,
                    'ref_type' => 'tgn',
                    'ref_id' => $t->id,
                    'user_id' => $userId,
                ]);
            }

            $t->update(['status' => 'accepted', 'resolved_by' => $userId, 'resolved_at' => now()]);
        });
    }

    // Reject: stock එක sender ට ආපහු
    public static function reject(TransferNote $transfer, int $userId, string $reason): void
    {
        DB::transaction(function () use ($transfer, $userId, $reason) {
            $t = TransferNote::with('items')->lockForUpdate()->find($transfer->id);
            abort_unless($t->status === 'pending', 422, "මේ note එක දැනටමත් {$t->status}.");
            self::returnToSource($t, $userId, 'rejected', ['reject_reason' => $reason]);
        });
    }

    // Cancel: sender, Accept වෙන්න කලින්
    public static function cancel(TransferNote $transfer, int $userId): void
    {
        DB::transaction(function () use ($transfer, $userId) {
            $t = TransferNote::with('items')->lockForUpdate()->find($transfer->id);
            abort_unless($t->status === 'pending', 422, "මේ note එක දැනටමත් {$t->status}.");
            self::returnToSource($t, $userId, 'cancelled');
        });
    }

    private static function returnToSource(TransferNote $t, int $userId, string $status, array $extra = []): void
    {
        foreach ($t->items as $it) {
            $batch = ProductBatch::lockForUpdate()->find($it->source_batch_id);
            $batch->increment('qty_on_hand', $it->qty);

            StockMovement::create([
                'product_id' => $it->product_id,
                'batch_id' => $batch->id,
                'branch_id' => $t->from_branch_id,
                'type' => 'transfer_return',
                'qty' => $it->qty,
                'ref_type' => 'tgn',
                'ref_id' => $t->id,
                'user_id' => $userId,
            ]);
        }

        $t->update(['status' => $status, 'resolved_by' => $userId, 'resolved_at' => now()] + $extra);
    }
}