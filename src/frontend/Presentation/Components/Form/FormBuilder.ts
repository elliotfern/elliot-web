import type { FormConfig, FormSubmitResult } from './Types/FormConfig';
import type { CheckboxFormField, DateFormField, FileFormField, FormField, NumberFormField, SelectFormField, TextFormField, TextareaFormField } from './Types/FormField';

export type FormSubmitHandler = (formData: FormData) => Promise<FormSubmitResult | void> | FormSubmitResult | void;

type FormControl = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

interface FieldView {
  wrapper: HTMLDivElement;
  control: FormControl;
  error: HTMLDivElement;
}

export class FormBuilder {
  render(container: HTMLElement, config: FormConfig, onSubmit: FormSubmitHandler): HTMLFormElement {
    this.validateFields(config.fields);

    const wrapper = document.createElement('div');
    wrapper.className = 'form';

    const form = document.createElement('form');

    form.id = config.id;
    form.className = 'needs-validation';
    form.noValidate = true;

    const fieldControls = new Map<string, FormControl>();
    const fieldErrors = new Map<string, HTMLDivElement>();

    if (config.title) {
      const title = document.createElement('h2');

      title.className = 'mb-4';
      title.textContent = config.title;

      form.appendChild(title);
    }

    const formError = document.createElement('div');

    formError.className = 'alert alert-danger d-none';
    formError.setAttribute('role', 'alert');
    formError.setAttribute('aria-live', 'polite');

    form.appendChild(formError);

    const fieldsContainer = document.createElement('div');

    fieldsContainer.className = 'row g-3';

    config.fields.forEach((field) => {
      const fieldView = this.createField(field, config.id);

      fieldsContainer.appendChild(fieldView.wrapper);

      fieldControls.set(field.name, fieldView.control);
      fieldErrors.set(field.name, fieldView.error);
    });

    form.appendChild(fieldsContainer);

    const submitContainer = document.createElement('div');

    submitContainer.className = 'mt-4';

    const submitButton = document.createElement('button');

    submitButton.type = 'submit';
    submitButton.className = 'btn btn-primary';
    submitButton.textContent = config.submitLabel;
    submitButton.disabled = config.submitDisabled ?? false;
    const initiallyDisabled = submitButton.disabled;

    submitContainer.appendChild(submitButton);
    form.appendChild(submitContainer);

    let isSubmitting = false;

    const clearFieldError = (name: string): void => {
      const control = fieldControls.get(name);
      const error = fieldErrors.get(name);

      if (!control || !error) {
        return;
      }

      control.classList.remove('is-invalid');
      control.removeAttribute('aria-invalid');

      error.textContent = '';
      error.classList.remove('d-block');
      error.hidden = true;
    };

    const clearErrors = (): void => {
      fieldErrors.forEach((_, name) => {
        clearFieldError(name);
      });

      formError.textContent = '';
      formError.classList.add('d-none');
    };

    const showFormError = (message: string): void => {
      formError.textContent = message;
      formError.classList.remove('d-none');
    };

    const showFieldErrors = (errors: NonNullable<FormSubmitResult['fieldErrors']>): void => {
      let firstInvalidControl: FormControl | undefined;

      Object.entries(errors).forEach(([name, messages]) => {
        const control = fieldControls.get(name);
        const error = fieldErrors.get(name);

        if (!control || !error) {
          return;
        }

        const messageList = Array.isArray(messages) ? messages : [messages];

        const message = messageList.filter((item): item is string => typeof item === 'string').join(' ');

        if (!message) {
          return;
        }

        control.classList.add('is-invalid');
        control.setAttribute('aria-invalid', 'true');

        error.textContent = message;
        error.hidden = false;
        error.classList.add('d-block');

        firstInvalidControl ??= control;
      });

      firstInvalidControl?.focus();
    };

    const clearEditedFieldError = (event: Event): void => {
      const target = event.target;

      if (!(target instanceof HTMLInputElement) && !(target instanceof HTMLTextAreaElement) && !(target instanceof HTMLSelectElement)) {
        return;
      }

      form.classList.remove('was-validated');

      // Mantener el error mientras el campo siga siendo inválido.
      if (!target.checkValidity()) {
        return;
      }

      clearFieldError(target.name);
    };

    form.addEventListener('input', clearEditedFieldError);
    form.addEventListener('change', clearEditedFieldError);

    form.addEventListener('submit', async (event: SubmitEvent) => {
      event.preventDefault();

      if (isSubmitting || initiallyDisabled) {
        return;
      }

      clearErrors();

      if (!form.checkValidity()) {
        form.classList.add('was-validated');
        form.reportValidity();

        return;
      }

      isSubmitting = true;
      submitButton.disabled = true;

      try {
        const formData = new FormData(form);
        const result = await onSubmit(formData);

        if (result?.fieldErrors) {
          showFieldErrors(result.fieldErrors);
        }

        if (result?.formError) {
          showFormError(result.formError);
        }
      } catch {
        showFormError('No ha sido posible procesar el formulario. Inténtalo de nuevo.');
      } finally {
        isSubmitting = false;
        submitButton.disabled = initiallyDisabled;
      }
    });

    wrapper.appendChild(form);
    container.replaceChildren(wrapper);

    return form;
  }

  private validateFields(fields: readonly FormField[]): void {
    const fieldNames = new Set<string>();

    fields.forEach((field) => {
      if (field.name.trim() === '') {
        throw new Error('El nombre de un campo no puede estar vacío.');
      }

      if (fieldNames.has(field.name)) {
        throw new Error(`El formulario contiene un campo duplicado: "${field.name}".`);
      }

      fieldNames.add(field.name);

      if (field.type !== 'select') {
        return;
      }

      const optionValues = new Set<string>();

      field.options.forEach((option) => {
        if (optionValues.has(option.value)) {
          throw new Error(`El select "${field.name}" contiene una opción duplicada: "${option.value}".`);
        }

        if (field.placeholder && option.value === '') {
          throw new Error(`El select "${field.name}" no puede tener una opción con valor vacío cuando utiliza placeholder.`);
        }

        optionValues.add(option.value);
      });

      if (field.defaultValue !== undefined) {
        const hasDefaultOption = optionValues.has(field.defaultValue);

        if (!hasDefaultOption) {
          throw new Error(`El valor predeterminado "${field.defaultValue}" no existe entre las opciones del campo "${field.name}".`);
        }
      }
    });
  }

  private createField(field: FormField, formId: string): FieldView {
    const wrapper = document.createElement('div');

    wrapper.className = field.colClass ?? 'col-12';

    const fieldId = `${formId}-${field.name}`;
    const errorId = `${fieldId}-error`;
    const helpId = `${fieldId}-help`;

    let control: FormControl;

    if (field.type === 'checkbox') {
      const checkboxWrapper = document.createElement('div');

      checkboxWrapper.className = 'form-check';

      control = this.createCheckbox(field, fieldId);

      const label = document.createElement('label');

      label.htmlFor = fieldId;
      label.className = 'form-check-label';
      label.textContent = field.label;

      checkboxWrapper.appendChild(control);
      checkboxWrapper.appendChild(label);

      wrapper.appendChild(checkboxWrapper);
    } else {
      const label = document.createElement('label');

      label.htmlFor = fieldId;
      label.className = 'form-label';
      label.textContent = field.label;

      control = this.createInput(field, fieldId);

      wrapper.appendChild(label);
      wrapper.appendChild(control);
    }

    const error = document.createElement('div');

    error.id = errorId;
    error.className = 'invalid-feedback';
    error.hidden = true;
    error.setAttribute('aria-live', 'polite');

    const describedBy: string[] = [];

    if (field.helpText) {
      const help = document.createElement('div');

      help.id = helpId;
      help.className = 'form-text';
      help.textContent = field.helpText;

      wrapper.appendChild(help);
      describedBy.push(helpId);
    }

    wrapper.appendChild(error);
    describedBy.push(errorId);

    control.setAttribute('aria-describedby', describedBy.join(' '));

    return {
      wrapper,
      control,
      error,
    };
  }

  private createInput(field: Exclude<FormField, CheckboxFormField>, fieldId: string): FormControl {
    switch (field.type) {
      case 'text':
      case 'email':
      case 'password':
      case 'url':
      case 'tel':
        return this.createTextInput(field, fieldId);

      case 'number':
        return this.createNumberInput(field, fieldId);

      case 'date':
        return this.createDateInput(field, fieldId);

      case 'textarea':
        return this.createTextarea(field, fieldId);

      case 'select':
        return this.createSelect(field, fieldId);

      case 'file':
        return this.createFileInput(field, fieldId);
    }
  }

  private createTextInput(field: TextFormField, fieldId: string): HTMLInputElement {
    const input = document.createElement('input');

    input.type = field.type;
    input.id = fieldId;
    input.name = field.name;
    input.className = 'form-control';
    input.required = field.required ?? false;
    input.disabled = field.disabled ?? false;
    input.placeholder = field.placeholder ?? '';
    input.value = field.defaultValue ?? '';

    if (field.minLength !== undefined) {
      input.minLength = field.minLength;
    }

    if (field.maxLength !== undefined) {
      input.maxLength = field.maxLength;
    }

    return input;
  }

  private createNumberInput(field: NumberFormField, fieldId: string): HTMLInputElement {
    const input = document.createElement('input');

    input.type = 'number';
    input.id = fieldId;
    input.name = field.name;
    input.className = 'form-control';
    input.required = field.required ?? false;
    input.disabled = field.disabled ?? false;
    input.placeholder = field.placeholder ?? '';
    input.value = field.defaultValue ?? '';

    if (field.min !== undefined) {
      input.min = String(field.min);
    }

    if (field.max !== undefined) {
      input.max = String(field.max);
    }

    if (field.step !== undefined) {
      input.step = String(field.step);
    }

    return input;
  }

  private createDateInput(field: DateFormField, fieldId: string): HTMLInputElement {
    const input = document.createElement('input');

    input.type = 'date';
    input.id = fieldId;
    input.name = field.name;
    input.className = 'form-control';
    input.required = field.required ?? false;
    input.disabled = field.disabled ?? false;
    input.value = field.defaultValue ?? '';

    return input;
  }

  private createTextarea(field: TextareaFormField, fieldId: string): HTMLTextAreaElement {
    const textarea = document.createElement('textarea');

    textarea.id = fieldId;
    textarea.name = field.name;
    textarea.className = 'form-control';
    textarea.required = field.required ?? false;
    textarea.disabled = field.disabled ?? false;
    textarea.placeholder = field.placeholder ?? '';
    textarea.value = field.defaultValue ?? '';
    textarea.rows = field.rows ?? 3;

    if (field.minLength !== undefined) {
      textarea.minLength = field.minLength;
    }

    if (field.maxLength !== undefined) {
      textarea.maxLength = field.maxLength;
    }

    return textarea;
  }

  private createSelect(field: SelectFormField, fieldId: string): HTMLSelectElement {
    const select = document.createElement('select');

    select.id = fieldId;
    select.name = field.name;
    select.className = 'form-select';
    select.required = field.required ?? false;
    select.disabled = field.disabled ?? false;

    if (field.placeholder) {
      const placeholder = document.createElement('option');

      placeholder.value = '';
      placeholder.textContent = field.placeholder;
      placeholder.disabled = true;
      placeholder.selected = field.defaultValue === undefined;

      select.appendChild(placeholder);
    }

    field.options.forEach((option) => {
      const element = document.createElement('option');

      element.value = option.value;
      element.textContent = option.label;
      element.selected = option.value === field.defaultValue;

      select.appendChild(element);
    });

    return select;
  }

  private createFileInput(field: FileFormField, fieldId: string): HTMLInputElement {
    const input = document.createElement('input');

    input.type = 'file';
    input.id = fieldId;
    input.name = field.name;
    input.className = 'form-control';
    input.required = field.required ?? false;
    input.disabled = field.disabled ?? false;
    input.accept = field.accept ?? '';
    input.multiple = field.multiple ?? false;

    return input;
  }

  private createCheckbox(field: CheckboxFormField, fieldId: string): HTMLInputElement {
    const input = document.createElement('input');

    input.type = 'checkbox';
    input.id = fieldId;
    input.name = field.name;
    input.className = 'form-check-input';
    input.required = field.required ?? false;
    input.disabled = field.disabled ?? false;
    input.checked = field.defaultValue ?? false;

    return input;
  }
}
