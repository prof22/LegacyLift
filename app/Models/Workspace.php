<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Workspace extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'name',
        'description',
        'source_filename',
        'status',
        'domain',
        'domain_config',
        'view_preferences',
        'archived_at',
    ];

    protected $casts = [
        'status' => 'string',
        'domain' => 'string',
        'domain_config' => 'array',
        'view_preferences' => 'array',
        'archived_at' => 'datetime',
        'created_at' => 'datetime',
        'updated_at' => 'datetime',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function fields(): HasMany
    {
        return $this->hasMany(WorkspaceField::class);
    }

    public function records(): HasMany
    {
        return $this->hasMany(WorkspaceRecord::class);
    }

    public function imports(): HasMany
    {
        return $this->hasMany(Import::class);
    }

    public function relationships(): HasMany
    {
        return $this->hasMany(WorkspaceRelationship::class);
    }

    public function activityLogs(): HasMany
    {
        return $this->hasMany(WorkspaceActivityLog::class)->orderByDesc('created_at');
    }

    public function getRecordCountAttribute(): int
    {
        return $this->records()->count();
    }

    public function getFieldCountAttribute(): int
    {
        return $this->fields()->count();
    }
}
