<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // අවසන් නොකළ bill (cart) එක: cashier ට, location එකට එක draft එකක්
        Schema::create('pos_drafts', function (Blueprint $t) {
            $t->id();
            $t->unsignedBigInteger('branch_id');
            $t->unsignedBigInteger('user_id');
            $t->unsignedBigInteger('terminal_id')->nullable();
            $t->json('data');
            $t->timestamps();

            $t->unique(['branch_id', 'user_id']);
            $t->foreign('branch_id')->references('id')->on('branches')->cascadeOnDelete();
            $t->foreign('user_id')->references('id')->on('users')->cascadeOnDelete();
            $t->foreign('terminal_id')->references('id')->on('pos_terminals')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('pos_drafts');
    }
};