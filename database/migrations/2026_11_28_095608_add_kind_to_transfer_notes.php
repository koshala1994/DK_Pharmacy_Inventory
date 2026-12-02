<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('transfer_notes', function (Blueprint $t) {
            $t->string('kind', 10)->default('tgn');   // tgn (warehouse) | showroom
        });

        // කලින් showroom එකකින් හදපු transfers
        DB::statement("UPDATE transfer_notes t JOIN branches b ON b.id = t.from_branch_id SET t.kind = 'showroom' WHERE b.type = 'branch'");
    }

    public function down(): void
    {
        Schema::table('transfer_notes', function (Blueprint $t) {
            $t->dropColumn('kind');
        });
    }
};