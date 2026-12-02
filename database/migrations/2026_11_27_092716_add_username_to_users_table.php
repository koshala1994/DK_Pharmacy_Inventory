<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $t) {
            $t->string('username', 50)->nullable()->unique()->after('name');
        });

        // දැනට ඉන්න users ට email එකේ මුල් කොටසෙන් username එකක්
        $taken = [];
        foreach (DB::table('users')->orderBy('id')->get() as $u) {
            $base = strtolower(preg_replace('/[^A-Za-z0-9_.-]/', '', explode('@', $u->email)[0])) ?: 'user';
            $name = in_array($base, $taken) ? $base . $u->id : $base;
            $taken[] = $name;
            DB::table('users')->where('id', $u->id)->update(['username' => $name]);
        }
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $t) {
            $t->dropUnique(['username']);
            $t->dropColumn('username');
        });
    }
};