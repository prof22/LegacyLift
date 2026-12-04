<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreWorkspaceRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    public function rules(): array
    {
        return [
            'import_id' => ['required', 'integer', 'exists:imports,id'],
            'workspace_name' => ['required', 'string', 'min:3', 'max:255'],
            'workspace_description' => ['nullable', 'string', 'max:1000'],
            'fields' => ['required', 'array', 'min:1', 'max:200'],
            'fields.*.key' => ['required', 'string', 'regex:/^[a-z][a-z0-9_]*$/', 'distinct', 'max:255'],
            'fields.*.label' => ['required', 'string', 'max:255'],
            'fields.*.data_type' => ['required', 'in:text,number,currency,date,boolean,email,phone'],
            'fields.*.is_required' => ['sometimes', 'boolean'],
            'fields.*.is_display' => ['sometimes', 'boolean'],
            'fields.*.is_auto_increment' => ['sometimes', 'boolean'],
            'relationships' => ['sometimes', 'array', 'max:100'],
            'relationships.*.source_key' => ['required', 'string', 'regex:/^[a-z][a-z0-9_]*$/'],
            'relationships.*.target_key' => ['required', 'string', 'regex:/^[a-z][a-z0-9_]*$/'],
            'relationships.*.type' => ['required', 'in:belongs_to,has_many'],
            'relationships.*.confidence' => ['required', 'in:high,medium,low'],
        ];
    }
}
