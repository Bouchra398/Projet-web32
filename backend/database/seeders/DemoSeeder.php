<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class DemoSeeder extends Seeder
{
    /**
     * Insère une ligne en ignorant les colonnes qui n'existent pas dans la table.
     */
    private function inserer(string $table, array $data): void
    {
        $colonnes = array_flip(Schema::getColumnListing($table));
        DB::table($table)->insertOrIgnore(array_intersect_key($data, $colonnes));
    }

    public function run(): void
    {
        $now = now();
        $horodatage = ['created_at' => $now, 'updated_at' => $now];

        $tableLignesCommande = Schema::hasTable('commande_lignes') ? 'commande_lignes' : 'ligne_commandes';

        // 1. Utilisateurs : on utilise les comptes déjà présents dans la base
        $premierUtilisateur = DB::table('users')->orderBy('id')->value('id');

        $acheteur = DB::table('users')->where('role', 'acheteur')->value('id') ?? $premierUtilisateur;
        $magasinier = DB::table('users')->where('role', 'magasinier')->value('id') ?? $premierUtilisateur;
        $comptable = DB::table('users')->where('role', 'comptable')->value('id') ?? $premierUtilisateur;

        // 2. Fournisseurs
        $fournisseurs = [
            ['F001', 'Atlas Fournitures de Bureau', 'Bd Zerktouni, n° 120', 'Casablanca', '0522334455', 'contact@atlas-bureau.ma', '001234567000011', 30, 'actif'],
            ['F002', 'Maroc Informatique Distribution', 'Av. Mohammed V, n° 45', 'Rabat', '0537223344', 'ventes@maroc-info.ma', '001345678000022', 45, 'actif'],
            ['F003', 'Souss Papeterie', 'Rue des Orangers, n° 8', 'Agadir', '0528334455', 'commandes@souss-papeterie.ma', '001456789000033', 30, 'actif'],
            ['F004', 'Sahara Équipements Industriels', 'Zone industrielle Sidi Ghanem', 'Marrakech', '0524334466', 'info@sahara-equip.ma', '001567890000044', 60, 'actif'],
            ['F005', 'Nord Matériel Électrique', 'Zone franche, lot 12', 'Tanger', '0539334477', 'achats@nord-electrique.ma', '001678901000055', 45, 'actif'],
            ['F006', 'Agadir Hygiène et Entretien', 'Quartier Industriel, n° 27', 'Agadir', '0528445566', 'ventes@agadir-hygiene.ma', '001789012000066', 30, 'inactif'],
        ];

        $four = [];

        foreach ($fournisseurs as [$code, $nom, $adresse, $ville, $tel, $email, $ice, $delai, $statut]) {
            $this->inserer('fournisseurs', array_merge([
                'code' => $code,
                'nom' => $nom,
                'adresse' => $adresse,
                'ville' => $ville,
                'telephone' => $tel,
                'email' => $email,
                'ice' => $ice,
                'delai_paiement' => $delai,
                'statut' => $statut,
            ], $horodatage));

            $four[$code] = DB::table('fournisseurs')->where('email', $email)->value('id');
        }

        // 3. Produits
        $produits = [
            ['P001', 'Ramette papier A4 80g', 'ramette', 38.00],
            ['P002', 'Stylo bille bleu (boîte de 50)', 'boîte', 45.00],
            ['P003', 'Cartouche d\'encre HP 305', 'unité', 189.00],
            ['P004', 'Clé USB 32 Go', 'unité', 55.00],
            ['P005', 'Souris sans fil', 'unité', 79.00],
            ['P006', 'Clavier USB AZERTY', 'unité', 99.00],
            ['P007', 'Câble réseau RJ45 Cat6 (5 m)', 'unité', 25.00],
            ['P008', 'Écran 24 pouces Full HD', 'unité', 1290.00],
            ['P009', 'Lampe de bureau LED', 'unité', 120.00],
            ['P010', 'Rallonge électrique 5 prises', 'unité', 65.00],
            ['P011', 'Gel hydroalcoolique 500 ml', 'flacon', 22.00],
            ['P012', 'Papier hygiénique (carton de 48 rouleaux)', 'carton', 95.00],
        ];

        $prod = [];

        foreach ($produits as [$ref, $designation, $unite, $prix]) {
            $this->inserer('produits', array_merge([
                'reference' => $ref,
                'designation' => $designation,
                'nom' => $designation,
                'unite' => $unite,
                'prix_reference' => $prix,
                'prix_unitaire' => $prix,
            ], $horodatage));

            if (Schema::hasColumn('produits', 'reference')) {
                $prod[$ref] = DB::table('produits')->where('reference', $ref)->value('id');
            } elseif (Schema::hasColumn('produits', 'designation')) {
                $prod[$ref] = DB::table('produits')->where('designation', $designation)->value('id');
            } else {
                $prod[$ref] = DB::table('produits')->where('nom', $designation)->value('id');
            }
        }

        // 4. Commandes et lignes de commande
        $commandes = [
            ['CMD-2026-0002', 'F001', '2026-09-03', '2026-09-10', 'recue', [['P001', 50, 36.00], ['P002', 20, 44.00]]],
            ['CMD-2026-0003', 'F002', '2026-09-15', '2026-09-25', 'recue', [['P003', 6, 185.00], ['P004', 15, 52.00], ['P005', 10, 75.00]]],
            ['CMD-2026-0004', 'F003', '2026-10-02', '2026-10-09', 'recue', [['P001', 80, 37.50], ['P002', 30, 43.00]]],
            ['CMD-2026-0005', 'F004', '2026-10-14', '2026-10-30', 'recue', [['P008', 5, 1250.00], ['P006', 5, 95.00]]],
            ['CMD-2026-0006', 'F005', '2026-10-28', '2026-11-08', 'envoyee', [['P010', 20, 62.00], ['P007', 40, 24.00]]],
            ['CMD-2026-0007', 'F002', '2026-11-05', '2026-11-15', 'envoyee', [['P004', 25, 51.00], ['P009', 8, 115.00]]],
            ['CMD-2026-0008', 'F006', '2026-11-12', '2026-11-20', 'brouillon', [['P011', 30, 21.00], ['P012', 10, 92.00]]],
            ['CMD-2026-0009', 'F001', '2026-11-18', '2026-11-26', 'annulee', [['P001', 100, 36.00]]],
        ];

        foreach ($commandes as [$numero, $codeF, $date, $livraison, $statut, $lignes]) {
            $total = collect($lignes)->sum(fn ($l) => $l[1] * $l[2]);

            $this->inserer('commandes', array_merge([
                'numero' => $numero,
                'fournisseur_id' => $four[$codeF],
                'user_id' => $acheteur,
                'utilisateur_id' => $acheteur,
                'date_commande' => $date,
                'date_livraison_prevue' => $livraison,
                'statut' => $statut,
                'montant_total' => $total,
            ], $horodatage));

            $commandeId = DB::table('commandes')->where('numero', $numero)->value('id');

            if (DB::table($tableLignesCommande)->where('commande_id', $commandeId)->exists()) {
                continue;
            }

            foreach ($lignes as [$ref, $quantite, $prix]) {
                $this->inserer($tableLignesCommande, array_merge([
                    'commande_id' => $commandeId,
                    'produit_id' => $prod[$ref],
                    'quantite' => $quantite,
                    'prix_unitaire' => $prix,
                    'total_ligne' => $quantite * $prix,
                ], $horodatage));
            }
        }

        // 5. Réceptions et lignes de réception
        $receptions = [
            ['REC-2026-0002', 'CMD-2026-0002', '2026-09-10', 'complete'],
            ['REC-2026-0003', 'CMD-2026-0003', '2026-09-26', 'complete'],
            ['REC-2026-0004', 'CMD-2026-0004', '2026-10-09', 'complete'],
            ['REC-2026-0005', 'CMD-2026-0005', '2026-10-31', 'complete'],
            ['REC-2026-0006', 'CMD-2026-0006', '2026-11-09', 'partielle'],
        ];

        foreach ($receptions as [$numero, $numeroCommande, $date, $statut]) {
            $commandeId = DB::table('commandes')->where('numero', $numeroCommande)->value('id');

            $this->inserer('receptions', array_merge([
                'numero' => $numero,
                'commande_id' => $commandeId,
                'user_id' => $magasinier,
                'utilisateur_id' => $magasinier,
                'date_reception' => $date,
                'statut' => $statut,
            ], $horodatage));

            $receptionId = DB::table('receptions')->where('numero', $numero)->value('id');

            if (! Schema::hasTable('ligne_receptions')
                || DB::table('ligne_receptions')->where('reception_id', $receptionId)->exists()) {
                continue;
            }

            $lignes = DB::table($tableLignesCommande)->where('commande_id', $commandeId)->get();

            foreach ($lignes as $ligne) {
                $this->inserer('ligne_receptions', array_merge([
                    'reception_id' => $receptionId,
                    'commande_ligne_id' => $ligne->id,
                    'ligne_commande_id' => $ligne->id,
                    'quantite_recue' => $statut === 'complete'
                        ? $ligne->quantite
                        : (int) floor($ligne->quantite * 0.6),
                    'etat' => 'conforme',
                ], $horodatage));
            }
        }

        // 6. Factures
        $factures = [
            ['FAC-2026-0002', 'CMD-2026-0002', 'REC-2026-0002', '2026-09-12', '2026-10-12', 'payee'],
            ['FAC-2026-0003', 'CMD-2026-0003', 'REC-2026-0003', '2026-09-28', '2026-10-28', 'payee'],
            ['FAC-2026-0004', 'CMD-2026-0004', 'REC-2026-0004', '2026-10-12', '2026-11-11', 'en_retard'],
            ['FAC-2026-0005', 'CMD-2026-0005', 'REC-2026-0005', '2026-11-02', '2026-12-17', 'en_attente'],
        ];

        foreach ($factures as [$numero, $numeroCommande, $numeroReception, $date, $echeance, $statut]) {
            $commande = DB::table('commandes')->where('numero', $numeroCommande)->first();
            $receptionId = DB::table('receptions')->where('numero', $numeroReception)->value('id');
            $ht = (float) $commande->montant_total;

            $this->inserer('factures', array_merge([
                'numero' => $numero,
                'commande_id' => $commande->id,
                'reception_id' => $receptionId,
                'fournisseur_id' => $commande->fournisseur_id,
                'date_facture' => $date,
                'date_echeance' => $echeance,
                'montant_ht' => $ht,
                'tva' => 20,
                'montant_ttc' => round($ht * 1.2, 2),
                'statut' => $statut,
            ], $horodatage));
        }

        // 7. Paiements (pour les factures payées)
        $paiements = [
            ['FAC-2026-0002', '2026-10-05', 'virement', 'VIR-2026-001'],
            ['FAC-2026-0003', '2026-10-20', 'cheque', 'CHQ-784512'],
        ];

        foreach ($paiements as [$numeroFacture, $date, $mode, $reference]) {
            $facture = DB::table('factures')->where('numero', $numeroFacture)->first();

            if (! $facture || DB::table('paiements')->where('facture_id', $facture->id)->exists()) {
                continue;
            }

            $this->inserer('paiements', array_merge([
                'facture_id' => $facture->id,
                'user_id' => $comptable,
                'utilisateur_id' => $comptable,
                'date_paiement' => $date,
                'montant' => $facture->montant_ttc,
                'mode_paiement' => $mode,
                'reference' => $reference,
            ], $horodatage));
        }
    }
}