<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('stock_requests', function (Blueprint $t) {
            $t->id();
            $t->string('request_no', 30)->unique();
            $t->unsignedBigInteger('from_branch_id');            // request කරපු location
            $t->unsignedBigInteger('to_branch_id');              // stock තියෙන location
            $t->string('status', 12)->default('pending');        // pending | sent | rejected | cancelled
            $t->string('notes', 500)->nullable();
            $t->string('reject_reason', 500)->nullable();
            $t->unsignedBigInteger('transfer_note_id')->nullable();
            $t->unsignedBigInteger('requested_by')->nullable();
            $t->unsignedBigInteger('resolved_by')->nullable();
            $t->timestamp('resolved_at')->nullable();
            $t->timestamps();

            $t->index(['to_branch_id', 'status']);
            $t->index(['from_branch_id', 'status']);
            $t->foreign('from_branch_id')->references('id')->on('branches')->cascadeOnDelete();
            $t->foreign('to_branch_id')->references('id')->on('branches')->cascadeOnDelete();
            $t->foreign('transfer_note_id')->references('id')->on('transfer_notes')->nullOnDelete();
            $t->foreign('requested_by')->references('id')->on('users')->nullOnDelete();
            $t->foreign('resolved_by')->references('id')->on('users')->nullOnDelete();
        });

        Schema::create('stock_request_items', function (Blueprint $t) {
            $t->id();
            $t->unsignedBigInteger('stock_request_id');
            $t->unsignedBigInteger('product_id');
            $t->integer('qty_requested');
            $t->integer('qty_sent')->default(0);
            $t->timestamps();

            $t->foreign('stock_request_id')->references('id')->on('stock_requests')->cascadeOnDelete();
            $t->foreign('product_id')->references('id')->on('products');
        });

        // Notifications: location එකකට, (අවශ්‍ය නම්) permission එකකට
        Schema::create('branch_notifications', function (Blueprint $t) {
            $t->id();
            $t->unsignedBigInteger('branch_id');
            $t->string('type', 40);
            $t->string('title', 150);
            $t->string('body', 500)->nullable();
            $t->string('url', 150)->nullable();
            $t->string('permission', 80)->nullable();            // මේ permission එක තියෙන අයට විතරක් පෙනෙනවා
            $t->unsignedBigInteger('created_by')->nullable();
            $t->timestamps();

            $t->index(['branch_id', 'created_at']);
            $t->foreign('branch_id')->references('id')->on('branches')->cascadeOnDelete();
            $t->foreign('created_by')->references('id')->on('users')->nullOnDelete();
        });

        Schema::create('branch_notification_reads', function (Blueprint $t) {
            $t->id();
            $t->unsignedBigInteger('notification_id');
            $t->unsignedBigInteger('user_id');
            $t->timestamp('read_at')->nullable();

            $t->unique(['notification_id', 'user_id']);
            $t->foreign('notification_id')->references('id')->on('branch_notifications')->cascadeOnDelete();
            $t->foreign('user_id')->references('id')->on('users')->cascadeOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('branch_notification_reads');
        Schema::dropIfExists('branch_notifications');
        Schema::dropIfExists('stock_request_items');
        Schema::dropIfExists('stock_requests');
    }
};