<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Branch;
use App\Models\Product;
use App\Models\ProductBatch;
use App\Models\StockRequest;
use App\Models\StockRequestItem;
use App\Services\TransferService;
use App\Support\CurrentBranch;
use App\Support\Notify;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class StockRequestController extends Controller
{
    // ---------- request form helpers ----------

    // Request කරන්න පුළුවන් අනිත් Showrooms විතරයි
    public function locations()
    {
        return Branch::where('type', 'branch')->where('is_active', true)
            ->where('id', '!=', CurrentBranch::id())
            ->orderBy('name')->get(['id', 'name', 'code', 'type']);
    }

    public function products(Request $request)
    {
        $s = trim((string) $request->query('q', ''));
        if ($s === '') return [];

        return Product::where('is_active', true)
            ->where(fn ($w) => $w->where('name', 'like', "%$s%")
                ->orWhere('generic_name', 'like', "%$s%")
                ->orWhere('code', 'like', "%$s%")
                ->orWhere('barcode', 'like', "%$s%"))
            ->orderBy('name')->limit(10)
            ->get(['id', 'code', 'name', 'strength', 'dosage_form']);
    }

    // අනිත් Showrooms වල මේ product එකේ තියෙන stock (expire නොවුණු)
    public function availability(Request $request)
    {
        $request->validate(['product_id' => 'required|integer|exists:products,id']);

        return ProductBatch::join('branches', 'branches.id', '=', 'product_batches.branch_id')
            ->where('product_batches.product_id', $request->query('product_id'))
            ->where('product_batches.qty_on_hand', '>', 0)
            ->whereDate('product_batches.expiry_date', '>=', now()->toDateString())
            ->where('branches.is_active', true)
            ->where('branches.type', 'branch')
            ->where('branches.id', '!=', CurrentBranch::id())
            ->groupBy('branches.id', 'branches.name', 'branches.type')
            ->selectRaw('branches.id as branch_id, branches.name, branches.type, sum(product_batches.qty_on_hand) as qty')
            ->orderByDesc('qty')->get();
    }

    // ---------- list / show ----------

    public function index(Request $request)
    {
        $b = CurrentBranch::id();

        $q = StockRequest::with(['fromBranch:id,name', 'toBranch:id,name', 'transferNote:id,tgn_no,status'])
            ->withCount('items');

        $dir = $request->query('direction');
        if ($dir === 'outgoing') $q->where('from_branch_id', $b);
        elseif ($dir === 'incoming') $q->where('to_branch_id', $b);
        else $q->where(fn ($w) => $w->where('from_branch_id', $b)->orWhere('to_branch_id', $b));

        if ($s = $request->query('status')) $q->where('status', $s);

        $page = $q->orderByDesc('id')->paginate(15);
        $page->getCollection()->transform(fn ($r) => $this->present($r));

        return $page;
    }

    public function show(StockRequest $stockRequest)
    {
        $b = CurrentBranch::id();
        abort_unless(in_array($b, [(int) $stockRequest->from_branch_id, (int) $stockRequest->to_branch_id]), 404);
        return $this->full($stockRequest, $b);
    }

    // ---------- create ----------

    public function store(Request $request)
    {
        $here = CurrentBranch::id();

        abort_unless(
            Branch::find($here)->type === 'branch',
            422,
            'Stock request කරන්න පුළුවන් Showroom එකකින් විතරයි. Warehouse එකෙන් Showrooms වලට stock යන්නේ TGN එකෙන්.'
        );

        $data = $request->validate([
            'to_branch_id' => ['required', 'integer',
                Rule::exists('branches', 'id')->where('type', 'branch')->where('is_active', true),
                Rule::notIn([$here])],
            'notes' => 'nullable|string|max:500',
            'items' => 'required|array|min:1',
            'items.*.product_id' => 'required|integer|distinct|exists:products,id',
            'items.*.qty' => 'required|integer|min:1|max:100000',
        ]);

        $userId = $request->user()->id;

        $req = DB::transaction(function () use ($data, $here, $userId) {
            $req = StockRequest::create([
                'request_no' => 'TMP-' . Str::random(12),
                'from_branch_id' => $here,
                'to_branch_id' => $data['to_branch_id'],
                'status' => 'pending',
                'notes' => $data['notes'] ?? null,
                'requested_by' => $userId,
            ]);

            foreach ($data['items'] as $it) {
                StockRequestItem::create([
                    'stock_request_id' => $req->id,
                    'product_id' => $it['product_id'],
                    'qty_requested' => $it['qty'],
                ]);
            }

            $req->update(['request_no' => 'REQ-' . str_pad($req->id, 6, '0', STR_PAD_LEFT)]);
            return $req;
        });

        // Notification: stock තියෙන Showroom එකට
        $req->load('items.product:id,name,strength');
        $summary = $req->items->take(3)
            ->map(fn ($i) => "{$i->qty_requested} × {$i->product->name} {$i->product->strength}")->implode(', ');
        if ($req->items->count() > 3) $summary .= ' +' . ($req->items->count() - 3) . ' more';

        Notify::branch(
            (int) $data['to_branch_id'], 'stock_request',
            "Stock request {$req->request_no} from " . Branch::find($here)->name,
            $summary, '/requests', 'inventory.request.handle'
        );

        return response()->json($this->full($req, $here), 201);
    }

    // ---------- respond ----------

    // Accept & Send: තමන්ගේ batches වලින් qty තෝරලා Item Transfer එකක් requester ට
    public function fulfil(Request $request, StockRequest $stockRequest)
    {
        $here = CurrentBranch::id();
        abort_unless((int) $stockRequest->to_branch_id === $here, 403, 'මේ request එකට respond කරන්න පුළුවන් request එක ලැබුණු location එකට විතරයි.');
        abort_unless(Branch::find($here)->type === 'branch', 422, 'මේ request එකට Warehouse එකෙන් respond කරන්න බැහැ. Warehouse එකෙන් යන්නේ TGN එකෙන්.');

        $data = $request->validate([
            'notes' => 'nullable|string|max:500',
            'items' => 'required|array|min:1',
            'items.*.batch_id' => 'required|integer|distinct',
            'items.*.qty' => 'required|integer|min:1',
        ]);

        $userId = $request->user()->id;

        [$r, $tgn] = DB::transaction(function () use ($stockRequest, $data, $here, $userId) {
            $r = StockRequest::with('items')->lockForUpdate()->find($stockRequest->id);
            abort_unless($r->status === 'pending', 422, "මේ request එක දැනටමත් {$r->status}.");

            $requested = $r->items->pluck('qty_requested', 'product_id');

            // එක product එකට යවන මුළු qty එක request කරපු qty එකට වඩා වැඩි නොවෙන්න
            $batches = ProductBatch::whereIn('id', collect($data['items'])->pluck('batch_id'))
                ->where('branch_id', $here)->get()->keyBy('id');
            $sent = [];
            foreach ($data['items'] as $it) {
                $b = $batches[$it['batch_id']] ?? null;
                abort_if(!$b, 422, 'Batch එකක් ඔබේ location එකේ නැහැ.');
                abort_unless(isset($requested[$b->product_id]), 422, 'Request එකේ නැති product එකක් යවන්න බැහැ.');

                $sent[$b->product_id] = ($sent[$b->product_id] ?? 0) + $it['qty'];
                abort_if($sent[$b->product_id] > $requested[$b->product_id], 422, 'Request කරපු qty එකට වඩා යවන්න බැහැ.');
            }

            // stock අඩු කිරීම, expiry / qty check, ITR number: TransferService එකෙන්
            $tgn = TransferService::issue(
                'item', $here, (int) $r->from_branch_id, $data['items'],
                trim("Stock request {$r->request_no}. " . ($data['notes'] ?? '')), $userId
            );

            foreach ($r->items as $ri) {
                $ri->update(['qty_sent' => $sent[$ri->product_id] ?? 0]);
            }

            $r->update([
                'status' => 'sent',
                'transfer_note_id' => $tgn->id,
                'resolved_by' => $userId,
                'resolved_at' => now(),
            ]);

            return [$r, $tgn->fresh()];
        });

        Notify::branch(
            (int) $r->from_branch_id, 'stock_request_sent',
            Branch::find($here)->name . " sent stock for {$r->request_no}",
            "{$tgn->tgn_no} ලැබුණාම Inventory → Item Transfers (Incoming) එකෙන් Accept කරන්න.",
            '/item-transfers', 'inventory.itemtransfer.accept'
        );

        return $this->full($stockRequest, $here);
    }

    public function reject(Request $request, StockRequest $stockRequest)
    {
        $request->validate(['reason' => 'required|string|max:500']);
        $here = CurrentBranch::id();
        abort_unless((int) $stockRequest->to_branch_id === $here, 403, 'Reject කරන්න පුළුවන් request එක ලැබුණු location එකට විතරයි.');

        $this->closePending($stockRequest, 'rejected', $request->user()->id, $request->input('reason'));

        Notify::branch(
            (int) $stockRequest->from_branch_id, 'stock_request_rejected',
            Branch::find($here)->name . " rejected {$stockRequest->request_no}",
            $request->input('reason'), '/requests', 'inventory.request.view'
        );

        return $this->full($stockRequest, $here);
    }

    public function cancel(Request $request, StockRequest $stockRequest)
    {
        $here = CurrentBranch::id();
        abort_unless((int) $stockRequest->from_branch_id === $here, 403, 'Cancel කරන්න පුළුවන් request කරපු location එකට විතරයි.');

        $this->closePending($stockRequest, 'cancelled', $request->user()->id);

        Notify::branch(
            (int) $stockRequest->to_branch_id, 'stock_request_cancelled',
            Branch::find($here)->name . " cancelled {$stockRequest->request_no}",
            null, '/requests', 'inventory.request.handle'
        );

        return $this->full($stockRequest, $here);
    }

    // ---------- helpers ----------

    private function closePending(StockRequest $stockRequest, string $status, int $userId, ?string $reason = null): void
    {
        DB::transaction(function () use ($stockRequest, $status, $userId, $reason) {
            $r = StockRequest::lockForUpdate()->find($stockRequest->id);
            abort_unless($r->status === 'pending', 422, "මේ request එක දැනටමත් {$r->status}.");
            $r->update([
                'status' => $status, 'reject_reason' => $reason,
                'resolved_by' => $userId, 'resolved_at' => now(),
            ]);
        });
    }

    // sent request එකක් item transfer එකේ තත්ත්වය අනුව: completed / returned / cancelled
    private function displayStatus(StockRequest $r): string
    {
        if ($r->status === 'sent' && $r->transferNote) {
            return match ($r->transferNote->status) {
                'accepted' => 'completed',
                'rejected' => 'returned',
                'cancelled' => 'cancelled',
                default => 'sent',
            };
        }
        return $r->status;
    }

    private function present(StockRequest $r): array
    {
        return $r->toArray() + ['display_status' => $this->displayStatus($r)];
    }

    private function full(StockRequest $r, int $b): array
    {
        $r = $r->fresh()->load([
            'fromBranch:id,name', 'toBranch:id,name', 'transferNote:id,tgn_no,status',
            'items.product:id,code,name,strength,dosage_form',
        ]);

        // respond කරන්න ඕන location එකට, තමන්ගේ stock එකේ batches (FEFO)
        $forTarget = $r->status === 'pending' && (int) $r->to_branch_id === $b;
        $today = now()->toDateString();

        $items = $r->items->map(function ($it) use ($forTarget, $b, $today) {
            $row = $it->toArray();
            if ($forTarget) {
                $row['batches'] = ProductBatch::where('branch_id', $b)
                    ->where('product_id', $it->product_id)
                    ->where('qty_on_hand', '>', 0)
                    ->whereDate('expiry_date', '>=', $today)
                    ->orderBy('expiry_date')->orderBy('id')
                    ->get(['id', 'batch_no', 'expiry_date', 'selling_price', 'qty_on_hand']);
            }
            return $row;
        });

        $out = $this->present($r);
        $out['items'] = $items;
        return $out;
    }
}