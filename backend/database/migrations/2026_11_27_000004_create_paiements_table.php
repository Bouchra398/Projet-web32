<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('paiements', function (Blueprint $table) {
            if (! Schema::hasColumn('paiements', 'numero')) {
                $table->string('numero')->nullable()->unique()->after('id');
            }
            if (! Schema::hasColumn('paiements', 'statut')) {
                $table->enum('statut', ['valide', 'en_attente', 'annule'])->default('valide')->after('reference');
            }
            if (! Schema::hasColumn('paiements', 'remarques')) {
                $table->text('remarques')->nullable()->after('statut');
            }
        });
    }

    public function down(): void
    {
        Schema::table('paiements', function (Blueprint $table) {
            $columns = array_filter(
                ['numero', 'statut', 'remarques'],
                fn ($col) => Schema::hasColumn('paiements', $col)
            );
            if (! empty($columns)) {
                $table->dropColumn($columns);
            }
        });
    }
};
