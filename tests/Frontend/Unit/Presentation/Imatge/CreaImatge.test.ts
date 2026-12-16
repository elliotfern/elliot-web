import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { Imatge } from '../../../../../src/frontend/Domain/Imatge/Entity/Imatge';
import type { CreateImatgeInput } from '../../../../../src/frontend/Application/Imatge/Create/CreateImatgeInput';
import type { FormConfig, FormSubmitResult } from '../../../../../src/frontend/Presentation/Components/Form/Types/FormConfig';

type SubmitHandler = (formData: FormData) => Promise<FormSubmitResult | void>;

type RenderFunction = (container: HTMLElement, config: FormConfig, onSubmit: SubmitHandler) => HTMLFormElement;

const mocks = vi.hoisted(() => ({
  render: vi.fn<RenderFunction>(),
  createExecute: vi.fn<(input: CreateImatgeInput) => Promise<Imatge>>(),
}));

vi.mock('../../../../../src/frontend/Infrastructure/Api/Imatge/ImatgeApiRepository', () => ({
  ImatgeApiRepository: class {},
}));

vi.mock('../../../../../src/frontend/Application/Imatge/Create/CreateImatge', () => ({
  CreateImatge: class {
    execute = mocks.createExecute;
  },
}));

vi.mock('../../../../../src/frontend/Presentation/Components/Form/FormBuilder', () => ({
  FormBuilder: class {
    render = mocks.render;
  },
}));

import { creaImatge } from '../../../../../src/frontend/Presentation/Imatge/CreaImatge';

function crearImatge(): Imatge {
  return {
    id: 'imatge/123',
    imatge: 'Fotografia de prova',
    fitxer: 'fotografia.jpg',
    extension: 'jpg',
    tipus: 'persona',
    data_imatge: '1939-01-01',
    any: null,
    date_created: '2026-01-01 10:00:00',
    date_modified: null,
  };
}

function obtenirContenidor(): HTMLElement {
  const container = document.getElementById('CreaImatge');

  if (!container) {
    throw new Error('No s’ha trobat el contenidor del test.');
  }

  return container;
}

function obtenirSubmitHandler(): SubmitHandler {
  const handler = mocks.render.mock.calls[0]?.[2];

  if (!handler) {
    throw new Error('No s’ha registrat el callback del formulari.');
  }

  return handler;
}

function obtenirConfiguracio(): FormConfig {
  const config = mocks.render.mock.calls[0]?.[1];

  if (!config) {
    throw new Error('No s’ha registrat la configuració del formulari.');
  }

  return config;
}

function crearFitxer(): File {
  const content = new Uint8Array([1, 2, 3]).buffer;

  const file = new File([content], 'fotografia.jpg', {
    type: 'image/jpeg',
  });

  Object.defineProperty(file, 'arrayBuffer', {
    value: vi.fn().mockResolvedValue(content),
  });

  return file;
}

function crearFormData(opcions?: { imatge?: string; tipus?: string; dataImatge?: string; any?: string; fitxer?: File }): FormData {
  const formData = new FormData();

  formData.append('imatge', opcions?.imatge ?? 'Fotografia de prova');
  formData.append('tipus', opcions?.tipus ?? 'persona');
  formData.append('data_imatge', opcions?.dataImatge ?? '');
  formData.append('any', opcions?.any ?? '');

  if (opcions?.fitxer) {
    formData.append('fitxer', opcions.fitxer);
  }

  return formData;
}

describe('creaImatge', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="CreaImatge"></div>';

    mocks.render.mockReset();
    mocks.createExecute.mockReset();

    mocks.render.mockReturnValue(document.createElement('form'));
  });

  describe('inicialització', () => {
    it('no inicialitza el formulari si no existeix el contenidor', async () => {
      document.body.innerHTML = '';

      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);

      await creaImatge();

      expect(consoleSpy).toHaveBeenCalledWith('No s’ha trobat el contenidor CreaImatge.');
      expect(mocks.render).not.toHaveBeenCalled();
      expect(mocks.createExecute).not.toHaveBeenCalled();
    });

    it('renderitza el formulari amb la configuració correcta', async () => {
      await creaImatge();

      expect(mocks.render).toHaveBeenCalledOnce();
      expect(mocks.render).toHaveBeenCalledWith(obtenirContenidor(), expect.any(Object), expect.any(Function));

      const config = obtenirConfiguracio();

      expect(config.id).toBe('formCreaImatge');
      expect(config.title).toBe('Crear imatge');
      expect(config.submitLabel).toBe('Crear imatge');

      expect(config.fields.map((field) => field.name)).toEqual(['imatge', 'tipus', 'data_imatge', 'any', 'fitxer']);

      const campImatge = config.fields.find((field) => field.name === 'imatge');
      const campTipus = config.fields.find((field) => field.name === 'tipus');
      const campFitxer = config.fields.find((field) => field.name === 'fitxer');

      expect(campImatge?.required).toBe(true);
      expect(campImatge?.type).toBe('text');

      expect(campTipus?.required).toBe(true);
      expect(campTipus?.type).toBe('select');

      expect(campFitxer?.required).toBe(true);
      expect(campFitxer?.type).toBe('file');

      if (campFitxer?.type === 'file') {
        expect(campFitxer.accept).toBe('image/jpeg,image/png,image/gif');
      }
    });

    it('mostra un error si falla la inicialització del formulari', async () => {
      mocks.render.mockImplementationOnce(() => {
        throw new Error('Error de renderització');
      });

      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);

      await creaImatge();

      expect(consoleSpy).toHaveBeenCalledWith('Error inicialitzant el formulari:', expect.any(Error));

      expect(obtenirContenidor().querySelector('.alert-danger')?.textContent).toBe('No s’ha pogut inicialitzar el formulari de creació.');
    });
  });

  describe('validació', () => {
    it('no permet indicar una data i un any simultàniament', async () => {
      await creaImatge();

      const result = await obtenirSubmitHandler()(
        crearFormData({
          dataImatge: '1939-01-01',
          any: '1939',
          fitxer: crearFitxer(),
        })
      );

      expect(result).toEqual({
        fieldErrors: {
          data_imatge: 'Has d’indicar una data o un any, però no tots dos alhora.',
          any: 'Has d’indicar una data o un any, però no tots dos alhora.',
        },
      });

      expect(mocks.createExecute).not.toHaveBeenCalled();
    });

    it.each(['0', '10000', '1939.5', 'abc'])('rebutja l’any no vàlid: %s', async (any) => {
      await creaImatge();

      const result = await obtenirSubmitHandler()(
        crearFormData({
          any,
          fitxer: crearFitxer(),
        })
      );

      expect(result).toEqual({
        fieldErrors: {
          data_imatge: 'L’any ha de ser un nombre enter entre 1 i 9999.',
          any: 'L’any ha de ser un nombre enter entre 1 i 9999.',
        },
      });

      expect(mocks.createExecute).not.toHaveBeenCalled();
    });
  });

  describe('creació', () => {
    it('crea la imatge amb les dades correctes i transforma el fitxer', async () => {
      mocks.createExecute.mockResolvedValueOnce(crearImatge());

      await creaImatge();

      const fitxer = crearFitxer();
      const content = await fitxer.arrayBuffer();

      await obtenirSubmitHandler()(
        crearFormData({
          imatge: '  Fotografia de prova  ',
          tipus: 'persona',
          dataImatge: '1939-01-01',
          fitxer,
        })
      );

      expect(mocks.createExecute).toHaveBeenCalledWith({
        imatge: 'Fotografia de prova',
        tipus: 'persona',
        dataImatge: '1939-01-01',
        any: null,
        fitxer: {
          name: 'fotografia.jpg',
          mimeType: 'image/jpeg',
          content,
        },
      });
    });

    it('permet crear una imatge indicant només l’any', async () => {
      mocks.createExecute.mockResolvedValueOnce(crearImatge());

      await creaImatge();

      const fitxer = crearFitxer();

      await obtenirSubmitHandler()(
        crearFormData({
          any: '1939',
          fitxer,
        })
      );

      expect(mocks.createExecute).toHaveBeenCalledWith(
        expect.objectContaining({
          dataImatge: null,
          any: 1939,
        })
      );
    });

    it('permet crear una imatge sense data ni any', async () => {
      mocks.createExecute.mockResolvedValueOnce(crearImatge());

      await creaImatge();

      await obtenirSubmitHandler()(
        crearFormData({
          fitxer: crearFitxer(),
        })
      );

      expect(mocks.createExecute).toHaveBeenCalledWith(
        expect.objectContaining({
          dataImatge: null,
          any: null,
        })
      );
    });

    it('retorna un error si no s’ha seleccionat cap fitxer', async () => {
      await creaImatge();

      const result = await obtenirSubmitHandler()(crearFormData());

      expect(result).toEqual({
        formError: 'Has de seleccionar un fitxer d’imatge.',
      });

      expect(mocks.createExecute).not.toHaveBeenCalled();
    });

    it('mostra l’avís d’èxit i l’enllaç a la fitxa de la imatge', async () => {
      mocks.createExecute.mockResolvedValueOnce(crearImatge());

      await creaImatge();

      await obtenirSubmitHandler()(
        crearFormData({
          fitxer: crearFitxer(),
        })
      );

      const container = obtenirContenidor();
      const alert = container.querySelector('.alert-success');
      const link = container.querySelector('a.alert-link');

      expect(alert?.textContent).toContain('La imatge s’ha creat correctament.');

      expect(link?.textContent).toBe('Veure la fitxa de la imatge');
      expect(link?.getAttribute('href')).toBe('/gestio/auxiliars/fitxa-imatge/imatge%2F123');
    });

    it('retorna el missatge d’error si falla la creació', async () => {
      mocks.createExecute.mockRejectedValueOnce(new Error('Error desant la imatge'));

      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);

      await creaImatge();

      const result = await obtenirSubmitHandler()(
        crearFormData({
          fitxer: crearFitxer(),
        })
      );

      expect(result).toEqual({
        formError: 'Error desant la imatge',
      });

      expect(consoleSpy).toHaveBeenCalledWith('Error creant la imatge:', expect.any(Error));
    });
  });
});
