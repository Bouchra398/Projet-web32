<?php

namespace App\Services;

use App\Models\TypeProduit;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Validation\ValidationException;

class TypeProduitService
{
    public function lister(): Collection
    {
        return TypeProduit::withCount('produits')
            ->orderBy('nom')
            ->get();
    }

    public function creer(array $data): TypeProduit
    {
        return TypeProduit::create($data)->loadCount('produits');
    }

    public function modifier(TypeProduit $typeProduit, array $data): TypeProduit
    {
        $typeProduit->update($data);

        return $typeProduit->loadCount('produits');
    }

    public function supprimer(TypeProduit $typeProduit): void
    {
        if ($typeProduit->produits()->exists()) {
            throw ValidationException::withMessages([
                'type_produit' => ['Impossible de supprimer ce type car il est associé à des produits.'],
            ]);
        }

        $typeProduit->delete();
    }
}
