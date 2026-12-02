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
        Schema::create('products', function (Blueprint $t) {
            $t->id();
            $t->string('code')->nullable()->unique();
            $t->string('barcode', 64)->nullable()->index();
            $t->string('name', 150);
            $t->string('generic_name', 150)->nullable();
            $t->string('strength', 50)->nullable();
            $t->string('dosage_form', 50);
            $t->string('unit', 30)->default('pcs');
            $t->foreignId('category_id')->nullable()->constrained()->nullOnDelete();
            $t->string('manufacturer', 150)->nullable();
            $t->decimal('cost_price', 12, 2)->default(0);
            $t->decimal('selling_price', 12, 2)->default(0);
            $t->unsignedInteger('reorder_level')->default(0);
            $t->string('rack', 50)->nullable();
            $t->boolean('requires_prescription')->default(false);
            $t->boolean('is_controlled')->default(false);
            $t->boolean('is_active')->default(true);
            $t->text('notes')->nullable();
            $t->softDeletes();
            $t->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('products');
    }
};
