<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Attendance;
use App\Models\Employee;
use App\Support\CurrentBranch;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AttendanceController extends Controller
{
    private const STATUSES = ['present', 'half_day', 'absent', 'paid_leave', 'no_pay_leave', 'holiday'];

    // දවසක sheet එක: ඒ දවසේ working staff + දැනටමත් mark කරපු ඒවා
    public function sheet(Request $request)
    {
        $date = $request->query('date') ?: now()->toDateString();
        $b = CurrentBranch::id();

        $emps = $this->staffOn($b, $date)->orderBy('name')->get(['id', 'code', 'name', 'designation']);
        $recs = Attendance::where('att_date', $date)->whereIn('employee_id', $emps->pluck('id'))->get()->keyBy('employee_id');

        return [
            'date' => $date,
            'rows' => $emps->map(fn ($e) => [
                'employee_id' => $e->id, 'code' => $e->code, 'name' => $e->name, 'designation' => $e->designation,
                'record' => isset($recs[$e->id]) ? [
                    'status' => $recs[$e->id]->status,
                    'in_time' => $recs[$e->id]->in_time ? substr($recs[$e->id]->in_time, 0, 5) : null,
                    'out_time' => $recs[$e->id]->out_time ? substr($recs[$e->id]->out_time, 0, 5) : null,
                    'ot_hours' => (float) $recs[$e->id]->ot_hours,
                    'notes' => $recs[$e->id]->notes,
                ] : null,
            ])->values(),
        ];
    }

    public function save(Request $request)
    {
        $data = $request->validate([
            'date' => 'required|date|before_or_equal:today',
            'rows' => 'required|array|min:1|max:300',
            'rows.*.employee_id' => 'required|integer',
            'rows.*.status' => 'required|in:' . implode(',', self::STATUSES),
            'rows.*.in_time' => 'nullable|date_format:H:i',
            'rows.*.out_time' => 'nullable|date_format:H:i',
            'rows.*.ot_hours' => 'nullable|numeric|min:0|max:24',
            'rows.*.notes' => 'nullable|string|max:150',
        ]);

        $b = CurrentBranch::id();
        $userId = $request->user()->id;
        $ids = collect($data['rows'])->pluck('employee_id')->unique();
        abort_unless(Employee::where('branch_id', $b)->whereIn('id', $ids)->count() === $ids->count(), 422, 'Employee කෙනෙක් මේ location එකේ නැහැ.');

        DB::transaction(function () use ($data, $userId) {
            foreach ($data['rows'] as $r) {
                Attendance::updateOrCreate(
                    ['employee_id' => $r['employee_id'], 'att_date' => $data['date']],
                    [
                        'status' => $r['status'],
                        'in_time' => $r['in_time'] ?? null,
                        'out_time' => $r['out_time'] ?? null,
                        'ot_hours' => $r['ot_hours'] ?? 0,
                        'notes' => $r['notes'] ?? null,
                        'marked_by' => $userId,
                    ]
                );
            }
        });

        return response()->json(['ok' => true, 'saved' => count($data['rows'])]);
    }

    // මාසික summary
    public function summary(Request $request)
    {
        $month = $request->query('month') ?: now()->format('Y-m');
        abort_unless(preg_match('/^\d{4}-(0[1-9]|1[0-2])$/', $month), 422, 'Month format වැරදියි (YYYY-MM).');

        $start = Carbon::createFromFormat('Y-m-d', $month . '-01')->startOfDay();
        $end = $start->copy()->endOfMonth();
        $b = CurrentBranch::id();

        $emps = Employee::where('branch_id', $b)
            ->where(fn ($q) => $q->whereNull('joined_on')->orWhere('joined_on', '<=', $end->toDateString()))
            ->where(fn ($q) => $q->whereNull('resigned_on')->orWhere('resigned_on', '>=', $start->toDateString()))
            ->where(fn ($q) => $q->where('is_active', true)->orWhereNotNull('resigned_on'))
            ->orderBy('name')->get(['id', 'code', 'name']);

        $recs = Attendance::whereBetween('att_date', [$start->toDateString(), $end->toDateString()])
            ->whereIn('employee_id', $emps->pluck('id'))->get()->groupBy('employee_id');

        return [
            'month' => $month,
            'rows' => $emps->map(function ($e) use ($recs) {
                $r = $recs->get($e->id, collect());
                $c = fn ($s) => $r->where('status', $s)->count();
                return [
                    'employee_id' => $e->id, 'code' => $e->code, 'name' => $e->name,
                    'present' => $c('present'), 'half_day' => $c('half_day'), 'absent' => $c('absent'),
                    'paid_leave' => $c('paid_leave'), 'no_pay_leave' => $c('no_pay_leave'), 'holiday' => $c('holiday'),
                    'marked' => $r->count(),
                    'ot_hours' => round((float) $r->sum('ot_hours'), 1),
                    'no_pay_days' => $c('absent') + $c('no_pay_leave') + 0.5 * $c('half_day'),
                ];
            })->values(),
        ];
    }

    private function staffOn(int $b, string $date)
    {
        return Employee::where('branch_id', $b)
            ->where(fn ($q) => $q->whereNull('joined_on')->orWhere('joined_on', '<=', $date))
            ->where(fn ($q) => $q->whereNull('resigned_on')->orWhere('resigned_on', '>=', $date))
            ->where(fn ($q) => $q->where('is_active', true)->orWhereNotNull('resigned_on'));
    }
}