<?php

use Illuminate\Database\Migrations\Migration;

return new class extends Migration
{
    public function up(): void
    {
        // La table commande_lignes existe déjà via 2026_11_22_000002_create_commande_lignes_table.
    }

    public function down(): void
    {
        // Rien à annuler ici.
    }
};
