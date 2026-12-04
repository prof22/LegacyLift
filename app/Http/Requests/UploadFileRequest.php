<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Exceptions\HttpResponseException;

class UploadFileRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     */
    public function rules(): array
    {
        return [
            'file' => [
                'required',
                'file',
                'mimes:csv,xlsx',
                'max:10240', // 10 MB in KB
                function (string $attribute, mixed $value, \Closure $fail): void {
                    $extension = strtolower($value->getClientOriginalExtension());
                    $mime = $value->getMimeType();
                    $allowed = $extension === 'csv'
                        ? ['text/plain', 'text/csv', 'application/vnd.ms-excel', 'application/csv']
                        : ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'];
                    if (! in_array($mime, $allowed, true)) {
                        $fail('The uploaded file content does not match a supported spreadsheet format.');
                    }
                },
            ],
        ];
    }

    /**
     * Get custom messages for validator errors.
     */
    public function messages(): array
    {
        return [
            'file.required' => 'Please select a file to upload.',
            'file.mimes' => 'Only CSV and XLSX files are allowed.',
            'file.max' => 'File size exceeds 10 MB limit.',
        ];
    }

    /**
     * Handle a failed validation attempt.
     */
    protected function failedValidation(Validator $validator)
    {
        throw new HttpResponseException(
            redirect()
                ->back()
                ->withInput()
                ->withErrors($validator->errors())
                ->with('error', 'File validation failed. Please check the errors below.')
        );
    }
}
