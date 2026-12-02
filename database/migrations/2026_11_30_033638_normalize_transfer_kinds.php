<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasColumn('transfer_notes', 'kind')) {
            Schema::table('transfer_notes', function (Blueprint $t) {
                $t->string('kind', 10)->default('tgn');   // tgn (warehouse) | item (showrooms අතර)
            });
        }

        // කලින් showroom එකකින් හදපු ඒවා දැන් Item Transfers
        DB::table('transfer_notes')->where('kind', 'showroom')->update(['kind' => 'item']);
    }

    public function down(): void
    {
    }
};