<?php

namespace App\Services;

use App\Models\Commande;
use App\Models\Produit;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;

class CommandeService
{
    public function lister(array $filtres, int $parPage = 10): LengthAwarePaginator
    {
        $query = Commande::with([
            'fournisseur:id,nom',
            'lignes.produit:id,designation,reference,type_produit_id,unite,prix_reference',
            'lignes.produit.typeProduit:id,nom',
        ]);

        if (! empty($filtres['search'])) {
            $search = $filtres['search'];
            $query->where(function ($q) use ($search) {
                $q->where('numero', 'like', "%{$search}%")
                  ->orWhereHas('fournisseur', function ($f) use ($search) {
                      $f->where('nom', 'like', "%{$search}%");
                  })
                  ->orWhereHas('lignes.produit', function ($p) use ($search) {
                      $p->where('designation', 'like', "%{$search}%")
                        ->orWhere('reference', 'like', "%{$search}%");
                  });
            });
        }

        if (! empty($filtres['statut'])) {
            $query->where('statut', $filtres['statut']);
        }

        if (! empty($filtres['fournisseur_id'])) {
            $query->where('fournisseur_id', $filtres['fournisseur_id']);
        }

        return $query->orderByDesc('date_commande')->orderByDesc('id')->paginate($parPage);
    }

    public function creer(array $data, int $userId): Commande
    {
        return DB::transaction(function () use ($data, $userId) {
            $lignesInput = $data['lignes'] ?? [];
            unset($data['lignes']);

            $lignesPreparees = $this->preparerLignes($lignesInput);
            if (! empty($lignesPreparees)) {
                $data['montant_total'] = collect($lignesPreparees)->sum('total_ligne');
            } else {
                $data['montant_total'] = $data['montant_total'] ?? 0;
            }

            $data['user_id'] = $userId;
            $data['numero'] = $this->genererNumero();

            $commande = Commande::create($data);

            if (! empty($lignesPreparees)) {
                $commande->lignes()->createMany($lignesPreparees);
            }

            return $commande->load([
                'fournisseur:id,nom',
                'lignes.produit:id,designation,reference,type_produit_id,unite,prix_reference',
                'lignes.produit.typeProduit:id,nom',
            ]);
        });
    }

    public function afficher(Commande $commande): Commande
    {
        return $commande->load([
            'fournisseur',
            'user:id,name,role',
            'lignes.produit.typeProduit',
            'receptions',
            'factures',
        ]);
    }

    public function modifier(Commande $commande, array $data): Commande
    {
        return DB::transaction(function () use ($commande, $data) {
            $contientLignes = array_key_exists('lignes', $data);
            $lignesInput = $data['lignes'] ?? [];
            unset($data['lignes']);

            if ($contientLignes) {
                $lignesPreparees = $this->preparerLignes($lignesInput);
                $commande->lignes()->delete();

                if (! empty($lignesPreparees)) {
                    $commande->lignes()->createMany($lignesPreparees);
                    $data['montant_total'] = collect($lignesPreparees)->sum('total_ligne');
                }
            }

            $commande->update($data);

            return $commande->load([
                'fournisseur:id,nom',
                'lignes.produit:id,designation,reference,type_produit_id,unite,prix_reference',
                'lignes.produit.typeProduit:id,nom',
            ]);
        });
    }

    public function supprimer(Commande $commande): void
    {
        $commande->delete();
    }

    private function preparerLignes(array $lignesInput): array
    {
        if (empty($lignesInput)) {
            return [];
        }

        $produitIds = collect($lignesInput)->pluck('produit_id')->unique()->all();
        $produits = Produit::whereIn('id', $produitIds)->get()->keyBy('id');

        $lignes = [];
        foreach ($lignesInput as $ligne) {
            $produit = $produits->get($ligne['produit_id']);
            if (! $produit) {
                continue;
            }

            $quantite = (int) $ligne['quantite'];
            $prixUnitaire = isset($ligne['prix_unitaire']) && $ligne['prix_unitaire'] !== ''
                ? (float) $ligne['prix_unitaire']
                : (float) $produit->prix_reference;

            $lignes[] = [
                'produit_id' => $produit->id,
                'quantite' => $quantite,
                'prix_unitaire' => round($prixUnitaire, 2),
                'total_ligne' => round($quantite * $prixUnitaire, 2),
            ];
        }

        return $lignes;
    }

    private function genererNumero(): string
    {
        $annee = now()->year;
        $dernier = Commande::whereYear('created_at', $annee)->count() + 1;
        do {
            $numero = sprintf('CMD-%d-%04d', $annee, $dernier);
            $dernier++;
        } while (Commande::where('numero', $numero)->exists());

        return $numero;
    }
}
