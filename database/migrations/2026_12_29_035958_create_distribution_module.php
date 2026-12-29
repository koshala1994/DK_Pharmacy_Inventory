<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('dist_routes', function (Blueprint $t) {
            $t->id();
            $t->string('name', 100)->unique();
            $t->string('notes', 255)->nullable();
            $t->boolean('is_active')->default(true);
            $t->timestamps();
        });

        Schema::create('dist_vehicles', function (Blueprint $t) {
            $t->id();
            $t->string('reg_no', 30)->unique();
            $t->string('driver_name', 100)->nullable();
            $t->string('phone', 30)->nullable();
            $t->boolean('is_active')->default(true);
            $t->timestamps();
        });

        Schema::create('dist_orders', function (Blueprint $t) {
            $t->id();
            $t->string('order_no', 30)->unique();
            $t->string('invoice_no', 30)->nullable()->unique();
            $t->unsignedBigInteger('branch_id');                 // dispatch කරන location එක (warehouse)
            $t->unsignedBigInteger('customer_id');
            $t->unsignedBigInteger('created_by')->nullable();
            $t->string('status', 12)->default('pending');        // pending | dispatched | delivered | cancelled | returned
            $t->string('payment_type', 10)->default('credit');   // credit | cash (delivery එකේදී ගෙවනවා)
            $t->unsignedBigInteger('route_id')->nullable();
            $t->unsignedBigInteger('vehicle_id')->nullable();
            $t->string('driver_name', 100)->nullable();
            $t->date('delivery_date')->nullable();
            $t->string('notes', 500)->nullable();
            $t->decimal('subtotal', 14, 2)->default(0);
            $t->decimal('discount_total', 14, 2)->default(0);
            $t->decimal('total', 14, 2)->default(0);
            $t->timestamp('dispatched_at')->nullable();
            $t->unsignedBigInteger('dispatched_by')->nullable();
            $t->timestamp('delivered_at')->nullable();
            $t->unsignedBigInteger('delivered_by')->nullable();
            $t->string('receiver_name', 100)->nullable();
            $t->decimal('collected_amount', 14, 2)->default(0);  // deliver කරද්දී ගත්ත මුදල
            $t->string('cancel_reason', 255)->nullable();        // cancel / return හේතුව
            $t->timestamps();

            $t->index(['branch_id', 'status']);
            $t->index('customer_id');
            $t->foreign('branch_id')->references('id')->on('branches');
            $t->foreign('customer_id')->references('id')->on('customers');
            $t->foreign('created_by')->references('id')->on('users')->nullOnDelete();
            $t->foreign('route_id')->references('id')->on('dist_routes')->nullOnDelete();
            $t->foreign('vehicle_id')->references('id')->on('dist_vehicles')->nullOnDelete();
        });

        Schema::create('dist_order_items', function (Blueprint $t) {
            $t->id();
            $t->unsignedBigInteger('dist_order_id');
            $t->unsignedBigInteger('product_id');
            $t->string('product_name', 150);
            $t->string('strength', 50)->nullable();
            $t->string('dosage_form', 50)->nullable();
            $t->integer('qty');
            $t->decimal('unit_price', 12, 2);
            $t->decimal('disc_percent', 5, 2)->default(0);
            $t->decimal('line_total', 14, 2);
            $t->timestamps();

            $t->foreign('dist_order_id')->references('id')->on('dist_orders')->cascadeOnDelete();
            $t->foreign('product_id')->references('id')->on('products');
        });

        // Dispatch කරද්දී batch වලින් අඩු කරපු qty (FEFO)
        Schema::create('dist_dispatch_items', function (Blueprint $t) {
            $t->id();
            $t->unsignedBigInteger('dist_order_id');
            $t->unsignedBigInteger('dist_order_item_id');
            $t->unsignedBigInteger('product_id');
            $t->unsignedBigInteger('batch_id');
            $t->string('product_name', 150);
            $t->string('strength', 50)->nullable();
            $t->string('batch_no', 50);
            $t->date('expiry_date')->nullable();
            $t->integer('qty');
            $t->decimal('cost_price', 12, 2)->default(0);
            $t->timestamps();

            $t->foreign('dist_order_id')->references('id')->on('dist_orders')->cascadeOnDelete();
            $t->foreign('dist_order_item_id')->references('id')->on('dist_order_items')->cascadeOnDelete();
            $t->foreign('product_id')->references('id')->on('products');
            $t->foreign('batch_id')->references('id')->on('product_batches');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('dist_dispatch_items');
        Schema::dropIfExists('dist_order_items');
        Schema::dropIfExists('dist_orders');
        Schema::dropIfExists('dist_vehicles');
        Schema::dropIfExists('dist_routes');
    }
};