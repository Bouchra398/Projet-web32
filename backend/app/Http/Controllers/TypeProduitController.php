<?php

namespace App\Http\Controllers;

use App\Models\TypeProduit;
use App\Services\TypeProduitService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class TypeProduitController extends Controller
{
    public function __construct(private TypeProduitService $service)
    {
    }

    public function index(): JsonResponse
    {
        return response()->json($this->service->lister());
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'nom' => 'required|string|max:255|unique:types_produits,nom',
            'description' => 'nullable|string',
        ]);

        return response()->json($this->service->creer($data), 201);
    }

    public function update(Request $request, TypeProduit $typeProduit): JsonResponse
    {
        $data = $request->validate([
            'nom' => ['required', 'string', 'max:255', Rule::unique('types_produits', 'nom')->ignore($typeProduit->id)],
            'description' => 'nullable|string',
        ]);

        return response()->json($this->service->modifier($typeProduit, $data));
    }

    public function destroy(TypeProduit $typeProduit): JsonResponse
    {
        $this->service->supprimer($typeProduit);

        return response()->json(['message' => 'Type de produit supprimé.']);
    }
}
