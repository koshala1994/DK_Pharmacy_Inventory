<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('sales', function (Blueprint $t) {
            $t->id();
            $t->string('invoice_no', 30)->unique();
            $t->unsignedBigInteger('branch_id');
            $t->unsignedBigInteger('user_id')->nullable();           // cashier
            $t->decimal('subtotal', 14, 2);                           // discount වලට කලින්
            $t->decimal('item_discount_total', 14, 2)->default(0);
            $t->decimal('bill_discount_percent', 5, 2)->default(0);
            $t->decimal('bill_discount_amount', 14, 2)->default(0);
            $t->decimal('total', 14, 2);
            $t->string('payment_method', 10);                         // cash | card | bank | other
            $t->string('payment_ref', 60)->nullable();
            $t->decimal('received_amount', 14, 2);
            $t->decimal('change_amount', 14, 2)->default(0);
            $t->boolean('rx_verified')->default(false);
            $t->string('status', 10)->default('completed');           // completed | voided
            $t->string('void_reason', 500)->nullable();
            $t->unsignedBigInteger('voided_by')->nullable();
            $t->timestamp('voided_at')->nullable();
            $t->timestamps();

            $t->index(['branch_id', 'created_at']);
            $t->foreign('branch_id')->references('id')->on('branches');
            $t->foreign('user_id')->references('id')->on('users')->nullOnDelete();
            $t->foreign('voided_by')->references('id')->on('users')->nullOnDelete();
        });

        Schema::create('sale_items', function (Blueprint $t) {
            $t->id();
            $t->unsignedBigInteger('sale_id');
            $t->unsignedBigInteger('product_id');
            $t->unsignedBigInteger('batch_id');
            $t->string('product_name', 150);                          // sale එක කරපු වෙලාවේ snapshot
            $t->string('strength', 50)->nullable();
            $t->string('dosage_form', 50)->nullable();
            $t->string('batch_no', 50);
            $t->date('expiry_date');
            $t->integer('qty');
            $t->decimal('unit_price', 12, 2);
            $t->decimal('cost_price', 12, 2);                         // profit report වලට
            $t->string('discount_type', 3)->default('%');             // % | Rs
            $t->decimal('discount_value', 12, 2)->default(0);
            $t->decimal('discount_amount', 12, 2)->default(0);
            $t->decimal('line_total', 14, 2);
            $t->timestamps();

            $t->foreign('sale_id')->references('id')->on('sales')->cascadeOnDelete();
            $t->foreign('product_id')->references('id')->on('products');
            $t->foreign('batch_id')->references('id')->on('product_batches');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('sale_items');
        Schema::dropIfExists('sales');
    }
};