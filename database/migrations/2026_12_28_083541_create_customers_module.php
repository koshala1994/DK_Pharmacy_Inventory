<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('customers', function (Blueprint $t) {
            $t->id();
            $t->string('code', 20)->unique();
            $t->string('name', 150);
            $t->string('phone', 30)->nullable()->index();
            $t->string('email', 150)->nullable();
            $t->string('nic', 20)->nullable();
            $t->date('birthday')->nullable();
            $t->string('address', 255)->nullable();
            $t->text('notes')->nullable();
            $t->boolean('credit_allowed')->default(false);
            $t->decimal('credit_limit', 14, 2)->default(0);        // 0 = limit නැහැ (credit_allowed නම්)
            $t->unsignedSmallInteger('credit_days')->default(0);   // ගෙවන්න දෙන දවස් (තොරතුරු සඳහා)
            $t->decimal('balance', 14, 2)->default(0);             // + = customer ගෙවන්න තියෙන ගාණ, − = advance
            $t->boolean('is_active')->default(true);
            $t->timestamps();
            $t->softDeletes();
        });

        // Customer ledger: හැම වෙනසක්ම (+ හිඟ වැඩි වෙනවා, − අඩු වෙනවා)
        Schema::create('customer_ledger', function (Blueprint $t) {
            $t->id();
            $t->unsignedBigInteger('customer_id');
            $t->unsignedBigInteger('branch_id')->nullable();
            $t->unsignedBigInteger('user_id')->nullable();
            $t->string('type', 20);                 // sale_credit | payment | sale_void | sale_return | adjustment
            $t->decimal('amount', 14, 2);
            $t->decimal('balance_after', 14, 2);
            $t->string('ref_type', 20)->nullable();
            $t->unsignedBigInteger('ref_id')->nullable();
            $t->string('ref_no', 40)->nullable();
            $t->string('notes', 255)->nullable();
            $t->timestamps();

            $t->index(['customer_id', 'id']);
            $t->foreign('customer_id')->references('id')->on('customers');
            $t->foreign('branch_id')->references('id')->on('branches')->nullOnDelete();
            $t->foreign('user_id')->references('id')->on('users')->nullOnDelete();
        });

        Schema::create('customer_payments', function (Blueprint $t) {
            $t->id();
            $t->string('receipt_no', 30)->unique();
            $t->unsignedBigInteger('customer_id');
            $t->unsignedBigInteger('branch_id');
            $t->unsignedBigInteger('user_id')->nullable();
            $t->decimal('amount', 14, 2);
            $t->string('method', 10);               // cash | card | bank | other
            $t->string('reference', 60)->nullable();
            $t->string('notes', 255)->nullable();
            $t->timestamps();

            $t->foreign('customer_id')->references('id')->on('customers');
            $t->foreign('branch_id')->references('id')->on('branches');
            $t->foreign('user_id')->references('id')->on('users')->nullOnDelete();
        });

        // 'credit' payment method එක පිළිගන්න
        if (DB::getDriverName() === 'mysql') {
            DB::statement('ALTER TABLE sales MODIFY payment_method VARCHAR(10) NOT NULL');
        }

        Schema::table('sales', function (Blueprint $t) {
            $t->unsignedBigInteger('customer_id')->nullable()->after('terminal_id');
            $t->decimal('credit_amount', 14, 2)->default(0)->after('change_amount');

            $t->index('customer_id');
            $t->foreign('customer_id')->references('id')->on('customers')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('sales', function (Blueprint $t) {
            $t->dropForeign(['customer_id']);
            $t->dropIndex(['customer_id']);
            $t->dropColumn(['customer_id', 'credit_amount']);
        });
        Schema::dropIfExists('customer_payments');
        Schema::dropIfExists('customer_ledger');
        Schema::dropIfExists('customers');
    }
};