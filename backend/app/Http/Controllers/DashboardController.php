<?php

namespace App\Http\Controllers;

use App\Services\DashboardService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    public function __construct(private DashboardService $service)
    {
    }

    public function stats(Request $request): JsonResponse
    {
        return response()->json(
            $this->service->statistiques($request->user()?->role)
        );
    }
}
