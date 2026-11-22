<?php

namespace App\Services;

use App\Models\Reception;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;

class ReceptionService
{
    public function lister(array $filtres, int $parPage = 10): LengthAwarePaginator
    {
        $query = Reception::with('commande:id,numero,fournisseur_id', 'commande.fournisseur:id,nom');

        if (! empty($filtres['search'])) {
            $search = $filtres['search'];
            $query->where(function ($q) use ($search) {
                $q->where('numero', 'like', "%{$search}%")
                  ->orWhereHas('commande', function ($c) use ($search) {
                      $c->where('numero', 'like', "%{$search}%");
                  });
            });
        }

        if (! empty($filtres['statut'])) {
            $query->where('statut', $filtres['statut']);
        }

        if (! empty($filtres['commande_id'])) {
            $query->where('commande_id', $filtres['commande_id']);
        }

        return $query->orderByDesc('date_reception')->paginate($parPage);
    }

    public function creer(array $data, int $userId): Reception
    {
        return DB::transaction(function () use ($data, $userId) {
            $data['user_id'] = $userId;
            $data['numero'] = $this->genererNumero();

            $reception = Reception::create($data);
            $this->synchroniserCommande($reception);

            return $reception->load('commande:id,numero');
        });
    }

    public function afficher(Reception $reception): Reception
    {
        return $reception->load(['commande.fournisseur', 'user:id,name,role', 'factures']);
    }

    public function modifier(Reception $reception, array $data): Reception
    {
        return DB::transaction(function () use ($reception, $data) {
            $reception->update($data);
            $this->synchroniserCommande($reception);

            return $reception->load('commande:id,numero');
        });
    }

    public function supprimer(Reception $reception): void
    {
        $reception->delete();
    }

    private function genererNumero(): string
    {
        $annee = now()->year;
        $dernier = Reception::whereYear('created_at', $annee)->count() + 1;

        return sprintf('REC-%d-%04d', $annee, $dernier);
    }

    private function synchroniserCommande(Reception $reception): void
    {
        if ($reception->statut === 'complete') {
            $reception->commande()->update(['statut' => 'recue']);
        }
    }
}