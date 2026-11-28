<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

class ProduitsLiensSeeder extends Seeder
{
    public function run(): void
    {
        // Colonnes et tables détectées automatiquement
        $colFournisseur = Schema::hasColumn('produits', 'fournisseur_id') ? 'fournisseur_id' : null;

        $colType = null;
        foreach (['type_produit_id', 'type_id', 'types_produit_id'] as $c) {
            if (Schema::hasColumn('produits', $c)) {
                $colType = $c;
                break;
            }
        }

        $tableType = null;
        foreach (['type_produits', 'types_produits', 'types_produit', 'type_produit', 'types'] as $t) {
            if (Schema::hasTable($t)) {
                $tableType = $t;
                break;
            }
        }

        $colLabel = null;
        if ($tableType) {
            foreach (['nom', 'libelle', 'designation', 'name', 'intitule'] as $c) {
                if (Schema::hasColumn($tableType, $c)) {
                    $colLabel = $c;
                    break;
                }
            }
        }

        // Fournisseurs repérés par leur email (la table n'a pas de colonne code)
        $emails = [
            'F001' => 'contact@atlas-bureau.ma',
            'F002' => 'ventes@maroc-info.ma',
            'F003' => 'commandes@souss-papeterie.ma',
            'F004' => 'info@sahara-equip.ma',
            'F005' => 'achats@nord-electrique.ma',
            'F006' => 'ventes@agadir-hygiene.ma',
        ];

        $four = [];
        foreach ($emails as $code => $email) {
            $four[$code] = DB::table('fournisseurs')->where('email', $email)->value('id');
        }

        // Types existants, avec leur libellé simplifié (minuscules, sans accents)
        $types = collect();
        if ($tableType && $colLabel) {
            $types = DB::table($tableType)->get()->map(fn ($t) => [
                'id' => $t->id,
                'label' => Str::lower(Str::ascii((string) $t->{$colLabel})),
            ]);
        }

        $trouverType = function (array $mots) use ($types) {
            foreach ($types as $type) {
                foreach ($mots as $mot) {
                    if (str_contains($type['label'], $mot)) {
                        return $type['id'];
                    }
                }
            }

            return $types->first()['id'] ?? null;
        };

        // produit => [fournisseur, mots-clés pour trouver le type]
        $liens = [
            'P001' => ['F001', ['bureau', 'papeterie', 'fourniture']],
            'P002' => ['F001', ['bureau', 'papeterie', 'fourniture']],
            'P003' => ['F002', ['inform', 'techn', 'electron', 'consommable']],
            'P004' => ['F002', ['inform', 'techn', 'electron']],
            'P005' => ['F002', ['inform', 'techn', 'electron']],
            'P006' => ['F004', ['inform', 'techn', 'electron']],
            'P007' => ['F005', ['reseau', 'inform', 'techn', 'electr']],
            'P008' => ['F004', ['inform', 'techn', 'electron']],
            'P009' => ['F002', ['electr', 'eclairage', 'bureau', 'techn']],
            'P010' => ['F005', ['electr', 'materiel', 'techn']],
            'P011' => ['F006', ['hygi', 'entretien', 'nettoy']],
            'P012' => ['F006', ['hygi', 'entretien', 'nettoy']],
        ];

        foreach ($liens as $reference => [$codeFournisseur, $mots]) {
            $data = ['updated_at' => now()];

            if ($colFournisseur && $four[$codeFournisseur]) {
                $data[$colFournisseur] = $four[$codeFournisseur];
            }

            if ($colType) {
                $idType = $trouverType($mots);
                if ($idType) {
                    $data[$colType] = $idType;
                }
            }

            DB::table('produits')->where('reference', $reference)->update($data);
        }

        // Cohérence : CMD-2026-0004 commande P001 et P002, vendus par F001
        if ($four['F001']) {
            DB::table('commandes')->where('numero', 'CMD-2026-0004')->update(['fournisseur_id' => $four['F001']]);
            DB::table('factures')->where('numero', 'FAC-2026-0004')->update(['fournisseur_id' => $four['F001']]);
        }

        $this->command->info('Produits reliés. Colonne fournisseur : ' . ($colFournisseur ?? 'introuvable')
            . ' | colonne type : ' . ($colType ?? 'introuvable')
            . ' | table des types : ' . ($tableType ?? 'introuvable'));
    }
}