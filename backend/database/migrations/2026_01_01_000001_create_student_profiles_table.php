<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('student_profiles', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->unique()->constrained('users')->cascadeOnDelete();
            $table->string('nim', 30);
            $table->string('university', 150);
            $table->string('faculty', 150)->nullable();
            $table->string('major', 150);
            $table->year('entry_year')->nullable();
            $table->string('campus_email', 190)->nullable();

            $table->string('ktm_path', 255);
            $table->string('selfie_path', 255);

            $table->string('bank_name', 60)->nullable();
            $table->string('account_number', 255)->nullable();
            $table->string('account_holder', 120)->nullable();

            $table->enum('verification_status', ['pending', 'approved', 'rejected'])
                ->default('pending')
                ->index('student_profiles_status_index');
            $table->string('rejection_reason', 500)->nullable();
            $table->foreignId('reviewed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('reviewed_at')->nullable();

            $table->timestamps();
            $table->unique(['university', 'nim'], 'student_profiles_nim_univ_unique');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('student_profiles');
    }
};
