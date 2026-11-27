<?php

namespace App\Services;

use App\Models\Produit;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Validation\ValidationException;

class ProduitService
{
    public function lister(array $filtres, int $parPage = 10): LengthAwarePaginator
    {
        $query = Produit::with(['typeProduit:id,nom', 'fournisseur:id,nom']);

        if (! empty($filtres['search'])) {
            $search = $filtres['search'];
            $query->where(function ($q) use ($search) {
                $q->where('designation', 'like', "%{$search}%")
                  ->orWhere('reference', 'like', "%{$search}%")
                  ->orWhere('description', 'like', "%{$search}%")
                  ->orWhereHas('typeProduit', function ($t) use ($search) {
                      $t->where('nom', 'like', "%{$search}%");
                  });
            });
        }

        if (! empty($filtres['type_produit_id'])) {
            $query->where('type_produit_id', $filtres['type_produit_id']);
        }

        if (! empty($filtres['fournisseur_id'])) {
            $query->where('fournisseur_id', $filtres['fournisseur_id']);
        }

        if (! empty($filtres['statut'])) {
            $query->where('statut', $filtres['statut']);
        }

        return $query->orderBy('designation')->paginate($parPage);
    }

    public function creer(array $data): Produit
    {
        if (empty($data['reference'])) {
            $data['reference'] = $this->genererReference();
        }

        $produit = Produit::create($data);

        return $produit->load(['typeProduit:id,nom', 'fournisseur:id,nom']);
    }

    public function afficher(Produit $produit): Produit
    {
        return $produit->load(['typeProduit', 'fournisseur']);
    }

    public function modifier(Produit $produit, array $data): Produit
    {
        if (empty($data['reference'])) {
            $data['reference'] = $produit->reference;
        }

        $produit->update($data);

        return $produit->load(['typeProduit:id,nom', 'fournisseur:id,nom']);
    }

    public function supprimer(Produit $produit): void
    {
        if ($produit->lignesCommande()->exists()) {
            throw ValidationException::withMessages([
                'produit' => ['Impossible de supprimer ce produit car il figure dans des commandes.'],
            ]);
        }

        $produit->delete();
    }

    private function genererReference(): string
    {
        $compteur = (int) Produit::max('id') + 1;
        do {
            $reference = sprintf('PRD-%04d', $compteur);
            $compteur++;
        } while (Produit::where('reference', $reference)->exists());

        return $reference;
    }
}
