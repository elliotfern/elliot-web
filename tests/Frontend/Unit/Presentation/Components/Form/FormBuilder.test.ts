import { afterEach, describe, expect, it, vi } from 'vitest';
import { FormBuilder } from '../../../../../../src/frontend/Presentation/Components/Form/FormBuilder';
import type { FormConfig } from '../../../../../../src/frontend/Presentation/Components/Form/Types/FormConfig';

function createContainer(): HTMLDivElement {
  const container = document.createElement('div');

  document.body.appendChild(container);

  return container;
}

function getElement<T extends Element>(parent: ParentNode, selector: string): T {
  const element = parent.querySelector<T>(selector);

  if (!element) {
    throw new Error(`No se ha encontrado el elemento: ${selector}`);
  }

  return element;
}

function createConfig(
  fields: FormConfig['fields'] = [
    {
      name: 'nombre',
      label: 'Nombre',
      type: 'text',
    },
  ],
  overrides: Partial<FormConfig> = {}
): FormConfig {
  return {
    id: 'form-test',
    title: 'Formulario de prueba',
    submitLabel: 'Guardar',
    fields,
    ...overrides,
  };
}

function submitForm(form: HTMLFormElement): void {
  form.dispatchEvent(
    new Event('submit', {
      bubbles: true,
      cancelable: true,
    })
  );
}

async function flushPromises(): Promise<void> {
  await Promise.resolve();
  await Promise.resolve();
}

afterEach(() => {
  document.body.replaceChildren();
});

describe('FormBuilder', () => {
  const builder = new FormBuilder();

  describe('Renderizado', () => {
    it('rechaza campos con nombres duplicados', () => {
      const container = createContainer();
      const config = createConfig();

      const duplicatedConfig: FormConfig = {
        ...config,
        fields: [config.fields[0], config.fields[0]],
      };

      expect(() => {
        new FormBuilder().render(container, duplicatedConfig, vi.fn());
      }).toThrow('El formulario contiene un campo duplicado:');

      expect(container.querySelector('form')).toBeNull();
    });

    it('rechaza un valor predeterminado que no existe entre las opciones de un select', () => {
      const container = createContainer();

      const config: FormConfig = {
        id: 'form-select-invalid',
        submitLabel: 'Guardar',
        fields: [
          {
            type: 'select',
            name: 'rol',
            label: 'Rol',
            defaultValue: 'superadmin',
            options: [
              { value: 'admin', label: 'Administrador' },
              { value: 'user', label: 'Usuario' },
            ],
          },
        ],
      };

      expect(() => {
        new FormBuilder().render(container, config, vi.fn());
      }).toThrow('El valor predeterminado "superadmin" no existe entre las opciones del campo "rol".');

      expect(container.querySelector('form')).toBeNull();
    });

    it('rechaza opciones duplicadas en un select', () => {
      const container = createContainer();

      const config: FormConfig = {
        id: 'form-select-duplicate',
        submitLabel: 'Guardar',
        fields: [
          {
            type: 'select',
            name: 'rol',
            label: 'Rol',
            options: [
              { value: 'admin', label: 'Administrador' },
              { value: 'admin', label: 'Administrador avanzado' },
            ],
          },
        ],
      };

      expect(() => {
        new FormBuilder().render(container, config, vi.fn());
      }).toThrow('contiene una opción duplicada: "admin".');

      expect(container.querySelector('form')).toBeNull();
    });

    it('rechaza opciones vacías cuando el select tiene placeholder', () => {
      const container = createContainer();

      const config: FormConfig = {
        id: 'form-select-empty',
        submitLabel: 'Guardar',
        fields: [
          {
            type: 'select',
            name: 'rol',
            label: 'Rol',
            placeholder: 'Selecciona un rol',
            options: [
              { value: '', label: 'Sin seleccionar' },
              { value: 'admin', label: 'Administrador' },
            ],
          },
        ],
      };

      expect(() => {
        new FormBuilder().render(container, config, vi.fn());
      }).toThrow('no puede tener una opción con valor vacío');

      expect(container.querySelector('form')).toBeNull();
    });

    it('rechaza campos con nombres vacíos', () => {
      const container = createContainer();

      const config: FormConfig = {
        id: 'form-empty-name',
        submitLabel: 'Guardar',
        fields: [
          {
            type: 'text',
            name: '   ',
            label: 'Nombre',
          },
        ],
      };

      expect(() => {
        new FormBuilder().render(container, config, vi.fn());
      }).toThrow('El nombre de un campo no puede estar vacío.');

      expect(container.querySelector('form')).toBeNull();
    });

    it('crea el formulario con su identificador', () => {
      const container = createContainer();

      const form = builder.render(container, createConfig(), vi.fn());

      expect(form.tagName).toBe('FORM');
      expect(form.id).toBe('form-test');
      const wrapper = container.firstElementChild;

      expect(wrapper).toBeInstanceOf(HTMLDivElement);
      expect(wrapper?.classList.contains('form')).toBe(true);
      expect(wrapper?.firstElementChild).toBe(form);
    });

    it('muestra el título cuando está configurado', () => {
      const container = createContainer();

      const form = builder.render(container, createConfig(), vi.fn());

      expect(getElement<HTMLHeadingElement>(form, 'h2').textContent).toBe('Formulario de prueba');
    });

    it('no muestra un título cuando no está configurado', () => {
      const container = createContainer();

      const form = builder.render(container, createConfig(undefined, { title: undefined }), vi.fn());

      expect(form.querySelector('h2')).toBeNull();
    });

    it('muestra el botón de envío con su texto', () => {
      const container = createContainer();

      const form = builder.render(container, createConfig(), vi.fn());

      const button = getElement<HTMLButtonElement>(form, 'button[type="submit"]');

      expect(button.textContent).toBe('Guardar');
      expect(button.disabled).toBe(false);
    });

    it('permite deshabilitar inicialmente el botón', () => {
      const container = createContainer();

      const form = builder.render(container, createConfig(undefined, { submitDisabled: true }), vi.fn());

      const button = getElement<HTMLButtonElement>(form, 'button[type="submit"]');

      expect(button.disabled).toBe(true);
    });

    it('reemplaza el contenido anterior del contenedor', () => {
      const container = createContainer();

      container.innerHTML = '<p>Contenido anterior</p>';

      const form = builder.render(container, createConfig(), vi.fn());

      expect(container.children).toHaveLength(1);
      const wrapper = container.firstElementChild;

      expect(wrapper).toBeInstanceOf(HTMLDivElement);
      expect(wrapper?.classList.contains('form')).toBe(true);
      expect(wrapper?.firstElementChild).toBe(form);
    });
  });

  describe('Campos de formulario', () => {
    it.each(['text', 'email', 'password', 'url', 'tel'] as const)('crea correctamente un campo de tipo %s', (type) => {
      const container = createContainer();

      const form = builder.render(
        container,
        createConfig([
          {
            name: 'campo',
            label: 'Campo',
            type,
            defaultValue: 'valor inicial',
          },
        ]),
        vi.fn()
      );

      const input = getElement<HTMLInputElement>(form, '#form-test-campo');

      expect(input.type).toBe(type);
      expect(input.value).toBe('valor inicial');
      expect(input.name).toBe('campo');
      expect(input.classList.contains('form-control')).toBe(true);
    });

    it('crea un campo numérico con sus restricciones', () => {
      const container = createContainer();

      const form = builder.render(
        container,
        createConfig([
          {
            name: 'edad',
            label: 'Edad',
            type: 'number',
            defaultValue: '25',
            min: 18,
            max: 99,
            step: 1,
          },
        ]),
        vi.fn()
      );

      const input = getElement<HTMLInputElement>(form, '#form-test-edad');

      expect(input.type).toBe('number');
      expect(input.value).toBe('25');
      expect(input.min).toBe('18');
      expect(input.max).toBe('99');
      expect(input.step).toBe('1');
    });

    it('crea un campo de fecha', () => {
      const container = createContainer();

      const form = builder.render(
        container,
        createConfig([
          {
            name: 'fecha',
            label: 'Fecha',
            type: 'date',
            defaultValue: '2026-12-15',
          },
        ]),
        vi.fn()
      );

      const input = getElement<HTMLInputElement>(form, '#form-test-fecha');

      expect(input.type).toBe('date');
      expect(input.value).toBe('2026-12-15');
    });

    it('crea un textarea con sus propiedades', () => {
      const container = createContainer();

      const form = builder.render(
        container,
        createConfig([
          {
            name: 'descripcion',
            label: 'Descripción',
            type: 'textarea',
            defaultValue: 'Texto de prueba',
            rows: 5,
            minLength: 3,
            maxLength: 100,
          },
        ]),
        vi.fn()
      );

      const textarea = getElement<HTMLTextAreaElement>(form, '#form-test-descripcion');

      expect(textarea.value).toBe('Texto de prueba');
      expect(textarea.rows).toBe(5);
      expect(textarea.minLength).toBe(3);
      expect(textarea.maxLength).toBe(100);
    });

    it('crea un select con sus opciones y valor predeterminado', () => {
      const container = createContainer();

      const form = builder.render(
        container,
        createConfig([
          {
            name: 'pais',
            label: 'País',
            type: 'select',
            defaultValue: 'it',
            options: [
              { value: 'es', label: 'España' },
              { value: 'it', label: 'Italia' },
            ],
          },
        ]),
        vi.fn()
      );

      const select = getElement<HTMLSelectElement>(form, '#form-test-pais');

      expect(select.options).toHaveLength(2);
      expect(select.value).toBe('it');
      expect(select.classList.contains('form-select')).toBe(true);
    });

    it('crea un select con placeholder', () => {
      const container = createContainer();

      const form = builder.render(
        container,
        createConfig([
          {
            name: 'pais',
            label: 'País',
            type: 'select',
            placeholder: 'Selecciona un país',
            options: [
              { value: 'es', label: 'España' },
              { value: 'it', label: 'Italia' },
            ],
          },
        ]),
        vi.fn()
      );

      const select = getElement<HTMLSelectElement>(form, '#form-test-pais');

      expect(select.options).toHaveLength(3);
      expect(select.value).toBe('');
      expect(select.options[0].disabled).toBe(true);
    });

    it('crea un checkbox con su valor predeterminado', () => {
      const container = createContainer();

      const form = builder.render(
        container,
        createConfig([
          {
            name: 'privacidad',
            label: 'Acepto la política de privacidad',
            type: 'checkbox',
            defaultValue: true,
          },
        ]),
        vi.fn()
      );

      const checkbox = getElement<HTMLInputElement>(form, '#form-test-privacidad');

      expect(checkbox.type).toBe('checkbox');
      expect(checkbox.checked).toBe(true);
      expect(checkbox.classList.contains('form-check-input')).toBe(true);
    });

    it('crea un campo de archivo con accept y multiple', () => {
      const container = createContainer();

      const form = builder.render(
        container,
        createConfig([
          {
            name: 'documentos',
            label: 'Documentos',
            type: 'file',
            accept: '.pdf,image/*',
            multiple: true,
          },
        ]),
        vi.fn()
      );

      const input = getElement<HTMLInputElement>(form, '#form-test-documentos');

      expect(input.type).toBe('file');
      expect(input.accept).toBe('.pdf,image/*');
      expect(input.multiple).toBe(true);
    });

    it('aplica required, disabled y placeholder', () => {
      const container = createContainer();

      const form = builder.render(
        container,
        createConfig([
          {
            name: 'nombre',
            label: 'Nombre',
            type: 'text',
            required: true,
            disabled: true,
            placeholder: 'Introduce tu nombre',
          },
        ]),
        vi.fn()
      );

      const input = getElement<HTMLInputElement>(form, '#form-test-nombre');

      expect(input.required).toBe(true);
      expect(input.disabled).toBe(true);
      expect(input.placeholder).toBe('Introduce tu nombre');
    });

    it('muestra la etiqueta de ayuda y la relaciona con el campo', () => {
      const container = createContainer();

      const form = builder.render(
        container,
        createConfig([
          {
            name: 'email',
            label: 'Correo electrónico',
            type: 'email',
            helpText: 'Utiliza una dirección válida.',
          },
        ]),
        vi.fn()
      );

      const input = getElement<HTMLInputElement>(form, '#form-test-email');

      const help = getElement<HTMLDivElement>(form, '#form-test-email-help');

      expect(help.textContent).toBe('Utiliza una dirección válida.');
      expect(input.getAttribute('aria-describedby')).toContain('form-test-email-help');
    });
  });

  describe('Envío del formulario', () => {
    it('envía FormData al callback cuando el formulario es válido', async () => {
      const container = createContainer();

      const onSubmit = vi.fn();

      const form = builder.render(
        container,
        createConfig([
          {
            name: 'nombre',
            label: 'Nombre',
            type: 'text',
            defaultValue: 'Elliot',
            required: true,
          },
        ]),
        onSubmit
      );

      submitForm(form);
      await flushPromises();

      expect(onSubmit).toHaveBeenCalledOnce();

      const submittedData = onSubmit.mock.calls[0][0];

      expect(submittedData).toBeInstanceOf(FormData);
      expect(submittedData.get('nombre')).toBe('Elliot');
    });

    it('restaura el estado inicial del botón después del envío', async () => {
      const container = createContainer();
      const config = createConfig();

      const onSubmit = vi.fn().mockResolvedValue(undefined);

      const form = new FormBuilder().render(container, config, onSubmit);
      const submitButton = getElement<HTMLButtonElement>(form, 'button[type="submit"]');

      expect(submitButton.disabled).toBe(false);

      submitForm(form);

      expect(submitButton.disabled).toBe(true);

      await flushPromises();

      expect(submitButton.disabled).toBe(false);
    });

    it('mantiene el error general al modificar un campo', async () => {
      const container = createContainer();
      const config = createConfig();

      const onSubmit = vi.fn().mockResolvedValue({
        formError: 'No se ha podido guardar.',
      });

      const form = new FormBuilder().render(container, config, onSubmit);

      const input = form.querySelector<HTMLInputElement>('input[name="nombre"]');

      const formError = form.querySelector<HTMLDivElement>('[role="alert"]');

      if (!input || !formError) {
        throw new Error('No se han encontrado los elementos del test.');
      }

      submitForm(form);
      await flushPromises();

      expect(formError.textContent).toBe('No se ha podido guardar.');
      expect(formError.classList.contains('d-none')).toBe(false);

      input.value = 'Nuevo nombre';
      input.dispatchEvent(new Event('input', { bubbles: true }));

      expect(formError.textContent).toBe('No se ha podido guardar.');
      expect(formError.classList.contains('d-none')).toBe(false);
    });

    it('elimina was-validated cuando el usuario modifica un campo', () => {
      const container = createContainer();
      const config = createConfig();

      const form = new FormBuilder().render(container, config, vi.fn());

      const input = form.querySelector<HTMLInputElement>('input[name="nombre"]');

      if (!input) {
        throw new Error('No se ha encontrado el campo nombre.');
      }

      form.classList.add('was-validated');

      input.value = 'Nuevo nombre';
      input.dispatchEvent(new Event('input', { bubbles: true }));

      expect(form.classList.contains('was-validated')).toBe(false);
    });

    it('mantiene el error de un campo mientras siga siendo inválido', async () => {
      const container = createContainer();

      const config: FormConfig = {
        id: 'form-invalid-field',
        submitLabel: 'Guardar',
        fields: [
          {
            type: 'text',
            name: 'nombre',
            label: 'Nombre',
            required: true,
            defaultValue: 'Elliot',
          },
        ],
      };

      const form = new FormBuilder().render(
        container,
        config,
        vi.fn().mockResolvedValue({
          fieldErrors: {
            nombre: 'El nombre no es válido.',
          },
        })
      );

      const input = form.querySelector<HTMLInputElement>('[name="nombre"]');

      if (!input) {
        throw new Error('No se ha encontrado el campo nombre.');
      }

      submitForm(form);
      await flushPromises();

      expect(input.classList.contains('is-invalid')).toBe(true);

      input.value = '';
      input.dispatchEvent(new Event('input', { bubbles: true }));

      expect(input.classList.contains('is-invalid')).toBe(true);
    });

    it('elimina el error cuando el campo vuelve a ser válido', async () => {
      const container = createContainer();

      const config: FormConfig = {
        id: 'form-valid-field',
        submitLabel: 'Guardar',
        fields: [
          {
            type: 'text',
            name: 'nombre',
            label: 'Nombre',
            required: true,
          },
        ],
      };

      const form = new FormBuilder().render(
        container,
        config,
        vi.fn().mockResolvedValue({
          fieldErrors: {
            nombre: 'El nombre no es válido.',
          },
        })
      );

      const input = form.querySelector<HTMLInputElement>('[name="nombre"]');

      if (!input) {
        throw new Error('No se ha encontrado el campo nombre.');
      }

      submitForm(form);
      await flushPromises();

      input.value = 'Elliot';
      input.dispatchEvent(new Event('input', { bubbles: true }));

      expect(input.classList.contains('is-invalid')).toBe(false);
      expect(input.getAttribute('aria-invalid')).toBeNull();
    });

    it('no ejecuta el callback cuando falla la validación nativa', async () => {
      const container = createContainer();

      const onSubmit = vi.fn();

      const form = builder.render(
        container,
        createConfig([
          {
            name: 'email',
            label: 'Correo electrónico',
            type: 'email',
            required: true,
          },
        ]),
        onSubmit
      );

      submitForm(form);
      await flushPromises();

      expect(onSubmit).not.toHaveBeenCalled();
      expect(form.classList.contains('was-validated')).toBe(true);
    });

    it('muestra los errores individuales devueltos por el callback', async () => {
      const container = createContainer();

      const onSubmit = vi.fn().mockResolvedValue({
        fieldErrors: {
          email: 'Este correo ya está registrado.',
        },
      });

      const form = builder.render(
        container,
        createConfig([
          {
            name: 'email',
            label: 'Correo electrónico',
            type: 'email',
            defaultValue: 'test@example.com',
          },
        ]),
        onSubmit
      );

      submitForm(form);
      await flushPromises();

      const input = getElement<HTMLInputElement>(form, '#form-test-email');

      const error = getElement<HTMLDivElement>(form, '#form-test-email-error');

      expect(input.classList.contains('is-invalid')).toBe(true);
      expect(input.getAttribute('aria-invalid')).toBe('true');
      expect(error.textContent).toBe('Este correo ya está registrado.');
      expect(error.hidden).toBe(false);
    });

    it('combina varios mensajes de error de un campo', async () => {
      const container = createContainer();

      const onSubmit = vi.fn().mockResolvedValue({
        fieldErrors: {
          nombre: ['El nombre es obligatorio.', 'Debe tener al menos 3 caracteres.'],
        },
      });

      const form = builder.render(container, createConfig(), onSubmit);

      submitForm(form);
      await flushPromises();

      const error = getElement<HTMLDivElement>(form, '#form-test-nombre-error');

      expect(error.textContent).toBe('El nombre es obligatorio. Debe tener al menos 3 caracteres.');
    });

    it('muestra un error general del formulario', async () => {
      const container = createContainer();

      const onSubmit = vi.fn().mockResolvedValue({
        formError: 'No se han podido guardar los datos.',
      });

      const form = builder.render(container, createConfig(), onSubmit);

      submitForm(form);
      await flushPromises();

      const error = getElement<HTMLDivElement>(form, '[role="alert"]');

      expect(error.textContent).toBe('No se han podido guardar los datos.');

      expect(error.classList.contains('d-none')).toBe(false);
    });

    it('limpia el error individual cuando se modifica el campo', async () => {
      const container = createContainer();

      const onSubmit = vi.fn().mockResolvedValue({
        fieldErrors: {
          nombre: 'Nombre incorrecto.',
        },
      });

      const form = builder.render(container, createConfig(), onSubmit);

      submitForm(form);
      await flushPromises();

      const input = getElement<HTMLInputElement>(form, '#form-test-nombre');

      input.value = 'Nuevo nombre';

      input.dispatchEvent(new Event('input', { bubbles: true }));

      const error = getElement<HTMLDivElement>(form, '#form-test-nombre-error');

      expect(input.classList.contains('is-invalid')).toBe(false);
      expect(error.hidden).toBe(true);
      expect(error.textContent).toBe('');
    });

    it('muestra un error general si el callback lanza una excepción', async () => {
      const container = createContainer();

      const onSubmit = vi.fn().mockRejectedValue(new Error('Error interno'));

      const form = builder.render(container, createConfig(), onSubmit);

      submitForm(form);
      await flushPromises();

      const error = getElement<HTMLDivElement>(form, '[role="alert"]');

      expect(error.classList.contains('d-none')).toBe(false);
      expect(error.textContent).toBe('No ha sido posible procesar el formulario. Inténtalo de nuevo.');
    });

    it('restaura el botón después de finalizar el envío', async () => {
      const container = createContainer();

      const form = builder.render(container, createConfig(), vi.fn().mockResolvedValue(undefined));

      const button = getElement<HTMLButtonElement>(form, 'button[type="submit"]');

      submitForm(form);

      expect(button.disabled).toBe(true);

      await flushPromises();

      expect(button.disabled).toBe(false);
    });

    it('evita envíos duplicados mientras hay uno pendiente', async () => {
      const container = createContainer();

      let resolveSubmit: (() => void) | undefined;

      const onSubmit = vi.fn(
        () =>
          new Promise<void>((resolve) => {
            resolveSubmit = resolve;
          })
      );

      const form = builder.render(container, createConfig(), onSubmit);

      submitForm(form);
      submitForm(form);

      expect(onSubmit).toHaveBeenCalledOnce();

      resolveSubmit?.();

      await flushPromises();

      expect(onSubmit).toHaveBeenCalledOnce();
    });

    it('mantiene deshabilitado el botón si estaba deshabilitado inicialmente', async () => {
      const container = createContainer();

      const form = builder.render(container, createConfig(undefined, { submitDisabled: true }), vi.fn());

      const button = getElement<HTMLButtonElement>(form, 'button[type="submit"]');

      expect(button.disabled).toBe(true);
    });
  });

  describe('FormData', () => {
    it('incluye el valor de un checkbox marcado', async () => {
      const container = createContainer();

      const onSubmit = vi.fn();

      const form = builder.render(
        container,
        createConfig([
          {
            name: 'privacidad',
            label: 'Acepto',
            type: 'checkbox',
            defaultValue: true,
          },
        ]),
        onSubmit
      );

      submitForm(form);
      await flushPromises();

      const submittedData = onSubmit.mock.calls[0][0];

      expect(submittedData.get('privacidad')).toBe('on');
    });

    it('omite un checkbox que no está marcado', async () => {
      const container = createContainer();

      const onSubmit = vi.fn();

      const form = builder.render(
        container,
        createConfig([
          {
            name: 'privacidad',
            label: 'Acepto',
            type: 'checkbox',
          },
        ]),
        onSubmit
      );

      submitForm(form);
      await flushPromises();

      const submittedData = onSubmit.mock.calls[0][0];

      expect(submittedData.has('privacidad')).toBe(false);
    });

    it('omite los campos deshabilitados de FormData', async () => {
      const container = createContainer();

      const onSubmit = vi.fn();

      const form = builder.render(
        container,
        createConfig([
          {
            name: 'nombre',
            label: 'Nombre',
            type: 'text',
            defaultValue: 'Elliot',
            disabled: true,
          },
        ]),
        onSubmit
      );

      submitForm(form);
      await flushPromises();

      const submittedData = onSubmit.mock.calls[0][0];

      expect(submittedData.has('nombre')).toBe(false);
    });
  });
});
