<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('inventory_tables', function (Blueprint $t) {
            $t->id();
            $t->string('name', 150);
            $t->string('phone', 30)->nullable();
            $t->string('email', 150)->nullable();
            $t->text('address')->nullable();
            $t->boolean('is_active')->default(true);
            $t->timestamps();
        });
        // 1. suppliers
        Schema::create('suppliers', function (Blueprint $t) {
            $t->id();
            $t->string('name', 150);
            $t->string('phone', 30)->nullable();
            $t->string('email', 150)->nullable();
            $t->text('address')->nullable();
            $t->boolean('is_active')->default(true);
            $t->timestamps();
        });
        Schema::create('product_batches', function (Blueprint $t) {
            $t->id();
            $t->foreignId('product_id')->constrained()->cascadeOnDelete();
            $t->foreignId('branch_id')->constrained()->cascadeOnDelete();
            $t->string('batch_no', 50);
            $t->date('expiry_date');
            $t->decimal('cost_price', 12, 2);
            $t->decimal('selling_price', 12, 2);
            $t->integer('qty_on_hand')->default(0);
            $t->timestamps();
            $t->index(['branch_id', 'product_id', 'expiry_date']);
        });

        Schema::create('purchases', function (Blueprint $t) {
            $t->id();
            $t->string('grn_no', 30)->unique();
            $t->unsignedBigInteger('branch_id');
            $t->unsignedBigInteger('supplier_id')->nullable();
            $t->string('invoice_no', 60)->nullable();
            $t->date('purchase_date');
            $t->decimal('total', 14, 2)->default(0);
            $t->string('notes', 500)->nullable();
            $t->unsignedBigInteger('created_by')->nullable();
            $t->timestamps();

            $t->foreign('branch_id')->references('id')->on('branches')->cascadeOnDelete();
            $t->foreign('supplier_id')->references('id')->on('suppliers')->nullOnDelete();
            $t->foreign('created_by')->references('id')->on('users')->nullOnDelete();
        });

        Schema::create('purchase_items', function (Blueprint $t) {
            $t->id();
            $t->foreignId('purchase_id')->constrained()->cascadeOnDelete();
            $t->foreignId('product_id')->constrained()->cascadeOnDelete();
            $t->foreignId('batch_id')->constrained('product_batches')->cascadeOnDelete();
            $t->string('batch_no', 50);
            $t->date('expiry_date');
            $t->integer('qty');
            $t->decimal('cost_price', 12, 2);
            $t->decimal('selling_price', 12, 2);
            $t->decimal('line_total', 14, 2);
            $t->timestamps();
        });

        Schema::create('stock_movements', function (Blueprint $t) {
            $t->id();
            $t->foreignId('product_id')->constrained()->cascadeOnDelete();
            $t->foreignId('batch_id')->constrained('product_batches')->cascadeOnDelete();
            $t->foreignId('branch_id')->constrained()->cascadeOnDelete();
            $t->string('type', 30);          // purchase, sale, adjustment, transfer...
            $t->integer('qty');              // + එකතු, - අඩු
            $t->string('ref_type', 30)->nullable();
            $t->unsignedBigInteger('ref_id')->nullable();
            $t->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $t->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('Inventory_tables');
        Schema::dropIfExists('stock_movements');
        Schema::dropIfExists('purchase_items');
        Schema::dropIfExists('purchases');
        Schema::dropIfExists('product_batches');
        Schema::dropIfExists('suppliers');
    }
};
