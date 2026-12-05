<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Prescription;
use App\Models\ProductBatch;
use App\Services\PrescriptionMatcher;
use App\Services\PrescriptionReader;
use App\Support\CurrentBranch;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class PrescriptionController extends Controller
{
    public function index(Request $request)
    {
        $q = Prescription::with(['uploader:id,name', 'verifier:id,name', 'sale:id,invoice_no'])
            ->where('branch_id', CurrentBranch::id());

        $s = $request->query('status');
        if ($s === 'open') $q->whereIn('status', ['scanned', 'failed']);   // verify කරන්න ඉතිරි ඒවා
        elseif ($s) $q->where('status', $s);

        $page = $q->orderByDesc('id')->paginate(15);
        $page->getCollection()->each(fn ($m) => $m->makeHidden(['ai_result', 'verified_items']));

        return $page;
    }

    // Image upload + AI කියවීම
    public function scan(Request $request)
    {
        $request->validate(['image' => 'required|file|mimes:jpg,jpeg,png,webp|max:4096']);
        set_time_limit(150);

        $branch = CurrentBranch::id();
        $file = $request->file('image');
        $path = $file->store('prescriptions/' . $branch . '/' . now()->format('Y-m'), 'local');   // private
        $mime = $file->getMimeType() ?: 'image/jpeg';

        $rx = Prescription::create([
            'rx_no' => 'TMP-' . Str::random(12),
            'branch_id' => $branch,
            'uploaded_by' => $request->user()->id,
            'image_path' => $path,
            'image_mime' => $mime,
            'status' => 'scanned',
        ]);
        $rx->update(['rx_no' => 'RX-' . str_pad($rx->id, 6, '0', STR_PAD_LEFT)]);

        try {
            $result = PrescriptionReader::read($path, $mime);
            $rx->update([
                'ai_result' => $result,
                'patient_name' => $result['patient_name'] ?? null,
                'doctor_name' => $result['doctor_name'] ?? null,
            ]);
        } catch (\Throwable $e) {
            $rx->update(['status' => 'failed', 'ai_error' => mb_substr($e->getMessage(), 0, 500)]);
        }

        return response()->json($this->present($rx->fresh(), $branch), 201);
    }

    public function show(Prescription $prescription)
    {
        $branch = CurrentBranch::id();
        abort_unless((int) $prescription->branch_id === $branch, 404);
        return $this->present($prescription, $branch);
    }

    // Image එක: login වෙලා permission තියෙන අයට විතරයි
    public function image(Prescription $prescription)
    {
        abort_unless((int) $prescription->branch_id === CurrentBranch::id(), 404);
        abort_unless(Storage::disk('local')->exists($prescription->image_path), 404);

        return Storage::disk('local')->response($prescription->image_path, null, [
            'Content-Type' => $prescription->image_mime,
            'Cache-Control' => 'private, max-age=300',
        ]);
    }

    // Pharmacist verify: මේ batches / qty තමයි පරීක්ෂා කළේ කියලා
    public function verify(Request $request, Prescription $prescription)
    {
        $branch = CurrentBranch::id();
        abort_unless((int) $prescription->branch_id === $branch, 404);
        abort_if($prescription->sale_id, 422, 'මේ prescription එක දැනටමත් sale එකකට පාවිච්චි කරලා.');
        abort_if($prescription->status === 'discarded', 422, 'මේ prescription එක discard කරලා.');

        $data = $request->validate([
            'patient_name' => 'nullable|string|max:150',
            'doctor_name' => 'nullable|string|max:150',
            'items' => 'required|array|min:1',
            'items.*.batch_id' => 'required|integer',
            'items.*.qty' => 'required|integer|min:1',
        ]);

        $ids = collect($data['items'])->pluck('batch_id')->unique();
        abort_unless(
            ProductBatch::whereIn('id', $ids)->where('branch_id', $branch)->count() === $ids->count(),
            422,
            'Batch එකක් මේ location එකේ නැහැ.'
        );

        $prescription->update([
            'status' => 'verified',
            'verified_items' => $data['items'],
            'patient_name' => $data['patient_name'] ?? $prescription->patient_name,
            'doctor_name' => $data['doctor_name'] ?? $prescription->doctor_name,
            'verified_by' => $request->user()->id,
            'verified_at' => now(),
        ]);

        return $this->present($prescription->fresh(), $branch);
    }

    public function discard(Prescription $prescription)
    {
        abort_unless((int) $prescription->branch_id === CurrentBranch::id(), 404);
        abort_if($prescription->sale_id, 422, 'Sale එකකට පාවිච්චි කරපු prescription එකක් discard කරන්න බැහැ.');

        $prescription->update(['status' => 'discarded']);
        return response()->json(['ok' => true]);
    }

    // prescription + AI items (දැන් තියෙන stock එක්ක නැවත match කරලා)
    private function present(Prescription $rx, int $branch): array
    {
        $out = $rx->load(['uploader:id,name', 'verifier:id,name'])->toArray();
        $out['items'] = $rx->ai_result ? PrescriptionMatcher::match($rx->ai_result['items'] ?? [], $branch) : [];
        return $out;
    }
}