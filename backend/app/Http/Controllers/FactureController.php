<?php

namespace App\Http\Controllers;

use App\Models\Facture;
use App\Services\FactureService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class FactureController extends Controller
{
    public function __construct(private FactureService $service)
    {
    }

    public function index(Request $request): JsonResponse
    {
        $factures = $this->service->lister(
            $request->only(['search', 'statut', 'fournisseur_id']),
            (int) $request->get('per_page', 10)
        );

        return response()->json($factures);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'commande_id' => 'required|exists:commandes,id',
            'reception_id' => 'nullable|exists:receptions,id',
            'fournisseur_id' => 'required|exists:fournisseurs,id',
            'date_facture' => 'required|date',
            'date_echeance' => 'nullable|date|after_or_equal:date_facture',
            'montant_ht' => 'required|numeric|min:0',
            'tva' => 'nullable|numeric|min:0|max:100',
            'statut' => 'nullable|in:en_attente,payee,en_retard,annulee',
        ]);

        return response()->json($this->service->creer($data), 201);
    }

    public function show(Facture $facture): JsonResponse
    {
        return response()->json($this->service->afficher($facture));
    }

    public function update(Request $request, Facture $facture): JsonResponse
    {
        $data = $request->validate([
            'commande_id' => 'required|exists:commandes,id',
            'reception_id' => 'nullable|exists:receptions,id',
            'fournisseur_id' => 'required|exists:fournisseurs,id',
            'date_facture' => 'required|date',
            'date_echeance' => 'nullable|date|after_or_equal:date_facture',
            'montant_ht' => 'required|numeric|min:0',
            'tva' => 'nullable|numeric|min:0|max:100',
            'statut' => 'nullable|in:en_attente,payee,en_retard,annulee',
        ]);

        return response()->json($this->service->modifier($facture, $data));
    }

    public function destroy(Facture $facture): JsonResponse
    {
        $this->service->supprimer($facture);

        return response()->json(['message' => 'Facture supprimée.']);
    }
}