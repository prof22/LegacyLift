<?php

namespace App\Policies;

use App\Models\WorkspaceRecord;
use App\Models\Workspace;
use App\Models\User;

class WorkspaceRecordPolicy
{
    /**
     * Determine whether the user can view any records.
     */
    public function viewAny(User $user, Workspace $workspace): bool
    {
        return $workspace->user_id === $user->id;
    }

    /**
     * Determine whether the user can view the record.
     */
    public function view(User $user, WorkspaceRecord $record): bool
    {
        return $record->workspace->user_id === $user->id;
    }

    /**
     * Determine whether the user can create records.
     */
    public function create(User $user, Workspace $workspace): bool
    {
        return $workspace->user_id === $user->id;
    }

    /**
     * Determine whether the user can update the record.
     */
    public function update(User $user, WorkspaceRecord $record): bool
    {
        return $record->workspace->user_id === $user->id;
    }

    /**
     * Determine whether the user can delete the record.
     */
    public function delete(User $user, WorkspaceRecord $record): bool
    {
        return $record->workspace->user_id === $user->id;
    }
}
