<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class WorkspaceField extends Model
{
    use HasFactory;

    protected $fillable = [
        'workspace_id',
        'key',
        'label',
        'data_type',
        'is_required',
        'is_display',
        'is_auto_increment',
        'position',
    ];

    protected $casts = [
        'is_required' => 'boolean',
        'is_display' => 'boolean',
        'is_auto_increment' => 'boolean',
        'position' => 'integer',
        'created_at' => 'datetime',
        'updated_at' => 'datetime',
    ];

    public function workspace(): BelongsTo
    {
        return $this->belongsTo(Workspace::class);
    }
}
