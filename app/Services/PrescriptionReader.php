<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use RuntimeException;

class PrescriptionReader
{
    private const SYSTEM = 'You are an assistant for pharmacists in Sri Lanka. You read photos of doctors\' prescriptions (handwritten or printed, mostly English). You only extract the prescribed medicines. You never give medical advice.';

    private const PROMPT = <<<'TXT'
Read this prescription image and list every prescribed medicine.

Return ONLY one JSON object (no markdown, no commentary) with exactly this shape:
{
  "patient_name": string or null,
  "doctor_name": string or null,
  "date": string or null,
  "notes": string or null,
  "items": [
    {
      "text": "the line exactly as written (best effort)",
      "name": "medicine name (brand or generic), or null if unreadable",
      "strength": "e.g. 500mg or 5ml, or null",
      "form": "tablet, capsule, syrup, injection, cream, drops, other, or null",
      "qty": integer or null,
      "qty_calc": integer or null,
      "directions": "e.g. 1 tds x 5 days, or null",
      "confidence": "high, medium or low"
    }
  ]
}

Rules:
- Never guess. If a word is unreadable, set name to null and confidence to "low".
- "qty" is ONLY a quantity that is explicitly written (for example "10 T", "No. 20", "x 21", "#10").
- "qty_calc" is dose x frequency x duration, only when all three are clearly written; otherwise null.
- Abbreviations: OD/mane = once daily, BD/bid = twice daily, TDS/tid = three times daily, QDS = four times daily, nocte/N = at night, SOS/prn = when needed, T/tab = tablet, C/cap = capsule, Syp = syrup, Inj = injection.
- Do not add any medicine that is not on the prescription.
TXT;

    public static function read(string $path, string $mime): array
    {
        $key = config('services.anthropic.key');
        if (!$key) {
            throw new RuntimeException('ANTHROPIC_API_KEY එක .env එකේ set කරලා නැහැ.');
        }

        $b64 = base64_encode(Storage::disk('local')->get($path));

        $res = Http::withHeaders([
                'x-api-key' => $key,
                'anthropic-version' => '2023-06-01',
            ])
            ->timeout(90)
            ->post('https://api.anthropic.com/v1/messages', [
                'model' => config('services.anthropic.model'),
                'max_tokens' => 2500,
                'system' => self::SYSTEM,
                'messages' => [[
                    'role' => 'user',
                    'content' => [
                        ['type' => 'image', 'source' => ['type' => 'base64', 'media_type' => $mime, 'data' => $b64]],
                        ['type' => 'text', 'text' => self::PROMPT],
                    ],
                ]],
            ]);

        if (!$res->successful()) {
            throw new RuntimeException('AI error (' . $res->status() . '): ' . ($res->json('error.message') ?? 'unknown'));
        }

        $text = collect($res->json('content', []))->where('type', 'text')->pluck('text')->implode("\n");
        return self::parse($text);
    }

    private static function parse(string $text): array
    {
        $start = strpos($text, '{');
        $end = strrpos($text, '}');
        if ($start === false || $end === false) {
            throw new RuntimeException('AI result එක කියවන්න බැරි වුණා.');
        }

        $json = json_decode(substr($text, $start, $end - $start + 1), true);
        if (!is_array($json)) {
            throw new RuntimeException('AI result එක වැරදියි.');
        }

        $int = fn ($v) => (isset($v) && is_numeric($v) && $v > 0) ? (int) $v : null;

        $items = collect($json['items'] ?? [])
            ->filter(fn ($i) => is_array($i))
            ->map(fn ($i) => [
                'text' => (string) ($i['text'] ?? ''),
                'name' => $i['name'] ?? null,
                'strength' => $i['strength'] ?? null,
                'form' => $i['form'] ?? null,
                'qty' => $int($i['qty'] ?? null),
                'qty_calc' => $int($i['qty_calc'] ?? null),
                'directions' => $i['directions'] ?? null,
                'confidence' => in_array($i['confidence'] ?? '', ['high', 'medium', 'low']) ? $i['confidence'] : 'low',
            ])->values()->all();

        return [
            'patient_name' => $json['patient_name'] ?? null,
            'doctor_name' => $json['doctor_name'] ?? null,
            'date' => $json['date'] ?? null,
            'notes' => $json['notes'] ?? null,
            'items' => $items,
        ];
    }
}