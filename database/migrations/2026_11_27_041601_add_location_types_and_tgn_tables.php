<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('branches', function (Blueprint $t) {
            $t->string('type', 15)->default('branch');          // warehouse | branch
            $t->unsignedBigInteger('warehouse_id')->nullable(); // branch එක බඩු ගන්න warehouse එක
            $t->foreign('warehouse_id')->references('id')->on('branches')->nullOnDelete();
        });

        // දැනට stock තියෙන MAIN එක warehouse එකක් කරනවා
        DB::table('branches')->where('code', 'MAIN')->update(['type' => 'warehouse']);

        Schema::create('transfer_notes', function (Blueprint $t) {
            $t->id();
            $t->string('tgn_no', 30)->unique();
            $t->unsignedBigInteger('from_branch_id');
            $t->unsignedBigInteger('to_branch_id');
            $t->string('status', 15)->default('pending');   // pending | accepted | rejected | cancelled
            $t->string('notes', 500)->nullable();
            $t->string('reject_reason', 500)->nullable();
            $t->unsignedBigInteger('created_by')->nullable();
            $t->unsignedBigInteger('resolved_by')->nullable();
            $t->timestamp('resolved_at')->nullable();
            $t->timestamps();

            $t->foreign('from_branch_id')->references('id')->on('branches')->cascadeOnDelete();
            $t->foreign('to_branch_id')->references('id')->on('branches')->cascadeOnDelete();
            $t->foreign('created_by')->references('id')->on('users')->nullOnDelete();
            $t->foreign('resolved_by')->references('id')->on('users')->nullOnDelete();
        });

        Schema::create('transfer_note_items', function (Blueprint $t) {
            $t->id();
            $t->unsignedBigInteger('transfer_note_id');
            $t->unsignedBigInteger('product_id');
            $t->unsignedBigInteger('source_batch_id');
            $t->string('batch_no', 50);
            $t->date('expiry_date');
            $t->integer('qty');
            $t->decimal('cost_price', 12, 2);
            $t->decimal('selling_price', 12, 2);
            $t->timestamps();

            $t->foreign('transfer_note_id')->references('id')->on('transfer_notes')->cascadeOnDelete();
            $t->foreign('product_id')->references('id')->on('products')->cascadeOnDelete();
            $t->foreign('source_batch_id')->references('id')->on('product_batches')->cascadeOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('transfer_note_items');
        Schema::dropIfExists('transfer_notes');
        Schema::table('branches', function (Blueprint $t) {
            $t->dropForeign(['warehouse_id']);
            $t->dropColumn(['type', 'warehouse_id']);
        });
    }
};