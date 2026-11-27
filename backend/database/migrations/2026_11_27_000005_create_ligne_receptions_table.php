<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('ligne_receptions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('reception_id')->constrained('receptions')->cascadeOnDelete();
            $table->foreignId('ligne_commande_id')->constrained('commande_lignes')->cascadeOnDelete();
            $table->unsignedInteger('quantite_recue')->default(0);
            $table->enum('etat', ['conforme', 'partielle', 'endommagee', 'manquante'])->default('conforme');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('ligne_receptions');
    }
};
