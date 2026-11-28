<?php

namespace App\Services;

use App\Models\Commande;
use App\Models\Facture;
use App\Models\Fournisseur;
use App\Models\Paiement;
use App\Models\Produit;
use App\Models\Reception;
use App\Models\TypeProduit;
use Illuminate\Support\Facades\DB;

class DashboardService
{
    public function statistiques(?string $role = null): array
    {
        if ($role === 'magasinier') {
            return $this->statsMagasinier();
        }

        if ($role === 'comptable') {
            return $this->statsComptable();
        }

        return $this->statsAcheteur();
    }

    private function statsAcheteur(): array
    {
        // Commandes par mois (6 derniers mois)
        $commandesParMois = Commande::select(
            DB::raw("DATE_FORMAT(date_commande, '%Y-%m') as mois"),
            DB::raw('COUNT(*) as total'),
            DB::raw('SUM(montant_total) as montant')
        )
            ->where('date_commande', '>=', now()->subMonths(6))
            ->groupBy('mois')
            ->orderBy('mois')
            ->get();

        // Répartition commandes par statut
        $commandesParStatut = $this->compterParStatut(Commande::class);

        return [
            'role' => 'acheteur',
            'total_fournisseurs' => Fournisseur::count(),
            'fournisseurs_actifs' => Fournisseur::where('statut', 'actif')->count(),
            'total_produits' => Produit::count(),
            'total_types_produits' => TypeProduit::count(),
            'total_commandes' => Commande::count(),
            'total_receptions' => Reception::count(),
            'commandes_en_cours' => Commande::whereIn('statut', ['brouillon', 'envoyee'])->count(),
            'montant_commandes' => (float) Commande::sum('montant_total'),
            'commandes_par_statut' => $commandesParStatut,
            'commandes_par_mois' => $commandesParMois,
            'top_fournisseurs' => $this->topFournisseurs(),
        ];
    }

    private function statsMagasinier(): array
    {
        $commandesARecevoir = Commande::with('fournisseur:id,nom')
            ->withCount('lignes')
            ->where('statut', 'envoyee')
            ->orderBy('date_livraison_prevue')
            ->take(6)
            ->get(['id', 'numero', 'fournisseur_id', 'date_commande', 'date_livraison_prevue', 'statut']);

        // Réceptions par mois (6 derniers mois)
        $receptionsParMois = Reception::select(
            DB::raw("DATE_FORMAT(date_reception, '%Y-%m') as mois"),
            DB::raw('COUNT(*) as total')
        )
            ->where('date_reception', '>=', now()->subMonths(6))
            ->groupBy('mois')
            ->orderBy('mois')
            ->get();

        // Répartition réceptions par statut
        $receptionsParStatut = $this->compterParStatut(Reception::class);

        return [
            'role' => 'magasinier',
            'total_produits' => Produit::where('statut', 'actif')->count(),
            'total_commandes' => Commande::count(),
            'commandes_a_recevoir_count' => Commande::where('statut', 'envoyee')->count(),
            'commandes_recues' => Commande::where('statut', 'recue')->count(),
            'total_receptions' => Reception::count(),
            'receptions_completes' => Reception::where('statut', 'complete')->count(),
            'receptions_partielles_ou_refusees' => Reception::whereIn('statut', ['partielle', 'refusee'])->count(),
            'receptions_par_statut' => $receptionsParStatut,
            'receptions_par_mois' => $receptionsParMois,
            'commandes_a_recevoir' => $commandesARecevoir,
        ];
    }

    private function statsComptable(): array
    {
        $facturesImpayees = Facture::whereIn('statut', ['en_attente', 'en_retard'])
            ->with('fournisseur:id,nom')
            ->withSum(['paiements as montant_paye' => fn ($q) => $q->where('statut', 'valide')], 'montant')
            ->orderBy('date_echeance')
            ->get(['id', 'numero', 'fournisseur_id', 'date_facture', 'date_echeance', 'montant_ttc', 'statut']);

        $montantImpaye = $facturesImpayees->sum(function ($facture) {
            return max(0, round((float) $facture->montant_ttc - (float) ($facture->montant_paye ?? 0), 2));
        });

        // Paiements par mois (6 derniers mois)
        $paiementsParMois = Paiement::select(
            DB::raw("DATE_FORMAT(date_paiement, '%Y-%m') as mois"),
            DB::raw('COUNT(*) as total'),
            DB::raw('SUM(montant) as montant')
        )
            ->where('statut', 'valide')
            ->where('date_paiement', '>=', now()->subMonths(6))
            ->groupBy('mois')
            ->orderBy('mois')
            ->get();

        // Répartition factures par statut
        $facturesParStatut = $this->compterParStatut(Facture::class);

        // Répartition paiements par mode
        $paiementsParMode = Paiement::where('statut', 'valide')
            ->select('mode_paiement', DB::raw('COUNT(*) as total'), DB::raw('SUM(montant) as montant'))
            ->groupBy('mode_paiement')
            ->get();

        return [
            'role' => 'comptable',
            'total_fournisseurs' => Fournisseur::count(),
            'total_commandes' => Commande::count(),
            'total_receptions' => Reception::count(),
            'total_factures' => Facture::count(),
            'factures_en_attente' => Facture::whereIn('statut', ['en_attente', 'en_retard'])->count(),
            'factures_payees' => Facture::where('statut', 'payee')->count(),
            'total_paiements' => Paiement::where('statut', 'valide')->count(),
            'montant_factures_ttc' => (float) Facture::sum('montant_ttc'),
            'montant_paye' => (float) Paiement::where('statut', 'valide')->sum('montant'),
            'montant_impaye' => round($montantImpaye, 2),
            'factures_par_statut' => $facturesParStatut,
            'paiements_par_mois' => $paiementsParMois,
            'paiements_par_mode' => $paiementsParMode,
            'factures_a_regler' => $facturesImpayees->take(6)->values(),
            'top_fournisseurs' => $this->topFournisseurs(),
        ];
    }

    private function compterParStatut(string $modele)
    {
        return $modele::select('statut', DB::raw('COUNT(*) as total'))
            ->groupBy('statut')
            ->pluck('total', 'statut');
    }

    private function topFournisseurs()
    {
        return Fournisseur::withCount('commandes')
            ->withSum('commandes', 'montant_total')
            ->orderByDesc('commandes_sum_montant_total')
            ->take(5)
            ->get(['id', 'nom']);
    }
}
