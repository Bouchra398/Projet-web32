<?php

namespace App\Services;

use App\Models\Commande;
use Illuminate\Pagination\LengthAwarePaginator;

class CommandeService
{
    public function lister(array $filtres, int $parPage = 10): LengthAwarePaginator
    {
        $query = Commande::with('fournisseur:id,nom');

        if (! empty($filtres['search'])) {
            $search = $filtres['search'];
            $query->where(function ($q) use ($search) {
                $q->where('numero', 'like', "%{$search}%")
                  ->orWhereHas('fournisseur', function ($f) use ($search) {
                      $f->where('nom', 'like', "%{$search}%");
                  });
            });
        }

        if (! empty($filtres['statut'])) {
            $query->where('statut', $filtres['statut']);
        }

        if (! empty($filtres['fournisseur_id'])) {
            $query->where('fournisseur_id', $filtres['fournisseur_id']);
        }

        return $query->orderByDesc('date_commande')->paginate($parPage);
    }

    public function creer(array $data, int $userId): Commande
    {
        $data['user_id'] = $userId;
        $data['numero'] = $this->genererNumero();

        $commande = Commande::create($data);

        return $commande->load('fournisseur:id,nom');
    }

    public function afficher(Commande $commande): Commande
    {
        return $commande->load(['fournisseur', 'user:id,name,role', 'receptions', 'factures']);
    }

    public function modifier(Commande $commande, array $data): Commande
    {
        $commande->update($data);

        return $commande->load('fournisseur:id,nom');
    }

    public function supprimer(Commande $commande): void
    {
        $commande->delete();
    }

    private function genererNumero(): string
    {
        $annee = now()->year;
        $dernier = Commande::whereYear('created_at', $annee)->count() + 1;

        return sprintf('CMD-%d-%04d', $annee, $dernier);
    }
}