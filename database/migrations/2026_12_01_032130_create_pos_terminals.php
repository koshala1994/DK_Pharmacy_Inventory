<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('pos_terminals', function (Blueprint $t) {
            $t->id();
            $t->unsignedBigInteger('branch_id');
            $t->string('code', 10);                              // P1, P2, P3
            $t->string('name', 60);                              // POS 1
            $t->unsignedBigInteger('next_no')->default(1);       // ඊළඟ bill අංකය
            $t->boolean('is_active')->default(true);
            $t->timestamps();

            $t->unique(['branch_id', 'code']);
            $t->foreign('branch_id')->references('id')->on('branches')->cascadeOnDelete();
        });

        Schema::table('sales', function (Blueprint $t) {
            $t->unsignedBigInteger('terminal_id')->nullable()->after('branch_id');
            $t->index(['terminal_id', 'created_at']);
            $t->foreign('terminal_id')->references('id')->on('pos_terminals')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('sales', function (Blueprint $t) {
            $t->dropForeign(['terminal_id']);
            $t->dropIndex(['terminal_id', 'created_at']);
            $t->dropColumn('terminal_id');
        });
        Schema::dropIfExists('pos_terminals');
    }
};