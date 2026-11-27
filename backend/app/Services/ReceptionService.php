<?php

namespace App\Services;

use App\Models\Reception;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;

class ReceptionService
{
    public function lister(array $filtres, int $parPage = 10): LengthAwarePaginator
    {
        $query = Reception::with([
            'commande:id,numero,fournisseur_id',
            'commande.fournisseur:id,nom',
            'lignes.ligneCommande.produit:id,designation,reference,unite',
        ]);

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

        return $query->orderByDesc('date_reception')->orderByDesc('id')->paginate($parPage);
    }

    public function creer(array $data, int $userId): Reception
    {
        return DB::transaction(function () use ($data, $userId) {
            $lignesInput = $data['lignes'] ?? [];
            unset($data['lignes']);

            $data['user_id'] = $userId;
            $data['numero'] = $this->genererNumero();

            $reception = Reception::create($data);

            if (! empty($lignesInput)) {
                $reception->lignes()->createMany($lignesInput);
            }

            $this->synchroniserCommande($reception);

            return $reception->load([
                'commande:id,numero',
                'lignes.ligneCommande.produit:id,designation,reference,unite',
            ]);
        });
    }

    public function afficher(Reception $reception): Reception
    {
        return $reception->load([
            'commande.fournisseur',
            'user:id,name,role',
            'lignes.ligneCommande.produit',
            'factures',
        ]);
    }

    public function modifier(Reception $reception, array $data): Reception
    {
        return DB::transaction(function () use ($reception, $data) {
            $contientLignes = array_key_exists('lignes', $data);
            $lignesInput = $data['lignes'] ?? [];
            unset($data['lignes']);

            $reception->update($data);

            if ($contientLignes) {
                $reception->lignes()->delete();
                if (! empty($lignesInput)) {
                    $reception->lignes()->createMany($lignesInput);
                }
            }

            $this->synchroniserCommande($reception);

            return $reception->load([
                'commande:id,numero',
                'lignes.ligneCommande.produit:id,designation,reference,unite',
            ]);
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
        do {
            $numero = sprintf('REC-%d-%04d', $annee, $dernier);
            $dernier++;
        } while (Reception::where('numero', $numero)->exists());

        return $numero;
    }

    private function synchroniserCommande(Reception $reception): void
    {
        if ($reception->statut === 'complete') {
            $reception->commande()->update(['statut' => 'recue']);
        }
    }
}
