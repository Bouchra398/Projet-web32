<?php

namespace App\Services;

use App\Models\Commande;
use App\Models\Facture;
use App\Models\Fournisseur;
use App\Models\Reception;
use Illuminate\Support\Facades\DB;

class DashboardService
{
    public function statistiques(): array
    {
        return [
            'total_fournisseurs' => Fournisseur::count(),
            'fournisseurs_actifs' => Fournisseur::where('statut', 'actif')->count(),
            'total_commandes' => Commande::count(),
            'total_receptions' => Reception::count(),
            'total_factures' => Facture::count(),
            'montant_commandes' => (float) Commande::sum('montant_total'),
            'montant_factures_ttc' => (float) Facture::sum('montant_ttc'),
            'montant_impaye' => (float) Facture::whereIn('statut', ['en_attente', 'en_retard'])->sum('montant_ttc'),
            'commandes_par_statut' => $this->compterParStatut(Commande::class),
            'factures_par_statut' => $this->compterParStatut(Facture::class),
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