<?php

namespace App\Http\Controllers;

use App\Models\Commande;
use App\Services\CommandeService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CommandeController extends Controller
{
    public function __construct(private CommandeService $service)
    {
    }

    public function index(Request $request): JsonResponse
    {
        $commandes = $this->service->lister(
            $request->only(['search', 'statut', 'fournisseur_id']),
            (int) $request->get('per_page', 10)
        );

        return response()->json($commandes);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'fournisseur_id' => 'required|exists:fournisseurs,id',
            'date_commande' => 'required|date',
            'date_livraison_prevue' => 'nullable|date|after_or_equal:date_commande',
            'statut' => 'nullable|in:brouillon,envoyee,recue,annulee',
            'montant_total' => 'nullable|numeric|min:0',
            'remarques' => 'nullable|string',
            'lignes' => 'nullable|array',
            'lignes.*.produit_id' => 'required|exists:produits,id',
            'lignes.*.quantite' => 'required|integer|min:1',
            'lignes.*.prix_unitaire' => 'nullable|numeric|min:0',
        ]);

        $commande = $this->service->creer($data, $request->user()->id);

        return response()->json($commande, 201);
    }

    public function show(Commande $commande): JsonResponse
    {
        return response()->json($this->service->afficher($commande));
    }

    public function update(Request $request, Commande $commande): JsonResponse
    {
        $data = $request->validate([
            'fournisseur_id' => 'required|exists:fournisseurs,id',
            'date_commande' => 'required|date',
            'date_livraison_prevue' => 'nullable|date|after_or_equal:date_commande',
            'statut' => 'nullable|in:brouillon,envoyee,recue,annulee',
            'montant_total' => 'nullable|numeric|min:0',
            'remarques' => 'nullable|string',
            'lignes' => 'nullable|array',
            'lignes.*.produit_id' => 'required|exists:produits,id',
            'lignes.*.quantite' => 'required|integer|min:1',
            'lignes.*.prix_unitaire' => 'nullable|numeric|min:0',
        ]);

        return response()->json($this->service->modifier($commande, $data));
    }

    public function destroy(Commande $commande): JsonResponse
    {
        $this->service->supprimer($commande);

        return response()->json(['message' => 'Commande supprimée.']);
    }
}