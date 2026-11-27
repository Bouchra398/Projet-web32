<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('produits', function (Blueprint $table) {
            if (! Schema::hasColumn('produits', 'type_produit_id')) {
                $table->foreignId('type_produit_id')
                    ->nullable()
                    ->after('designation')
                    ->constrained('types_produits')
                    ->nullOnDelete();
            }
            if (! Schema::hasColumn('produits', 'fournisseur_id')) {
                $table->foreignId('fournisseur_id')
                    ->nullable()
                    ->after('type_produit_id')
                    ->constrained('fournisseurs')
                    ->nullOnDelete();
            }
            if (! Schema::hasColumn('produits', 'description')) {
                $table->text('description')->nullable()->after('prix_reference');
            }
            if (! Schema::hasColumn('produits', 'statut')) {
                $table->enum('statut', ['actif', 'inactif'])->default('actif')->after('description');
            }
        });
    }

    public function down(): void
    {
        Schema::table('produits', function (Blueprint $table) {
            if (Schema::hasColumn('produits', 'fournisseur_id')) {
                $table->dropConstrainedForeignId('fournisseur_id');
            }
            if (Schema::hasColumn('produits', 'type_produit_id')) {
                $table->dropConstrainedForeignId('type_produit_id');
            }
            $columns = array_filter(
                ['description', 'statut'],
                fn ($col) => Schema::hasColumn('produits', $col)
            );
            if (! empty($columns)) {
                $table->dropColumn($columns);
            }
        });
    }
};
