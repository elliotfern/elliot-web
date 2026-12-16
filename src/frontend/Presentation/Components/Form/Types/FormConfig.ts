import type { FormField } from './FormField';

/**
 * Errores de validación asociados a los campos.
 *
 * Cada campo puede tener uno o varios mensajes.
 */
export type FormFieldErrors = Readonly<Record<string, string | readonly string[]>>;

/**
 * Resultado opcional del proceso de envío.
 *
 * Permite devolver errores sin acoplar el formulario
 * a una API o implementación concreta.
 */
export interface FormSubmitResult {
  fieldErrors?: FormFieldErrors;
  formError?: string;
}

/**
 * Configuración del formulario.
 */
export interface FormConfig {
  id: string;
  title?: string;
  submitLabel: string;
  fields: readonly FormField[];
  submitDisabled?: boolean;
}
