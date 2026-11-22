<?php

namespace App\Services;

use App\Models\Fournisseur;
use Illuminate\Pagination\LengthAwarePaginator;

class FournisseurService
{
    public function lister(array $filtres, int $parPage = 10): LengthAwarePaginator
    {
        $query = Fournisseur::query();

        if (! empty($filtres['search'])) {
            $search = $filtres['search'];
            $query->where(function ($q) use ($search) {
                $q->where('nom', 'like', "%{$search}%")
                  ->orWhere('email', 'like', "%{$search}%")
                  ->orWhere('ville', 'like', "%{$search}%");
            });
        }

        if (! empty($filtres['statut'])) {
            $query->where('statut', $filtres['statut']);
        }

        return $query->orderBy('nom')->paginate($parPage);
    }

    public function creer(array $data): Fournisseur
    {
        return Fournisseur::create($data);
    }

    public function modifier(Fournisseur $fournisseur, array $data): Fournisseur
    {
        $fournisseur->update($data);

        return $fournisseur;
    }

    public function supprimer(Fournisseur $fournisseur): void
    {
        $fournisseur->delete();
    }
}