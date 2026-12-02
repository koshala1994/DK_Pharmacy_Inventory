<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\BranchNotification;
use App\Support\CurrentBranch;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class NotificationController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();
        $base = $this->visible($request);

        $unread = (clone $base)->where('created_at', '>=', now()->subDays(30))
            ->whereNotIn('id', DB::table('branch_notification_reads')->where('user_id', $user->id)->select('notification_id'))
            ->count();

        $items = (clone $base)->orderByDesc('id')->limit(20)->get();
        $read = DB::table('branch_notification_reads')->where('user_id', $user->id)
            ->whereIn('notification_id', $items->pluck('id'))->pluck('notification_id')->all();

        return [
            'unread' => $unread,
            'items' => $items->map(fn ($n) => [
                'id' => $n->id,
                'type' => $n->type,
                'title' => $n->title,
                'body' => $n->body,
                'url' => $n->url,
                'created_at' => $n->created_at,
                'read' => in_array($n->id, $read),
            ]),
        ];
    }

    public function read(Request $request, BranchNotification $notification)
    {
        abort_unless((int) $notification->branch_id === CurrentBranch::id(), 404);

        DB::table('branch_notification_reads')->insertOrIgnore([
            'notification_id' => $notification->id, 'user_id' => $request->user()->id, 'read_at' => now(),
        ]);
        return response()->json(['ok' => true]);
    }

    public function readAll(Request $request)
    {
        $user = $request->user();
        $ids = $this->visible($request)->where('created_at', '>=', now()->subDays(30))
            ->whereNotIn('id', DB::table('branch_notification_reads')->where('user_id', $user->id)->select('notification_id'))
            ->pluck('id');

        foreach ($ids as $id) {
            DB::table('branch_notification_reads')->insertOrIgnore([
                'notification_id' => $id, 'user_id' => $user->id, 'read_at' => now(),
            ]);
        }
        return response()->json(['ok' => true]);
    }

    // මේ location එකේ, මේ user ට permission තියෙන notifications
    private function visible(Request $request)
    {
        $user = $request->user();
        $q = BranchNotification::where('branch_id', CurrentBranch::id());

        if (!$user->hasRole('Admin')) {
            $perms = $user->getAllPermissions()->pluck('name')->all();
            $q->where(fn ($w) => $w->whereNull('permission')->orWhereIn('permission', $perms));
        }
        return $q;
    }
}