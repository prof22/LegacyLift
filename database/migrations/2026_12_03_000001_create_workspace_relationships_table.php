<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('workspace_relationships', function (Blueprint $table) {
            $table->id();
            $table->foreignId('workspace_id')->constrained()->cascadeOnDelete();
            $table->string('source_key');
            $table->string('target_key');
            $table->string('relationship_type', 32);
            $table->string('confidence', 16)->default('low');
            $table->timestamps();
            $table->unique(['workspace_id', 'source_key', 'target_key']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('workspace_relationships');
    }
};
