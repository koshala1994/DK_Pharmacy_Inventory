<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Branch;
use App\Models\TransferNote;
use App\Services\TransferService;
use App\Support\CurrentBranch;
use App\Support\Notify;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class TransferController extends Controller
{
    public function index(Request $request)
    {
        $b = CurrentBranch::id();

        $q = TransferNote::where('kind', 'tgn')
            ->with(['fromBranch:id,name,type', 'toBranch:id,name,type'])->withCount('items');

        $dir = $request->query('direction');
        if ($dir === 'outgoing') $q->where('from_branch_id', $b);
        elseif ($dir === 'incoming') $q->where('to_branch_id', $b);
        else $q->where(fn ($w) => $w->where('from_branch_id', $b)->orWhere('to_branch_id', $b));

        if ($s = $request->query('status')) $q->where('status', $s);

        return $q->orderByDesc('id')->paginate(15);
    }

    public function show(TransferNote $transfer)
    {
        $this->scope($transfer);
        return $this->full($transfer);
    }

    // TGN form එකේ destination dropdown: තමන් හැර හැම active location එකක්ම
    public function destinations()
    {
        return Branch::where('is_active', true)
            ->where('id', '!=', CurrentBranch::id())
            ->orderByRaw("type = 'branch' desc")->orderBy('name')
            ->get(['id', 'name', 'code', 'type']);
    }

    public function availableBatches(Request $request)
    {
        return TransferService::availableBatches(CurrentBranch::id(), trim((string) $request->query('q', '')));
    }

    // TGN issue: warehouse stock එකෙන් අඩු වෙනවා (බඩු ගමන් කරමින්)
    public function store(Request $request)
    {
        $fromId = CurrentBranch::id();

        $data = $request->validate([
            'to_branch_id' => ['required', 'integer',
                Rule::exists('branches', 'id')->where('is_active', true), Rule::notIn([$fromId])],
            'notes' => 'nullable|string|max:500',
            'items' => 'required|array|min:1',
            'items.*.batch_id' => 'required|integer|distinct',
            'items.*.qty' => 'required|integer|min:1',
        ]);

        $from = Branch::findOrFail($fromId);
        abort_unless($from->type === 'warehouse', 422, 'TGN issue කරන්න පුළුවන් Warehouse එකකින් විතරයි.');

        $toId = (int) $data['to_branch_id'];

        $tgn = TransferService::issue('tgn', $fromId, $toId, $data['items'], $data['notes'] ?? null, $request->user()->id);

        // ලබන location එකට notification
        $tgn->load('items.product:id,name,strength');
        $summary = $tgn->items->take(3)
            ->map(fn ($i) => "{$i->qty} × {$i->product->name} {$i->product->strength}")->implode(', ');
        if ($tgn->items->count() > 3) $summary .= ' +' . ($tgn->items->count() - 3) . ' more';

        Notify::branch(
            $toId, 'tgn_incoming',
            "TGN {$tgn->tgn_no} from {$from->name}",
            $summary, '/warehouses/tgn', 'inventory.tgn.accept'
        );

        return response()->json($this->full($tgn), 201);
    }

    // ලබන location එකේ කෙනා Accept කළාම විතරයි ඒ location එකේ stock එකතු වෙන්නේ
    public function accept(Request $request, TransferNote $transfer)
    {
        $this->scope($transfer);
        abort_unless(
            (int) $transfer->to_branch_id === CurrentBranch::id(),
            403,
            'මේ TGN එක Accept කරන්න පුළුවන් ලබන location එකට විතරයි. ඒ location එකට මාරු වෙන්න.'
        );

        TransferService::accept($transfer, $request->user()->id);

        $this->notifySender($transfer, 'accepted');

        return $this->full($transfer);
    }

    public function reject(Request $request, TransferNote $transfer)
    {
        $request->validate(['reason' => 'required|string|max:500']);
        $this->scope($transfer);
        abort_unless((int) $transfer->to_branch_id === CurrentBranch::id(), 403, 'Reject කරන්න පුළුවන් ලබන location එකට විතරයි.');

        TransferService::reject($transfer, $request->user()->id, $request->input('reason'));

        $this->notifySender($transfer, 'rejected', $request->input('reason'));

        return $this->full($transfer);
    }

    public function cancel(Request $request, TransferNote $transfer)
    {
        $this->scope($transfer);
        abort_unless((int) $transfer->from_branch_id === CurrentBranch::id(), 403, 'Cancel කරන්න පුළුවන් issue කරපු warehouse එකෙන්.');

        TransferService::cancel($transfer, $request->user()->id);

        $from = Branch::find($transfer->from_branch_id)->name;
        Notify::branch(
            (int) $transfer->to_branch_id, 'tgn_cancelled',
            "{$from} cancelled {$transfer->tgn_no}",
            null, '/warehouses/tgn', 'inventory.tgn.view'
        );

        return $this->full($transfer);
    }

    // Accept / Reject වුණාම Warehouse එකට
    private function notifySender(TransferNote $t, string $verb, ?string $extra = null): void
    {
        $to = Branch::find($t->to_branch_id)->name;

        Notify::branch(
            (int) $t->from_branch_id, 'tgn_' . $verb,
            "{$to} {$verb} {$t->tgn_no}",
            $extra, '/warehouses/tgn', 'inventory.tgn.view'
        );
    }

    // TGN එකක් විතරයි, මේ location එකට අදාළ එකක් විතරයි
    private function scope(TransferNote $t): void
    {
        $b = CurrentBranch::id();
        abort_unless($t->kind === 'tgn', 404);
        abort_unless((int) $t->from_branch_id === $b || (int) $t->to_branch_id === $b, 404);
    }

    private function full(TransferNote $t)
    {
        return $t->fresh()->load([
            'fromBranch:id,name,type',
            'toBranch:id,name,type',
            'items.product:id,code,name,strength,dosage_form',
        ]);
    }
}