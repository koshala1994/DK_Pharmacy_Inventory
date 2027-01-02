<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('employees', function (Blueprint $t) {
            $t->id();
            $t->string('code', 20)->unique();
            $t->unsignedBigInteger('branch_id');
            $t->unsignedBigInteger('user_id')->nullable()->unique();
            $t->string('name', 150);
            $t->string('nic', 20)->nullable();
            $t->string('phone', 30)->nullable();
            $t->string('address', 255)->nullable();
            $t->string('designation', 80)->nullable();
            $t->date('joined_on')->nullable();
            $t->date('resigned_on')->nullable();
            $t->decimal('basic_salary', 12, 2)->default(0);
            $t->decimal('fixed_allowance', 12, 2)->default(0);
            $t->decimal('ot_rate', 10, 2)->nullable();          // Rs / hour. හිස් නම් basic/240 × 1.5
            $t->boolean('epf_applicable')->default(true);
            $t->string('epf_no', 30)->nullable();
            $t->string('bank_name', 100)->nullable();
            $t->string('bank_branch', 100)->nullable();
            $t->string('account_no', 40)->nullable();
            $t->string('emergency_name', 100)->nullable();
            $t->string('emergency_phone', 30)->nullable();
            $t->string('notes', 500)->nullable();
            $t->boolean('is_active')->default(true);
            $t->timestamps();

            $t->index(['branch_id', 'is_active']);
            $t->foreign('branch_id')->references('id')->on('branches');
            $t->foreign('user_id')->references('id')->on('users')->nullOnDelete();
        });

        Schema::create('attendances', function (Blueprint $t) {
            $t->id();
            $t->unsignedBigInteger('employee_id');
            $t->date('att_date');
            $t->string('status', 12);        // present half_day absent paid_leave no_pay_leave holiday
            $t->time('in_time')->nullable();
            $t->time('out_time')->nullable();
            $t->decimal('ot_hours', 4, 1)->default(0);
            $t->string('notes', 150)->nullable();
            $t->unsignedBigInteger('marked_by')->nullable();
            $t->timestamps();

            $t->unique(['employee_id', 'att_date']);
            $t->index('att_date');
            $t->foreign('employee_id')->references('id')->on('employees')->cascadeOnDelete();
            $t->foreign('marked_by')->references('id')->on('users')->nullOnDelete();
        });

        Schema::create('staff_advances', function (Blueprint $t) {
            $t->id();
            $t->string('adv_no', 30)->unique();
            $t->unsignedBigInteger('employee_id');
            $t->unsignedBigInteger('branch_id');
            $t->decimal('amount', 12, 2);
            $t->decimal('installment', 12, 2);                 // මාසයකට කපන ගාණ
            $t->decimal('balance', 12, 2);
            $t->date('issued_on');
            $t->unsignedBigInteger('account_id');
            $t->unsignedBigInteger('user_id')->nullable();
            $t->string('notes', 255)->nullable();
            $t->string('status', 10)->default('active');       // active | cleared | cancelled
            $t->timestamps();

            $t->index(['employee_id', 'status']);
            $t->foreign('employee_id')->references('id')->on('employees');
            $t->foreign('branch_id')->references('id')->on('branches');
            $t->foreign('account_id')->references('id')->on('accounts');
            $t->foreign('user_id')->references('id')->on('users')->nullOnDelete();
        });

        Schema::create('payroll_runs', function (Blueprint $t) {
            $t->id();
            $t->string('run_no', 30)->unique();
            $t->unsignedBigInteger('branch_id');
            $t->string('month', 7);                            // 2027-01
            $t->string('status', 10)->default('draft');        // draft | finalized | paid
            $t->decimal('gross_total', 14, 2)->default(0);
            $t->decimal('epf_employee_total', 14, 2)->default(0);
            $t->decimal('epf_employer_total', 14, 2)->default(0);
            $t->decimal('etf_total', 14, 2)->default(0);
            $t->decimal('advance_total', 14, 2)->default(0);
            $t->decimal('other_deductions_total', 14, 2)->default(0);
            $t->decimal('net_total', 14, 2)->default(0);
            $t->unsignedBigInteger('created_by')->nullable();
            $t->timestamp('finalized_at')->nullable();
            $t->unsignedBigInteger('finalized_by')->nullable();
            $t->timestamp('paid_at')->nullable();
            $t->unsignedBigInteger('paid_by')->nullable();
            $t->unsignedBigInteger('pay_account_id')->nullable();
            $t->date('pay_date')->nullable();
            $t->timestamp('remitted_at')->nullable();
            $t->unsignedBigInteger('remit_account_id')->nullable();
            $t->decimal('remit_amount', 14, 2)->default(0);
            $t->timestamps();

            $t->unique(['branch_id', 'month']);
            $t->foreign('branch_id')->references('id')->on('branches');
            $t->foreign('created_by')->references('id')->on('users')->nullOnDelete();
            $t->foreign('pay_account_id')->references('id')->on('accounts')->nullOnDelete();
            $t->foreign('remit_account_id')->references('id')->on('accounts')->nullOnDelete();
        });

        Schema::create('payroll_lines', function (Blueprint $t) {
            $t->id();
            $t->unsignedBigInteger('payroll_run_id');
            $t->unsignedBigInteger('employee_id');
            $t->string('emp_code', 20);
            $t->string('emp_name', 150);
            $t->string('designation', 80)->nullable();
            $t->string('epf_no', 30)->nullable();
            $t->boolean('epf_applicable')->default(true);
            $t->decimal('basic', 12, 2);
            $t->decimal('allowance', 12, 2)->default(0);
            $t->decimal('ot_rate', 10, 2)->default(0);
            $t->decimal('ot_hours', 6, 1)->default(0);
            $t->decimal('ot_amount', 12, 2)->default(0);
            $t->decimal('extra_allowance', 12, 2)->default(0);
            $t->decimal('no_pay_days', 4, 1)->default(0);
            $t->decimal('no_pay_deduction', 12, 2)->default(0);
            $t->decimal('gross', 12, 2)->default(0);
            $t->decimal('epf_base', 12, 2)->default(0);
            $t->decimal('epf_employee', 12, 2)->default(0);
            $t->decimal('epf_employer', 12, 2)->default(0);
            $t->decimal('etf', 12, 2)->default(0);
            $t->decimal('advance_deduction', 12, 2)->default(0);
            $t->json('advance_details')->nullable();           // [{advance_id, adv_no, amount}]
            $t->decimal('other_deductions', 12, 2)->default(0);
            $t->decimal('net', 12, 2)->default(0);
            $t->string('notes', 255)->nullable();
            $t->timestamps();

            $t->unique(['payroll_run_id', 'employee_id']);
            $t->foreign('payroll_run_id')->references('id')->on('payroll_runs')->cascadeOnDelete();
            $t->foreign('employee_id')->references('id')->on('employees');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('payroll_lines');
        Schema::dropIfExists('payroll_runs');
        Schema::dropIfExists('staff_advances');
        Schema::dropIfExists('attendances');
        Schema::dropIfExists('employees');
    }
};