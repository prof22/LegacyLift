<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class WorkspaceRelationship extends Model
{
    protected $fillable = ['workspace_id', 'source_key', 'target_key', 'relationship_type', 'confidence'];

    public function workspace(): BelongsTo
    {
        return $this->belongsTo(Workspace::class);
    }
}
