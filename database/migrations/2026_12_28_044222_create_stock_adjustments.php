<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // 'adjustment' (සහ 'sale_return') වගේ අලුත් movement types පිළිගන්න
        if (DB::getDriverName() === 'mysql') {
            DB::statement('ALTER TABLE stock_movements MODIFY type VARCHAR(30) NOT NULL');
        }

        Schema::create('stock_adjustments', function (Blueprint $t) {
            $t->id();
            $t->string('adj_no', 30)->unique();
            $t->unsignedBigInteger('branch_id');
            $t->unsignedBigInteger('user_id')->nullable();
            $t->string('reason', 20);                 // count | damaged | expired | lost | found | sample | other
            $t->string('mode', 10);                   // count | change
            $t->string('notes', 500)->nullable();
            $t->decimal('value_impact', 14, 2)->default(0);   // cost × qty වෙනස (අඩු = පාඩුව)
            $t->timestamps();

            $t->index(['branch_id', 'created_at']);
            $t->foreign('branch_id')->references('id')->on('branches');
            $t->foreign('user_id')->references('id')->on('users')->nullOnDelete();
        });

        Schema::create('stock_adjustment_items', function (Blueprint $t) {
            $t->id();
            $t->unsignedBigInteger('stock_adjustment_id');
            $t->unsignedBigInteger('product_id');
            $t->unsignedBigInteger('batch_id');
            $t->string('product_name', 150);
            $t->string('strength', 50)->nullable();
            $t->string('batch_no', 50);
            $t->date('expiry_date')->nullable();
            $t->integer('qty_before');
            $t->integer('qty_after');
            $t->integer('qty_diff');
            $t->decimal('cost_price', 12, 2)->default(0);
            $t->string('note', 150)->nullable();
            $t->timestamps();

            $t->foreign('stock_adjustment_id')->references('id')->on('stock_adjustments')->cascadeOnDelete();
            $t->foreign('product_id')->references('id')->on('products');
            $t->foreign('batch_id')->references('id')->on('product_batches');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('stock_adjustment_items');
        Schema::dropIfExists('stock_adjustments');
    }
};