<?php

namespace App\Http\Controllers;

use App\Models\Produit;
use App\Services\ProduitService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ProduitController extends Controller
{
    public function __construct(private ProduitService $service)
    {
    }

    public function index(Request $request): JsonResponse
    {
        $produits = $this->service->lister(
            $request->only(['search', 'type_produit_id', 'fournisseur_id', 'statut']),
            (int) $request->get('per_page', 10)
        );

        return response()->json($produits);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'reference' => 'nullable|string|max:100|unique:produits,reference',
            'designation' => 'required|string|max:255',
            'type_produit_id' => 'required|exists:types_produits,id',
            'fournisseur_id' => 'nullable|exists:fournisseurs,id',
            'prix_reference' => 'required|numeric|min:0',
            'unite' => 'nullable|string|max:30',
            'description' => 'nullable|string',
            'statut' => 'nullable|in:actif,inactif',
        ]);

        return response()->json($this->service->creer($data), 201);
    }

    public function show(Produit $produit): JsonResponse
    {
        return response()->json($this->service->afficher($produit));
    }

    public function update(Request $request, Produit $produit): JsonResponse
    {
        $data = $request->validate([
            'reference' => ['nullable', 'string', 'max:100', Rule::unique('produits', 'reference')->ignore($produit->id)],
            'designation' => 'required|string|max:255',
            'type_produit_id' => 'required|exists:types_produits,id',
            'fournisseur_id' => 'nullable|exists:fournisseurs,id',
            'prix_reference' => 'required|numeric|min:0',
            'unite' => 'nullable|string|max:30',
            'description' => 'nullable|string',
            'statut' => 'nullable|in:actif,inactif',
        ]);

        return response()->json($this->service->modifier($produit, $data));
    }

    public function destroy(Produit $produit): JsonResponse
    {
        $this->service->supprimer($produit);

        return response()->json(['message' => 'Produit supprimé.']);
    }
}
