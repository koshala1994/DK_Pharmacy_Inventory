<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
         Schema::create('strengths', function (Blueprint $t) {
            $t->id();
            $t->string('name', 30)->unique();
            $t->timestamps();
        });

        Schema::table('suppliers', function (Blueprint $t) {
            $t->string('bank_name', 100)->nullable();
            $t->string('bank_branch', 100)->nullable();
            $t->string('account_name', 150)->nullable();
            $t->string('account_no', 50)->nullable();
            $t->string('payment_type', 10)->default('cash');      // cash | credit
            $t->unsignedSmallInteger('credit_period_days')->nullable();
        });

        Schema::table('purchases', function (Blueprint $t) {
            $t->string('payment_type', 10)->default('cash');      // cash | credit
            $t->unsignedSmallInteger('credit_period_days')->nullable();
            $t->date('due_date')->nullable();
            $t->decimal('paid_amount', 14, 2)->default(0);
            $t->string('payment_status', 10)->default('paid');    // paid | unpaid | partial
        });
    }

    public function down(): void
    {
        
        Schema::table('purchases', function (Blueprint $t) {
            $t->dropColumn(['payment_type', 'credit_period_days', 'due_date', 'paid_amount', 'payment_status']);
        });
        Schema::table('suppliers', function (Blueprint $t) {
            $t->dropColumn(['bank_name', 'bank_branch', 'account_name', 'account_no', 'payment_type', 'credit_period_days']);
        });
        Schema::dropIfExists('strengths');
    }
};
