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
        Schema::create('workspace_fields', function (Blueprint $table) {
            $table->id();
            $table->foreignId('workspace_id')->constrained()->cascadeOnDelete();
            $table->string('key'); // safe unique internal key within workspace
            $table->string('label'); // display label
            $table->enum('data_type', ['text', 'number', 'currency', 'date', 'boolean', 'email', 'phone'])->default('text');
            $table->boolean('is_required')->default(false);
            $table->boolean('is_display')->default(false); // display field for record identification
            $table->integer('position')->default(0);
            $table->timestamps();

            $table->unique(['workspace_id', 'key']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('workspace_fields');
    }
};
