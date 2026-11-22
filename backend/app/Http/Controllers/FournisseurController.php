<?php

namespace App\Http\Controllers;

use App\Models\Fournisseur;
use App\Services\FournisseurService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class FournisseurController extends Controller
{
    public function __construct(private FournisseurService $service)
    {
    }

    public function index(Request $request): JsonResponse
    {
        $fournisseurs = $this->service->lister(
            $request->only(['search', 'statut']),
            (int) $request->get('per_page', 10)
        );

        return response()->json($fournisseurs);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'nom' => 'required|string|max:255',
            'email' => 'required|email|unique:fournisseurs,email',
            'telephone' => 'nullable|string|max:20',
            'adresse' => 'nullable|string|max:255',
            'ville' => 'nullable|string|max:255',
            'statut' => 'nullable|in:actif,inactif',
        ]);

        return response()->json($this->service->creer($data), 201);
    }

    public function show(Fournisseur $fournisseur): JsonResponse
    {
        return response()->json($fournisseur);
    }

    public function update(Request $request, Fournisseur $fournisseur): JsonResponse
    {
        $data = $request->validate([
            'nom' => 'required|string|max:255',
            'email' => ['required', 'email', Rule::unique('fournisseurs', 'email')->ignore($fournisseur->id)],
            'telephone' => 'nullable|string|max:20',
            'adresse' => 'nullable|string|max:255',
            'ville' => 'nullable|string|max:255',
            'statut' => 'nullable|in:actif,inactif',
        ]);

        return response()->json($this->service->modifier($fournisseur, $data));
    }

    public function destroy(Fournisseur $fournisseur): JsonResponse
    {
        $this->service->supprimer($fournisseur);

        return response()->json(['message' => 'Fournisseur supprimé.']);
    }
}