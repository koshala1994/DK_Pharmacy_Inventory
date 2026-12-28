<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\SupportTicket;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;

/**
 * Pharmacy ERP -> Support site proxy.  Support site: SUPPORT_API_URL + /api/client/...
 */
class SupportTicketController extends Controller
{
    private const STATUSES = ['open', 'assigned', 'in_progress', 'awaiting_feedback', 'finishing', 'resolved'];

    // ------------------------------------------------------------- helpers
    private function client()
    {
        abort_unless(config('services.support.url'), 503, 'SUPPORT_API_URL .env eke set karala na.');

        return Http::withToken((string) config('services.support.key'))
            ->acceptJson()
            ->timeout(20);
    }

    private function url(string $path): string
    {
        return rtrim((string) config('services.support.url'), '/') . '/api/client' . $path;
    }

    private function mapStatus(?string $s): string
    {
        return in_array($s, self::STATUSES, true) ? $s : 'open';
    }

    private function owned(Request $request, SupportTicket $ticket): void
    {
        abort_unless($request->user(), 401, 'Unauthenticated.');
        abort_unless((int) $ticket->created_by === (int) $request->user()->id, 403, 'Me job eka oyage nowe.');
    }

    private function fail($res): JsonResponse
    {
        $msg = $res->json('message') ?: $res->reason();
        return response()->json(['message' => "Support site eka reject kala ({$res->status()}): {$msg}"], 502);
    }

    // --------------------------------------------------------------- index
    public function index(Request $request)
    {
        $tickets = SupportTicket::where('created_by', $request->user()->id)->latest()->get();

        // resolved nowana ewa Support site eken refresh karanawa
        $live = $tickets->filter(fn ($t) => $t->remote_ref && ! ($t->status === 'resolved'));
        if ($live->isNotEmpty()) {
            try {
                $res = $this->client()->get($this->url('/tickets/status'), [
                    'refs' => $live->pluck('remote_ref')->all(),
                ]);
                if ($res->successful()) {
                    $map = collect($res->json())->keyBy('ref');
                    foreach ($live as $t) {
                        if ($row = $map->get((int) $t->remote_ref)) {
                            $t->status = $this->mapStatus($row['status'] ?? null);
                            if (! empty($row['rating'])) $t->rating = $row['rating'];
                            $t->save();
                        }
                    }
                }
            } catch (\Throwable $e) {
                // network awulak: local data penwanawa
            }
        }

        return response()->json($tickets->fresh()->values());
    }

    // --------------------------------------------------------------- store
    public function store(Request $request)
    {
        $user = $request->user();

        $request->validate([
            'location_id' => 'required|integer',
            'message'     => 'nullable|string|max:5000',
            'audio'       => 'nullable|file|max:10240',
        ]);
        if (! $request->filled('message') && ! $request->hasFile('audio')) {
            return response()->json(['errors' => ['message' => ['Message ekak ho voice ekak one.']]], 422);
        }

        // feedback dila nathi job ekak thiyenakota aluth ekak yawanna ba
        abort_if(
            SupportTicket::where('created_by', $user->id)->where('status', 'awaiting_feedback')->whereNull('rating')->exists(),
            422,
            'Kalin job ekata feedback ekak denna.'
        );

        // company + locations: Settings eken (SupportProfileController)
        $r = app(SupportProfileController::class)->show($request);
        if ($r instanceof JsonResponse) {
            return $r;   // company details add karala nathnam
        }
        $profile = (array) $r;
        $loc = collect($profile['locations'] ?? [])->firstWhere('id', (int) $request->location_id);
        abort_unless($loc, 422, 'Location eka hoyaganna be.');

        $pending = $this->client()->asMultipart();
        if ($request->hasFile('audio')) {
            $f = $request->file('audio');
            $pending = $pending->attach('audio', file_get_contents($f->getRealPath()), 'voice.webm');
        }

        $res = $pending->post($this->url('/tickets'), [
            'app'              => 'DK Pharmacy ERP',
            'company_name'     => $profile['company'] ?? '',
            'contact_no'       => $profile['contact'] ?? '',
            'location'         => ($loc['name'] ?? '') . (! empty($loc['address']) ? ' - ' . $loc['address'] : ''),
            'issue'            => (string) $request->input('message', ''),
            'location_name'    => $loc['name'] ?? '',
            'location_address' => $loc['address'] ?? '',
            'sent_by_name'     => $user->name,
            'sent_by_email'    => $user->email,
        ]);

        if (! $res->successful()) {
            return $this->fail($res);
        }

        $ticket = SupportTicket::create([
            'remote_ref'  => $res->json('ref'),
            'created_by'  => $user->id,
            'location_id' => $loc['id'],
            'message'     => $request->input('message'),
            'has_audio'   => $request->hasFile('audio'),
            'status'      => $this->mapStatus($res->json('status')),
        ]);

        return response()->json($ticket, 201);
    }

    // ------------------------------------------------------------ feedback
    public function feedback(Request $request, SupportTicket $ticket)
    {
        $this->owned($request, $ticket);

        abort_unless($ticket->status === 'awaiting_feedback', 422, 'Me job ekata dan feedback illala na.');

        $data = $request->validate([
            'rating'      => 'required|integer|min:1|max:5',
            'comment'     => 'required|string|min:3|max:2000',
            'issue_fixed' => 'nullable|boolean',
        ]);

        $res = $this->client()->post($this->url("/tickets/{$ticket->remote_ref}/feedback"), [
            'rating'      => $data['rating'],
            'comment'     => $data['comment'],
            'issue_fixed' => $data['issue_fixed'] ?? null,
            'by'          => $request->user()->name,
        ]);

        if (! $res->successful()) {
            return $this->fail($res);
        }

        $ticket->update([
            'rating'   => $data['rating'],
            'feedback' => $data['comment'],
            'status'   => 'finishing',
        ]);

        return response()->json($ticket->fresh());
    }

    // ------------------------------------------------------------ messages
    public function messages(Request $request, SupportTicket $ticket)
    {
        $this->owned($request, $ticket);

        $res = $this->client()->get($this->url("/tickets/{$ticket->remote_ref}/messages"), [
            'after' => (int) $request->query('after', 0),
        ]);
        if (! $res->successful()) {
            return $this->fail($res);
        }

        $status = $this->mapStatus($res->json('status'));
        if ($status !== $ticket->status) {
            $ticket->update(['status' => $status]);
        }

        return response()->json([
            'messages' => $res->json('messages', []),
            'events'   => $res->json('events', []),
            'status'   => $status,
        ]);
    }

    public function sendMessage(Request $request, SupportTicket $ticket)
    {
        $this->owned($request, $ticket);

        $request->validate([
            'message' => 'nullable|string|max:5000',
            'audio'   => 'nullable|file|max:10240',
        ]);
        if (! $request->filled('message') && ! $request->hasFile('audio')) {
            return response()->json(['message' => 'Message ekak ho voice ekak one.'], 422);
        }

        $pending = $this->client()->asMultipart();
        if ($request->hasFile('audio')) {
            $f = $request->file('audio');
            $pending = $pending->attach('audio', file_get_contents($f->getRealPath()), 'voice.webm');
        }

        $res = $pending->post($this->url("/tickets/{$ticket->remote_ref}/messages"), [
            'message' => (string) $request->input('message', ''),
            'by'      => $request->user()->name,
        ]);

        return $res->successful() ? response()->json($res->json(), 201) : $this->fail($res);
    }
}