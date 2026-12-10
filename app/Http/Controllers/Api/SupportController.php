<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Branch;
use App\Models\SupportTicket;
use App\Support\CurrentBranch;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class SupportController extends Controller
{
    // Widget එකේ company / location / contact: login වෙලා ඉන්න location එකෙන් ඉබේම
    public function profile(Request $request): array
    {
        $b = Branch::find(CurrentBranch::id());

        return [
            'company' => config('services.support.company'),
            'location' => trim($b->name . ($b->address ? ' · ' . $b->address : '')),
            'contact' => $b->phone ?: ($request->user()->phone ?: '-'),
        ];
    }

    public function index()
    {
        return SupportTicket::where('branch_id', CurrentBranch::id())
            ->orderByDesc('id')->limit(50)->get()
            ->map(fn ($t) => $this->row($t));
    }

    public function store(Request $request)
    {
        $branchId = CurrentBranch::id();

        $data = $request->validate([
            'message' => 'nullable|string|max:3000',
            'voice' => 'nullable|file|max:8192',
            'voice_seconds' => 'nullable|integer|min:0|max:300',
        ]);

        $message = trim((string) ($data['message'] ?? ''));
        $voice = $request->file('voice');
        abort_if($message === '' && !$voice, 422, 'Message එකක් ලියන්න, නැත්නම් voice record කරන්න.');

        // Resolved job එකකට feedback නොදී අලුත් request එකක් යවන්න බැහැ
        abort_if(
            SupportTicket::where('branch_id', $branchId)->where('status', 'Resolved')->whereNull('feedback_at')->exists(),
            422,
            'කලින් Resolved job එකකට feedback එකක් දෙන්න. ඊට පස්සේ අලුත් request එකක් යවන්න පුළුවන්.'
        );

        $path = null;
        $mime = null;
        if ($voice) {
            $mime = $voice->getMimeType() ?: 'audio/webm';
            $isAudio = str_starts_with($mime, 'audio/') || in_array($mime, ['video/webm', 'video/mp4', 'application/ogg']);
            abort_unless($isAudio, 422, 'Voice file එක audio එකක් නෙවෙයි.');
            $path = $voice->store("support/{$branchId}", 'local');     // private
        }

        $p = $this->profile($request);

        $t = SupportTicket::create([
            'ticket_no' => 'TMP-' . Str::random(10),
            'branch_id' => $branchId,
            'user_id' => $request->user()->id,
            'company' => $p['company'],
            'location' => $p['location'],
            'contact' => $p['contact'],
            'message' => $message ?: null,
            'voice_path' => $path,
            'voice_mime' => $mime,
            'voice_seconds' => (int) ($data['voice_seconds'] ?? 0),
            'status' => 'Open',
        ]);
        $t->update(['ticket_no' => 'SUP-' . str_pad($t->id, 6, '0', STR_PAD_LEFT)]);

        $this->forward($t->fresh());

        return response()->json($this->row($t->fresh()), 201);
    }

    // Voice message එක: මේ location එකේ users ට විතරයි
    public function voice(SupportTicket $ticket)
    {
        abort_unless((int) $ticket->branch_id === CurrentBranch::id(), 404);
        abort_unless($ticket->voice_path && Storage::disk('local')->exists($ticket->voice_path), 404);

        return Storage::disk('local')->response($ticket->voice_path, null, [
            'Content-Type' => $ticket->voice_mime ?: 'audio/webm',
            'Cache-Control' => 'private, max-age=300',
        ]);
    }

    public function feedback(Request $request, SupportTicket $ticket)
    {
        abort_unless((int) $ticket->branch_id === CurrentBranch::id(), 404);

        $data = $request->validate([
            'rating' => 'required|integer|min:1|max:5',
            'comment' => 'required|string|min:3|max:1000',
        ]);

        abort_unless($ticket->status === 'Resolved' && !$ticket->feedback_at, 422, 'මේ job එකට feedback දෙන්න බැහැ.');

        $ticket->update([
            'status' => 'Closed',
            'rating' => $data['rating'],
            'feedback' => $data['comment'],
            'feedback_at' => now(),
        ]);

        $this->forwardFeedback($ticket->fresh());

        return $this->row($ticket->fresh());
    }

    // Support site එකෙන් job එක Resolved කළාම ඒක ERP එකට දැනුම් දෙන්න (auth: shared key)
    public function webhook(Request $request)
    {
        $key = (string) config('services.support.key');
        abort_unless($key !== '' && hash_equals($key, (string) $request->header('X-Support-Key')), 401, 'Unauthorized');

        $data = $request->validate([
            'ticket_no' => 'required|string',
            'status' => 'required|in:Resolved',
        ]);

        $t = SupportTicket::where('ticket_no', $data['ticket_no'])->firstOrFail();
        if ($t->status === 'Open') {
            $t->update(['status' => 'Resolved', 'resolved_at' => now()]);
        }

        return ['ok' => true];
    }

    // ---------- helpers ----------

    private function row(SupportTicket $t): array
    {
        return [
            'id' => $t->id,
            'ticket_no' => $t->ticket_no,
            'status' => $t->status,
            'company' => $t->company,
            'location' => $t->location,
            'contact' => $t->contact,
            'message' => $t->message,
            'has_voice' => (bool) $t->voice_path,
            'voice_seconds' => $t->voice_seconds,
            'created_at' => $t->created_at,
            'rating' => $t->rating,
            'feedback' => $t->feedback,
            'feedback_at' => $t->feedback_at,
        ];
    }

    // Support site එකට යවනවා (URL එක set කරලා තියෙනවා නම්). fail වුණත් ticket එක ERP එකේ save වෙලා
    private function forward(SupportTicket $t): void
    {
        $url = config('services.support.url');
        if (!$url) return;

        try {
            $req = Http::withHeaders(['X-Api-Key' => (string) config('services.support.key')])
                ->timeout(10)->acceptJson();

            if ($t->voice_path && Storage::disk('local')->exists($t->voice_path)) {
                $req = $req->attach(
                    'voice',
                    Storage::disk('local')->get($t->voice_path),
                    'voice.' . (pathinfo($t->voice_path, PATHINFO_EXTENSION) ?: 'webm')
                );
            }

            $res = $req->post(rtrim($url, '/') . '/tickets', [
                'ticket_no' => $t->ticket_no,
                'company' => $t->company,
                'location' => $t->location,
                'contact' => $t->contact,
                'message' => $t->message,
                'voice_seconds' => $t->voice_seconds,
            ]);

            if ($res->successful()) {
                $t->update(['remote_id' => (string) ($res->json('id') ?? $t->ticket_no), 'forward_error' => null]);
            } else {
                $t->update(['forward_error' => 'HTTP ' . $res->status()]);
            }
        } catch (\Throwable $e) {
            $t->update(['forward_error' => mb_substr($e->getMessage(), 0, 255)]);
        }
    }

    private function forwardFeedback(SupportTicket $t): void
    {
        $url = config('services.support.url');
        if (!$url || !$t->remote_id) return;

        try {
            Http::withHeaders(['X-Api-Key' => (string) config('services.support.key')])
                ->timeout(10)->acceptJson()
                ->post(rtrim($url, '/') . "/tickets/{$t->remote_id}/feedback", [
                    'rating' => $t->rating,
                    'comment' => $t->feedback,
                ]);
        } catch (\Throwable $e) {
            // feedback එක ERP එකේ save වෙලා; forward වුණේ නැතත් ගැටලුවක් නැහැ
        }
    }
}