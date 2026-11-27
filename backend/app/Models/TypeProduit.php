<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class TypeProduit extends Model
{
    use HasFactory;

    protected $table = 'types_produits';

    protected $fillable = [
        'nom',
        'description',
    ];

    public function produits(): HasMany
    {
        return $this->hasMany(Produit::class, 'type_produit_id');
    }
}
