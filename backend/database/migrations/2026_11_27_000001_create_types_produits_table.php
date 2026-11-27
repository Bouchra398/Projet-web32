<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('types_produits', function (Blueprint $table) {
            $table->id();
            $table->string('nom')->unique();
            $table->text('description')->nullable();
            $table->timestamps();
        });

        $now = now();
        $defauts = [
            ['nom' => 'Informatique & Bureautique', 'description' => 'Ordinateurs, imprimantes, périphériques et logiciels'],
            ['nom' => 'Fournitures de bureau', 'description' => 'Papeterie, classeurs, stylos et consommables bureau'],
            ['nom' => 'Mobilier', 'description' => 'Bureaux, chaises, armoires et aménagement'],
            ['nom' => 'Matériel technique', 'description' => 'Outillage, pièces détachées et équipements techniques'],
            ['nom' => 'Consommables', 'description' => 'Cartouches, papier, produits d\'entretien'],
            ['nom' => 'Équipement de sécurité', 'description' => 'EPI, caméras, extincteurs et signalisation'],
        ];

        foreach ($defauts as $type) {
            DB::table('types_produits')->insert([
                'nom' => $type['nom'],
                'description' => $type['description'],
                'created_at' => $now,
                'updated_at' => $now,
            ]);
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('types_produits');
    }
};
