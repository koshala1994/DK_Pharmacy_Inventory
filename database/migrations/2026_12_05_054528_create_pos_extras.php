<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // AI prescription scanner
        Schema::create('prescriptions', function (Blueprint $t) {
            $t->id();
            $t->string('rx_no', 30)->unique();
            $t->unsignedBigInteger('branch_id');
            $t->unsignedBigInteger('uploaded_by')->nullable();
            $t->string('image_path', 255);
            $t->string('image_mime', 40);
            $t->string('status', 12)->default('scanned');     // scanned | failed | verified | discarded
            $t->json('ai_result')->nullable();
            $t->string('ai_error', 500)->nullable();
            $t->string('patient_name', 150)->nullable();
            $t->string('doctor_name', 150)->nullable();
            $t->json('verified_items')->nullable();
            $t->unsignedBigInteger('verified_by')->nullable();
            $t->timestamp('verified_at')->nullable();
            $t->unsignedBigInteger('sale_id')->nullable();
            $t->timestamps();

            $t->index(['branch_id', 'status']);
            $t->foreign('branch_id')->references('id')->on('branches')->cascadeOnDelete();
            $t->foreign('uploaded_by')->references('id')->on('users')->nullOnDelete();
            $t->foreign('verified_by')->references('id')->on('users')->nullOnDelete();
            $t->foreign('sale_id')->references('id')->on('sales')->nullOnDelete();
        });

        // Held bills (server එකේ)
        Schema::create('held_sales', function (Blueprint $t) {
            $t->id();
            $t->unsignedBigInteger('branch_id');
            $t->unsignedBigInteger('user_id')->nullable();
            $t->unsignedBigInteger('terminal_id')->nullable();
            $t->json('data');
            $t->timestamps();

            $t->index('branch_id');
            $t->foreign('branch_id')->references('id')->on('branches')->cascadeOnDelete();
            $t->foreign('user_id')->references('id')->on('users')->nullOnDelete();
            $t->foreign('terminal_id')->references('id')->on('pos_terminals')->nullOnDelete();
        });

        // Sale returns
        Schema::table('sale_items', function (Blueprint $t) {
            $t->integer('returned_qty')->default(0);
        });

        Schema::create('sale_returns', function (Blueprint $t) {
            $t->id();
            $t->string('return_no', 30)->unique();
            $t->unsignedBigInteger('sale_id');
            $t->unsignedBigInteger('branch_id');
            $t->unsignedBigInteger('user_id')->nullable();
            $t->decimal('refund_total', 14, 2)->default(0);
            $t->string('refund_method', 10);                  // cash | card | bank | other
            $t->string('reason', 500);
            $t->boolean('restock')->default(true);
            $t->timestamps();

            $t->foreign('sale_id')->references('id')->on('sales');
            $t->foreign('branch_id')->references('id')->on('branches');
            $t->foreign('user_id')->references('id')->on('users')->nullOnDelete();
        });

        Schema::create('sale_return_items', function (Blueprint $t) {
            $t->id();
            $t->unsignedBigInteger('sale_return_id');
            $t->unsignedBigInteger('sale_item_id');
            $t->unsignedBigInteger('batch_id');
            $t->string('product_name', 150);
            $t->string('strength', 50)->nullable();
            $t->integer('qty');
            $t->decimal('refund_amount', 12, 2);
            $t->timestamps();

            $t->foreign('sale_return_id')->references('id')->on('sale_returns')->cascadeOnDelete();
            $t->foreign('sale_item_id')->references('id')->on('sale_items');
            $t->foreign('batch_id')->references('id')->on('product_batches');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('sale_return_items');
        Schema::dropIfExists('sale_returns');
        Schema::table('sale_items', function (Blueprint $t) {
            $t->dropColumn('returned_qty');
        });
        Schema::dropIfExists('held_sales');
        Schema::dropIfExists('prescriptions');
    }
};