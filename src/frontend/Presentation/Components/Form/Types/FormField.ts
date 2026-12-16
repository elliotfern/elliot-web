export interface FormOption {
  value: string;
  label: string;
}

interface BaseFormField<TValue = string> {
  name: string;
  label: string;
  required?: boolean;
  disabled?: boolean;
  placeholder?: string;
  helpText?: string;
  defaultValue?: TValue;
  colClass?: string;
}

export interface TextFormField extends BaseFormField<string> {
  type: 'text' | 'email' | 'password' | 'url' | 'tel';
  minLength?: number;
  maxLength?: number;
}

export interface NumberFormField extends BaseFormField<string> {
  type: 'number';
  min?: number;
  max?: number;
  step?: number;
}

export interface DateFormField extends Omit<BaseFormField<string>, 'placeholder'> {
  type: 'date';
}

export interface TextareaFormField extends BaseFormField<string> {
  type: 'textarea';
  rows?: number;
  minLength?: number;
  maxLength?: number;
}

export interface SelectFormField extends BaseFormField<string> {
  type: 'select';
  options: readonly FormOption[];
}

export interface CheckboxFormField extends BaseFormField<boolean> {
  type: 'checkbox';
}

export interface FileFormField extends BaseFormField<never> {
  type: 'file';
  accept?: string;
  multiple?: boolean;
}

export type FormField = TextFormField | NumberFormField | DateFormField | TextareaFormField | SelectFormField | CheckboxFormField | FileFormField;
