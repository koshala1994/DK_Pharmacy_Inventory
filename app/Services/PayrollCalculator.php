<?php

namespace App\Services;

class PayrollCalculator
{
    public const EPF_EMPLOYEE = 0.08;
    public const EPF_EMPLOYER = 0.12;
    public const ETF = 0.03;

    // OT rate එක නැත්නම් basic / 240 × 1.5
    public static function otRate(float $basic, ?float $rate): float
    {
        return ($rate !== null && $rate > 0) ? round($rate, 2) : round($basic / 240 * 1.5, 2);
    }

    // basic, allowance, ot_rate, ot_hours, extra_allowance, no_pay_days, other_deductions, advance_deduction, epf_applicable
    public static function amounts(array $i): array
    {
        $basic = (float) $i['basic'];
        $noPay = min($basic, round($basic / 30 * (float) $i['no_pay_days'], 2));
        $ot = round((float) $i['ot_hours'] * (float) $i['ot_rate'], 2);
        $gross = round($basic + (float) $i['allowance'] + $ot + (float) $i['extra_allowance'] - $noPay, 2);

        $base = max(0.0, round($basic - $noPay, 2));
        $epf = !empty($i['epf_applicable']);
        $epfEmp = $epf ? round($base * self::EPF_EMPLOYEE, 2) : 0.0;
        $epfEr = $epf ? round($base * self::EPF_EMPLOYER, 2) : 0.0;
        $etf = $epf ? round($base * self::ETF, 2) : 0.0;

        $net = round($gross - $epfEmp - (float) $i['advance_deduction'] - (float) $i['other_deductions'], 2);

        return [
            'ot_amount' => $ot,
            'no_pay_deduction' => $noPay,
            'gross' => $gross,
            'epf_base' => $base,
            'epf_employee' => $epfEmp,
            'epf_employer' => $epfEr,
            'etf' => $etf,
            'net' => $net,
        ];
    }
}