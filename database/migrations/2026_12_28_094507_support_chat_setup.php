<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Settings → Company Profile (එක row එකක් විතරයි)
        Schema::create('companies', function (Blueprint $t) {
            $t->id();
            $t->string('name', 150);
            $t->string('contact_no', 30);
            $t->string('email', 150)->nullable();
            $t->string('address', 255)->nullable();
            $t->timestamps();
        });

        // කලින් (පරණ design එකේ) test tickets මැකිලා අලුත් structure එකෙන් ආයෙත් හැදෙනවා
        Schema::dropIfExists('support_tickets');

        Schema::create('support_tickets', function (Blueprint $t) {
            $t->id();
            $t->unsignedBigInteger('remote_ref')->nullable()->index();   // Support site එකේ job id
            $t->unsignedBigInteger('created_by');
            $t->unsignedBigInteger('location_id')->nullable();
            $t->text('message')->nullable();
            $t->boolean('has_audio')->default(false);
            $t->string('status', 20)->default('open');
            $t->unsignedTinyInteger('rating')->nullable();
            $t->text('feedback')->nullable();
            $t->timestamps();

            $t->index(['created_by', 'status']);
            $t->foreign('created_by')->references('id')->on('users')->cascadeOnDelete();
            $t->foreign('location_id')->references('id')->on('branches')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('support_tickets');
        Schema::dropIfExists('companies');
    }
};