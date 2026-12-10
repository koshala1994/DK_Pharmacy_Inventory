<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('support_tickets', function (Blueprint $t) {
            $t->id();
            $t->string('ticket_no', 20)->unique();
            $t->unsignedBigInteger('branch_id');
            $t->unsignedBigInteger('user_id')->nullable();         // request කරපු කෙනා
            $t->string('company', 150);
            $t->string('location', 255);
            $t->string('contact', 60)->nullable();
            $t->text('message')->nullable();
            $t->string('voice_path', 255)->nullable();
            $t->string('voice_mime', 40)->nullable();
            $t->unsignedSmallInteger('voice_seconds')->default(0);
            $t->string('status', 10)->default('Open');            // Open | Resolved | Closed
            $t->timestamp('resolved_at')->nullable();
            $t->unsignedTinyInteger('rating')->nullable();
            $t->string('feedback', 1000)->nullable();
            $t->timestamp('feedback_at')->nullable();
            $t->string('remote_id', 60)->nullable();              // support site එකේ id එක
            $t->string('forward_error', 255)->nullable();
            $t->timestamps();

            $t->index(['branch_id', 'status']);
            $t->foreign('branch_id')->references('id')->on('branches')->cascadeOnDelete();
            $t->foreign('user_id')->references('id')->on('users')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('support_tickets');
    }
};