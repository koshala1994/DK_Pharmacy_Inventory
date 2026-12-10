<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        // Settings > Company details (ekama row ekak)
        Schema::create('company_profiles', function (Blueprint $t) {
            $t->id();
            $t->string('name');
            $t->string('contact');
            $t->string('email')->nullable();
            $t->timestamps();
        });

        // Company ekata locations godak
        Schema::create('company_locations', function (Blueprint $t) {
            $t->id();
            $t->foreignId('company_profile_id')->constrained()->cascadeOnDelete();
            $t->string('name');
            $t->string('address')->nullable();
            $t->timestamps();
        });

        // Support requests (server eke save wenawa => job id conflict wenne na)
        Schema::create('support_jobs', function (Blueprint $t) {
            $t->id();
            $t->string('code')->unique();               // JOB-0001
            $t->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $t->string('company');
            $t->string('location');
            $t->string('address')->nullable();
            $t->string('contact');
            $t->text('message')->nullable();
            $t->string('voice_path')->nullable();
            $t->unsignedSmallInteger('voice_seconds')->default(0);
            $t->string('status')->default('Open');      // Open | Resolved | Closed
            $t->timestamp('resolved_at')->nullable();
            $t->unsignedTinyInteger('rating')->nullable();
            $t->text('feedback_comment')->nullable();
            $t->timestamp('feedback_at')->nullable();
            $t->timestamps();

            $t->index(['user_id', 'status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('support_jobs');
        Schema::dropIfExists('company_locations');
        Schema::dropIfExists('company_profiles');
    }
};