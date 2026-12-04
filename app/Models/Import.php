<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Import extends Model
{
    use HasFactory;

    protected $fillable = [
        'workspace_id',
        'user_id',
        'original_filename',
        'stored_path',
        'status',
        'row_count',
        'error_count',
        'headers',
        'original_headers',
        'data',
        'warnings',
    ];

    protected $casts = [
        'status' => 'string',
        'row_count' => 'integer',
        'error_count' => 'integer',
        'warnings' => 'array',
        'headers' => 'array',
        'original_headers' => 'array',
        'data' => 'array',
        'created_at' => 'datetime',
        'updated_at' => 'datetime',
    ];

    public function workspace(): BelongsTo
    {
        return $this->belongsTo(Workspace::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
