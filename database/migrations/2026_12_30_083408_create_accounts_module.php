<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Cash / Bank accounts
        Schema::create('accounts', function (Blueprint $t) {
            $t->id();
            $t->string('name', 100);
            $t->string('type', 10);                                // cash | bank
            $t->unsignedBigInteger('branch_id')->nullable();       // null = සමාගම පුරා (bank accounts)
            $t->string('bank_name', 100)->nullable();
            $t->string('account_no', 40)->nullable();
            $t->decimal('opening_balance', 14, 2)->default(0);
            $t->decimal('balance', 14, 2)->default(0);
            $t->boolean('is_active')->default(true);
            $t->timestamps();

            $t->foreign('branch_id')->references('id')->on('branches')->nullOnDelete();
        });

        // Account ledger (හැම වෙනසක්ම)
        Schema::create('account_transactions', function (Blueprint $t) {
            $t->id();
            $t->unsignedBigInteger('account_id');
            $t->date('txn_date');
            $t->string('type', 20);     // opening deposit withdrawal adjustment transfer_in transfer_out supplier_payment expense expense_reversal dayend_cash dayend_bank cash_variance
            $t->decimal('amount', 14, 2);          // + ඇතුළට, − පිටතට
            $t->decimal('balance_after', 14, 2);
            $t->unsignedBigInteger('branch_id')->nullable();
            $t->unsignedBigInteger('user_id')->nullable();
            $t->string('ref_type', 20)->nullable();
            $t->unsignedBigInteger('ref_id')->nullable();
            $t->string('ref_no', 40)->nullable();
            $t->string('notes', 255)->nullable();
            $t->timestamps();

            $t->index(['account_id', 'id']);
            $t->index('txn_date');
            $t->foreign('account_id')->references('id')->on('accounts');
            $t->foreign('branch_id')->references('id')->on('branches')->nullOnDelete();
            $t->foreign('user_id')->references('id')->on('users')->nullOnDelete();
        });

        // Supplier payments
        Schema::create('supplier_payments', function (Blueprint $t) {
            $t->id();
            $t->string('payment_no', 30)->unique();
            $t->unsignedBigInteger('supplier_id');
            $t->unsignedBigInteger('account_id');
            $t->unsignedBigInteger('branch_id')->nullable();
            $t->unsignedBigInteger('user_id')->nullable();
            $t->decimal('amount', 14, 2);
            $t->string('method', 10);               // cash | bank | cheque | other
            $t->string('reference', 60)->nullable();
            $t->string('notes', 255)->nullable();
            $t->date('paid_date');
            $t->timestamps();

            $t->foreign('supplier_id')->references('id')->on('suppliers');
            $t->foreign('account_id')->references('id')->on('accounts');
            $t->foreign('branch_id')->references('id')->on('branches')->nullOnDelete();
            $t->foreign('user_id')->references('id')->on('users')->nullOnDelete();
        });

        Schema::create('supplier_payment_items', function (Blueprint $t) {
            $t->id();
            $t->unsignedBigInteger('supplier_payment_id');
            $t->unsignedBigInteger('purchase_id');
            $t->decimal('amount', 14, 2);
            $t->timestamps();

            $t->foreign('supplier_payment_id')->references('id')->on('supplier_payments')->cascadeOnDelete();
            $t->foreign('purchase_id')->references('id')->on('purchases');
        });

        // Expenses
        Schema::create('expense_categories', function (Blueprint $t) {
            $t->id();
            $t->string('name', 80)->unique();
            $t->boolean('is_active')->default(true);
            $t->timestamps();
        });

        Schema::create('expenses', function (Blueprint $t) {
            $t->id();
            $t->string('exp_no', 30)->unique();
            $t->unsignedBigInteger('branch_id');
            $t->unsignedBigInteger('category_id');
            $t->date('expense_date');
            $t->decimal('amount', 14, 2);
            $t->unsignedBigInteger('account_id');
            $t->string('payee', 120)->nullable();
            $t->string('reference', 60)->nullable();
            $t->string('notes', 255)->nullable();
            $t->unsignedBigInteger('user_id')->nullable();
            $t->timestamps();
            $t->softDeletes();

            $t->index(['branch_id', 'expense_date']);
            $t->foreign('branch_id')->references('id')->on('branches');
            $t->foreign('category_id')->references('id')->on('expense_categories');
            $t->foreign('account_id')->references('id')->on('accounts');
            $t->foreign('user_id')->references('id')->on('users')->nullOnDelete();
        });

        // Day end (cash up). එක දවසක / shift එකක කිහිප පාරක් close කරන්න පුළුවන්
        Schema::create('day_ends', function (Blueprint $t) {
            $t->id();
            $t->string('close_no', 30)->unique();
            $t->unsignedBigInteger('branch_id');
            $t->unsignedBigInteger('closed_by')->nullable();
            $t->date('business_date');
            $t->timestamp('period_from');
            $t->timestamp('period_to');
            $t->decimal('cash_sales', 14, 2)->default(0);
            $t->decimal('card_sales', 14, 2)->default(0);
            $t->decimal('bank_sales', 14, 2)->default(0);
            $t->decimal('other_sales', 14, 2)->default(0);
            $t->decimal('credit_sales', 14, 2)->default(0);        // තොරතුරු සඳහා (cash නෙවෙයි)
            $t->decimal('void_cash', 14, 2)->default(0);
            $t->decimal('void_other', 14, 2)->default(0);
            $t->decimal('cash_refunds', 14, 2)->default(0);
            $t->decimal('other_refunds', 14, 2)->default(0);
            $t->decimal('customer_cash', 14, 2)->default(0);
            $t->decimal('customer_other', 14, 2)->default(0);
            $t->decimal('expected_cash', 14, 2)->default(0);       // මේ කාලයේ cash වෙනස
            $t->decimal('bank_net', 14, 2)->default(0);
            $t->decimal('cash_balance_before', 14, 2)->default(0);
            $t->decimal('counted_cash', 14, 2)->default(0);
            $t->decimal('variance', 14, 2)->default(0);
            $t->unsignedBigInteger('cash_account_id');
            $t->unsignedBigInteger('bank_account_id')->nullable();
            $t->string('notes', 255)->nullable();
            $t->timestamps();

            $t->index(['branch_id', 'id']);
            $t->foreign('branch_id')->references('id')->on('branches');
            $t->foreign('closed_by')->references('id')->on('users')->nullOnDelete();
            $t->foreign('cash_account_id')->references('id')->on('accounts');
            $t->foreign('bank_account_id')->references('id')->on('accounts');
        });

        // සාමාන්‍ය expense categories
        $now = now();
        foreach (['Rent', 'Electricity', 'Water', 'Salaries & Wages', 'Transport', 'Telephone / Internet',
                  'Repairs & Maintenance', 'Marketing', 'Bank Charges', 'Other'] as $n) {
            DB::table('expense_categories')->insert(['name' => $n, 'is_active' => true, 'created_at' => $now, 'updated_at' => $now]);
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('day_ends');
        Schema::dropIfExists('expenses');
        Schema::dropIfExists('expense_categories');
        Schema::dropIfExists('supplier_payment_items');
        Schema::dropIfExists('supplier_payments');
        Schema::dropIfExists('account_transactions');
        Schema::dropIfExists('accounts');
    }
};