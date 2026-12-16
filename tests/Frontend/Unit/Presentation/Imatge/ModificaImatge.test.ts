import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { Imatge } from '../../../../../src/frontend/Domain/Imatge/Entity/Imatge';
import type { UpdateImatgeInput } from '../../../../../src/frontend/Application/Imatge/Update/UpdateImatgeInput';
import type { FormConfig, FormSubmitResult } from '../../../../../src/frontend/Presentation/Components/Form/Types/FormConfig';

type SubmitHandler = (formData: FormData) => Promise<FormSubmitResult | void>;

type RenderFunction = (container: HTMLElement, config: FormConfig, onSubmit: SubmitHandler) => HTMLFormElement;

const mocks = vi.hoisted(() => ({
  render: vi.fn<RenderFunction>(),
  getExecute: vi.fn<(id: string) => Promise<Imatge>>(),
  updateExecute: vi.fn<(id: string, input: UpdateImatgeInput) => Promise<Imatge>>(),
}));

vi.mock('../../../../../src/frontend/Infrastructure/Api/Imatge/ImatgeApiRepository', () => ({
  ImatgeApiRepository: class {},
}));

vi.mock('../../../../../src/frontend/Application/Imatge/Get/GetImatge', () => ({
  GetImatge: class {
    execute = mocks.getExecute;
  },
}));

vi.mock('../../../../../src/frontend/Application/Imatge/Update/UpdateImatge', () => ({
  UpdateImatge: class {
    execute = mocks.updateExecute;
  },
}));

vi.mock('../../../../../src/frontend/Presentation/Components/Form/FormBuilder', () => ({
  FormBuilder: class {
    render = mocks.render;
  },
}));

import { modificaImatge } from '../../../../../src/frontend/Presentation/Imatge/ModificaImatge';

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
  const container = document.getElementById('ModificaImatge');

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

  const file = new File([content], 'fotografia-nova.jpg', {
    type: 'image/jpeg',
  });

  Object.defineProperty(file, 'arrayBuffer', {
    value: vi.fn().mockResolvedValue(content),
  });

  return file;
}

function crearFormData(opcions?: { imatge?: string; tipus?: string; dataImatge?: string; any?: string; fitxer?: File }): FormData {
  const formData = new FormData();

  formData.append('imatge', opcions?.imatge ?? 'Fotografia modificada');
  formData.append('tipus', opcions?.tipus ?? 'persona');
  formData.append('data_imatge', opcions?.dataImatge ?? '');
  formData.append('any', opcions?.any ?? '');

  if (opcions?.fitxer) {
    formData.append('fitxer', opcions.fitxer);
  }

  return formData;
}

describe('modificaImatge', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="ModificaImatge"></div>';

    mocks.render.mockReset();
    mocks.getExecute.mockReset();
    mocks.updateExecute.mockReset();

    mocks.render.mockReturnValue(document.createElement('form'));
    mocks.getExecute.mockResolvedValue(crearImatge());
    mocks.updateExecute.mockResolvedValue(crearImatge());
  });

  describe('inicialització', () => {
    it('no inicialitza el formulari si no existeix el contenidor', async () => {
      document.body.innerHTML = '';

      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);

      await modificaImatge('123');

      expect(consoleSpy).toHaveBeenCalledWith('No s’ha trobat el contenidor ModificaImatge.');

      expect(mocks.getExecute).not.toHaveBeenCalled();
      expect(mocks.render).not.toHaveBeenCalled();
    });

    it('mostra un error si l’identificador és buit', async () => {
      await modificaImatge('');

      expect(obtenirContenidor().querySelector('.alert-danger')?.textContent).toBe('No s’ha indicat cap identificador d’imatge.');

      expect(mocks.getExecute).not.toHaveBeenCalled();
      expect(mocks.render).not.toHaveBeenCalled();
    });

    it('mostra un error si l’identificador només conté espais', async () => {
      await modificaImatge('   ');

      expect(obtenirContenidor().querySelector('.alert-danger')?.textContent).toBe('No s’ha indicat cap identificador d’imatge.');

      expect(mocks.getExecute).not.toHaveBeenCalled();
    });

    it('obté la imatge i renderitza el formulari', async () => {
      await modificaImatge('123');

      expect(mocks.getExecute).toHaveBeenCalledOnce();
      expect(mocks.getExecute).toHaveBeenCalledWith('123');

      expect(mocks.render).toHaveBeenCalledOnce();
      expect(mocks.render).toHaveBeenCalledWith(obtenirContenidor(), expect.any(Object), expect.any(Function));
    });

    it('configura els camps amb els valors actuals de la imatge', async () => {
      await modificaImatge('123');

      const config = obtenirConfiguracio();

      expect(config.id).toBe('formModificaImatge');
      expect(config.title).toBe('Modificar imatge');
      expect(config.submitLabel).toBe('Desar modificacions');

      expect(config.fields.map((field) => field.name)).toEqual(['imatge', 'tipus', 'data_imatge', 'any', 'fitxer']);

      const campImatge = config.fields.find((field) => field.name === 'imatge');
      const campTipus = config.fields.find((field) => field.name === 'tipus');
      const campData = config.fields.find((field) => field.name === 'data_imatge');
      const campAny = config.fields.find((field) => field.name === 'any');
      const campFitxer = config.fields.find((field) => field.name === 'fitxer');

      expect(campImatge?.defaultValue).toBe('Fotografia de prova');
      expect(campTipus?.defaultValue).toBe('persona');
      expect(campData?.defaultValue).toBe('1939-01-01');
      expect(campAny?.defaultValue).toBe('');

      expect(campFitxer?.type).toBe('file');
      expect(campFitxer?.required).not.toBe(true);
    });

    it('utilitza valors buits quan la imatge no té data ni any', async () => {
      mocks.getExecute.mockResolvedValueOnce({
        ...crearImatge(),
        data_imatge: null,
        any: null,
      });

      await modificaImatge('123');

      const config = obtenirConfiguracio();

      const campData = config.fields.find((field) => field.name === 'data_imatge');
      const campAny = config.fields.find((field) => field.name === 'any');

      expect(campData?.defaultValue).toBe('');
      expect(campAny?.defaultValue).toBe('');
    });

    it('mostra un error si falla la inicialització del formulari', async () => {
      mocks.render.mockImplementationOnce(() => {
        throw new Error('Error de renderització');
      });

      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);

      await modificaImatge('123');

      expect(consoleSpy).toHaveBeenCalledWith('Error obtenint la imatge per modificar:', expect.any(Error));

      expect(obtenirContenidor().querySelector('.alert-danger')?.textContent).toBe('No s’ha pogut obtenir la informació de la imatge.');
    });

    it('mostra un error si falla l’obtenció de la imatge', async () => {
      mocks.getExecute.mockRejectedValueOnce(new Error('Error obtenint la imatge'));

      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);

      await modificaImatge('123');

      expect(consoleSpy).toHaveBeenCalledWith('Error obtenint la imatge per modificar:', expect.any(Error));

      expect(obtenirContenidor().querySelector('.alert-danger')?.textContent).toBe('No s’ha pogut obtenir la informació de la imatge.');

      expect(mocks.render).not.toHaveBeenCalled();
    });
  });

  describe('validació', () => {
    it('no permet indicar una data i un any simultàniament', async () => {
      await modificaImatge('123');

      const result = await obtenirSubmitHandler()(
        crearFormData({
          dataImatge: '1939-01-01',
          any: '1939',
        })
      );

      expect(result).toEqual({
        fieldErrors: {
          data_imatge: 'Has d’indicar una data o un any, però no tots dos alhora.',
          any: 'Has d’indicar una data o un any, però no tots dos alhora.',
        },
      });

      expect(mocks.updateExecute).not.toHaveBeenCalled();
    });

    it.each(['0', '10000', '1939.5', 'abc'])('rebutja l’any no vàlid: %s', async (any) => {
      await modificaImatge('123');

      const result = await obtenirSubmitHandler()(crearFormData({ any }));

      expect(result).toEqual({
        fieldErrors: {
          data_imatge: 'L’any ha de ser un nombre enter entre 1 i 9999.',
          any: 'L’any ha de ser un nombre enter entre 1 i 9999.',
        },
      });

      expect(mocks.updateExecute).not.toHaveBeenCalled();
    });
  });

  describe('actualització', () => {
    it('actualitza les dades sense substituir el fitxer existent', async () => {
      await modificaImatge('123');

      await obtenirSubmitHandler()(
        crearFormData({
          imatge: '  Fotografia modificada  ',
          tipus: 'persona',
          dataImatge: '1940-01-01',
        })
      );

      expect(mocks.updateExecute).toHaveBeenCalledOnce();
      expect(mocks.updateExecute).toHaveBeenCalledWith('123', {
        imatge: 'Fotografia modificada',
        tipus: 'persona',
        dataImatge: '1940-01-01',
        any: null,
      });

      const input = mocks.updateExecute.mock.calls[0]?.[1];

      expect(input).toBeDefined();
      expect(input).not.toHaveProperty('fitxer');
    });

    it('substitueix el fitxer quan se n’ha seleccionat un de nou', async () => {
      await modificaImatge('123');

      const fitxer = crearFitxer();
      const content = await fitxer.arrayBuffer();

      await obtenirSubmitHandler()(crearFormData({ fitxer }));

      expect(mocks.updateExecute).toHaveBeenCalledWith(
        '123',
        expect.objectContaining({
          fitxer: {
            name: 'fotografia-nova.jpg',
            mimeType: 'image/jpeg',
            content,
          },
        })
      );
    });

    it('permet actualitzar indicant només l’any', async () => {
      await modificaImatge('123');

      await obtenirSubmitHandler()(
        crearFormData({
          any: '1939',
        })
      );

      expect(mocks.updateExecute).toHaveBeenCalledWith(
        '123',
        expect.objectContaining({
          dataImatge: null,
          any: 1939,
        })
      );
    });

    it('permet actualitzar sense data ni any', async () => {
      await modificaImatge('123');

      await obtenirSubmitHandler()(crearFormData());

      expect(mocks.updateExecute).toHaveBeenCalledWith(
        '123',
        expect.objectContaining({
          dataImatge: null,
          any: null,
        })
      );
    });

    it('mostra el missatge d’èxit i l’enllaç a la fitxa', async () => {
      await modificaImatge('imatge/123');

      await obtenirSubmitHandler()(crearFormData());

      const container = obtenirContenidor();
      const alert = container.querySelector('.alert-success');
      const link = container.querySelector('a.alert-link');

      expect(alert?.textContent).toContain('La imatge s’ha actualitzat correctament.');

      expect(link?.textContent).toBe('Tornar a la fitxa de la imatge');
      expect(link?.getAttribute('href')).toBe('/gestio/auxiliars/fitxa-imatge/imatge%2F123');
    });

    it('retorna un error si falla l’actualització', async () => {
      mocks.updateExecute.mockRejectedValueOnce(new Error('Error desant les modificacions'));

      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);

      await modificaImatge('123');

      const result = await obtenirSubmitHandler()(crearFormData());

      expect(result).toEqual({
        formError: 'Error desant les modificacions',
      });

      expect(consoleSpy).toHaveBeenCalledWith('Error actualitzant la imatge:', expect.any(Error));
    });
  });
});
