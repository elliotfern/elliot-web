import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { Imatge } from '../../../../../../src/frontend/Domain/Imatge/Entity/Imatge';
import type { CreateImatgeInput } from '../../../../../../src/frontend/Application/Imatge/Create/CreateImatgeInput';
import type { UpdateImatgeInput } from '../../../../../../src/frontend/Application/Imatge/Update/UpdateImatgeInput';

const { apiSymfonyMock } = vi.hoisted(() => ({
  apiSymfonyMock: {
    get: vi.fn(),
    getResponse: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
}));

vi.mock('../../../../../../src/frontend/Infrastructure/Api/Client/ApiClient', () => ({
  apiSymfony: apiSymfonyMock,
}));

import { ImatgeApiRepository } from '../../../../../../src/frontend/Infrastructure/Api/Imatge/ImatgeApiRepository';

function crearImatge(overrides: Partial<Imatge> = {}): Imatge {
  return {
    id: '019b1234-5678-7abc-8def-0123456789ab',
    imatge: 'Fotografia de prova',
    fitxer: 'fotografia.jpg',
    extension: 'jpg',
    tipus: 'persona',
    data_imatge: '1939-01-01',
    any: null,
    date_created: '2026-12-16 09:00:00',
    date_modified: null,
    ...overrides,
  };
}

function crearRespostaPaginada(imatges: Imatge[], page: number, totalPages: number, total = imatges.length) {
  return {
    data: { imatges },
    meta: {
      pagination: {
        page,
        limit: 100,
        total,
        total_pages: totalPages,
      },
    },
  };
}

function crearInputCreacio(): CreateImatgeInput {
  return {
    imatge: 'Fotografia de prova',
    tipus: 'persona',
    dataImatge: '1939-01-01',
    any: null,
    fitxer: {
      name: 'fotografia.jpg',
      mimeType: 'image/jpeg',
      content: new ArrayBuffer(8),
    },
  };
}

function crearInputActualitzacio(overrides: Partial<UpdateImatgeInput> = {}): UpdateImatgeInput {
  return {
    imatge: 'Fotografia actualitzada',
    tipus: 'persona',
    dataImatge: '1939-01-01',
    any: null,
    ...overrides,
  };
}

describe('ImatgeApiRepository', () => {
  const repository = new ImatgeApiRepository();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getById', () => {
    it('obtiene una imagen por su identificador', async () => {
      const imatge = crearImatge();

      apiSymfonyMock.get.mockResolvedValue({ imatge });

      const resultat = await repository.getById(imatge.id);

      expect(apiSymfonyMock.get).toHaveBeenCalledOnce();
      expect(apiSymfonyMock.get).toHaveBeenCalledWith(`/imatge/${imatge.id}`);
      expect(resultat).toEqual(imatge);
    });

    it('codifica el identificador antes de construir el endpoint', async () => {
      const id = 'id de prueba/123';

      apiSymfonyMock.get.mockResolvedValue({
        imatge: crearImatge({ id }),
      });

      await repository.getById(id);

      expect(apiSymfonyMock.get).toHaveBeenCalledWith(`/imatge/${encodeURIComponent(id)}`);
    });

    it('propaga los errores de la API', async () => {
      apiSymfonyMock.get.mockRejectedValue(new Error('Error API'));

      await expect(repository.getById('123')).rejects.toThrow('Error API');
    });
  });

  describe('getAll', () => {
    it('obtiene las imágenes cuando solo existe una página', async () => {
      const imatges = [
        crearImatge(),
        crearImatge({
          id: '019b1234-5678-7abc-8def-0123456789ac',
          imatge: 'Segunda fotografía',
        }),
      ];

      apiSymfonyMock.getResponse.mockResolvedValue(crearRespostaPaginada(imatges, 1, 1, 2));

      const resultat = await repository.getAll();

      expect(apiSymfonyMock.getResponse).toHaveBeenCalledOnce();
      expect(apiSymfonyMock.getResponse).toHaveBeenCalledWith('/imatges', { page: 1, limit: 100 });
      expect(resultat).toEqual(imatges);
    });

    it('obtiene todas las páginas y combina sus imágenes', async () => {
      const primeraPagina = [crearImatge()];

      const segundaPagina = [
        crearImatge({
          id: '019b1234-5678-7abc-8def-0123456789ac',
          imatge: 'Segunda fotografía',
        }),
      ];

      apiSymfonyMock.getResponse.mockResolvedValueOnce(crearRespostaPaginada(primeraPagina, 1, 2, 2)).mockResolvedValueOnce(crearRespostaPaginada(segundaPagina, 2, 2, 2));

      const resultat = await repository.getAll();

      expect(apiSymfonyMock.getResponse).toHaveBeenCalledTimes(2);

      expect(apiSymfonyMock.getResponse).toHaveBeenNthCalledWith(1, '/imatges', { page: 1, limit: 100 });

      expect(apiSymfonyMock.getResponse).toHaveBeenNthCalledWith(2, '/imatges', { page: 2, limit: 100 });

      expect(resultat).toEqual([...primeraPagina, ...segundaPagina]);
    });

    it('obtiene todas las páginas adicionales disponibles', async () => {
      const primeraPagina = [crearImatge()];
      const segundaPagina = [crearImatge({ id: 'segunda', imatge: 'Segunda' })];
      const terceraPagina = [crearImatge({ id: 'tercera', imatge: 'Tercera' })];

      apiSymfonyMock.getResponse
        .mockResolvedValueOnce(crearRespostaPaginada(primeraPagina, 1, 3, 3))
        .mockResolvedValueOnce(crearRespostaPaginada(segundaPagina, 2, 3, 3))
        .mockResolvedValueOnce(crearRespostaPaginada(terceraPagina, 3, 3, 3));

      const resultat = await repository.getAll();

      expect(apiSymfonyMock.getResponse).toHaveBeenCalledTimes(3);
      expect(resultat).toEqual([...primeraPagina, ...segundaPagina, ...terceraPagina]);
    });

    it('rechaza una respuesta sin metadatos de paginación', async () => {
      apiSymfonyMock.getResponse.mockResolvedValue({
        data: { imatges: [] },
        meta: {},
      });

      await expect(repository.getAll()).rejects.toThrow('La resposta de l’API no conté metadades de paginació vàlides.');

      expect(apiSymfonyMock.getResponse).toHaveBeenCalledOnce();
    });

    it('rechaza metadatos de paginación con tipos incorrectos', async () => {
      apiSymfonyMock.getResponse.mockResolvedValue({
        data: { imatges: [] },
        meta: {
          pagination: {
            page: '1',
            limit: 100,
            total: 0,
            total_pages: 1,
          },
        },
      });

      await expect(repository.getAll()).rejects.toThrow('Les metadades de paginació tenen un format incorrecte.');
    });

    it('propaga los errores de las peticiones de páginas adicionales', async () => {
      apiSymfonyMock.getResponse.mockResolvedValueOnce(crearRespostaPaginada([crearImatge()], 1, 2, 2)).mockRejectedValueOnce(new Error('Error al obtener la segunda página'));

      await expect(repository.getAll()).rejects.toThrow('Error al obtener la segunda página');
    });
  });

  describe('create', () => {
    it('crea una imagen enviando sus datos y el archivo mediante FormData', async () => {
      const input = crearInputCreacio();
      const imatgeEsperada = crearImatge();

      apiSymfonyMock.post.mockResolvedValue({
        imatge: imatgeEsperada,
      });

      const resultat = await repository.create(input);

      expect(apiSymfonyMock.post).toHaveBeenCalledOnce();

      const [endpoint, body] = apiSymfonyMock.post.mock.calls[0] as [string, FormData];

      expect(endpoint).toBe('/imatge');
      expect(body).toBeInstanceOf(FormData);
      expect(body.get('imatge')).toBe(input.imatge);
      expect(body.get('tipus')).toBe(input.tipus);
      expect(body.get('data_imatge')).toBe(input.dataImatge);
      expect(body.get('any')).toBe('');

      const fitxer = body.get('fitxer');

      expect(fitxer).toBeInstanceOf(File);
      expect((fitxer as File).name).toBe('fotografia.jpg');
      expect((fitxer as File).type).toBe('image/jpeg');

      expect(resultat).toEqual(imatgeEsperada);
    });

    it('envía valores vacíos cuando no se indica fecha ni año', async () => {
      const input: CreateImatgeInput = {
        ...crearInputCreacio(),
        dataImatge: null,
        any: null,
      };

      apiSymfonyMock.post.mockResolvedValue({
        imatge: crearImatge(),
      });

      await repository.create(input);

      const body = apiSymfonyMock.post.mock.calls[0][1] as FormData;

      expect(body.get('data_imatge')).toBe('');
      expect(body.get('any')).toBe('');
    });

    it('envía el año cuando no se indica una fecha', async () => {
      const input: CreateImatgeInput = {
        ...crearInputCreacio(),
        dataImatge: null,
        any: 1939,
      };

      apiSymfonyMock.post.mockResolvedValue({
        imatge: crearImatge({ data_imatge: null, any: 1939 }),
      });

      await repository.create(input);

      const body = apiSymfonyMock.post.mock.calls[0][1] as FormData;

      expect(body.get('data_imatge')).toBe('');
      expect(body.get('any')).toBe('1939');
    });

    it('propaga los errores de la API', async () => {
      apiSymfonyMock.post.mockRejectedValue(new Error('Error al crear'));

      await expect(repository.create(crearInputCreacio())).rejects.toThrow('Error al crear');
    });
  });

  describe('update', () => {
    it('actualiza una imagen incluyendo el archivo nuevo', async () => {
      const id = '019b1234-5678-7abc-8def-0123456789ab';

      const input = crearInputActualitzacio({
        fitxer: {
          name: 'nueva-fotografia.jpg',
          mimeType: 'image/jpeg',
          content: new ArrayBuffer(8),
        },
      });

      const imatgeEsperada = crearImatge();

      apiSymfonyMock.put.mockResolvedValue({
        imatge: imatgeEsperada,
      });

      const resultat = await repository.update(id, input);

      expect(apiSymfonyMock.put).toHaveBeenCalledOnce();

      const [endpoint, body] = apiSymfonyMock.put.mock.calls[0] as [string, FormData];

      expect(endpoint).toBe(`/imatge/${id}`);
      expect(body).toBeInstanceOf(FormData);
      expect(body.get('imatge')).toBe(input.imatge);
      expect(body.get('tipus')).toBe(input.tipus);
      expect(body.get('data_imatge')).toBe(input.dataImatge);
      expect(body.get('any')).toBe('');

      const fitxer = body.get('fitxer');

      expect(fitxer).toBeInstanceOf(File);
      expect((fitxer as File).name).toBe('nueva-fotografia.jpg');

      expect(resultat).toEqual(imatgeEsperada);
    });

    it('actualiza una imagen sin enviar un archivo nuevo', async () => {
      const id = '019b1234-5678-7abc-8def-0123456789ab';
      const input = crearInputActualitzacio();

      apiSymfonyMock.put.mockResolvedValue({
        imatge: crearImatge(),
      });

      await repository.update(id, input);

      const body = apiSymfonyMock.put.mock.calls[0][1] as FormData;

      expect(body.has('imatge')).toBe(true);
      expect(body.has('tipus')).toBe(true);
      expect(body.has('fitxer')).toBe(false);
    });

    it('envía el año como texto cuando no se indica una fecha', async () => {
      const input = crearInputActualitzacio({
        dataImatge: null,
        any: 1939,
      });

      apiSymfonyMock.put.mockResolvedValue({
        imatge: crearImatge({ data_imatge: null, any: 1939 }),
      });

      await repository.update('123', input);

      const body = apiSymfonyMock.put.mock.calls[0][1] as FormData;

      expect(body.get('data_imatge')).toBe('');
      expect(body.get('any')).toBe('1939');
    });

    it('propaga los errores de la API', async () => {
      apiSymfonyMock.put.mockRejectedValue(new Error('Error al actualizar'));

      await expect(repository.update('123', crearInputActualitzacio())).rejects.toThrow('Error al actualizar');
    });
  });

  describe('delete', () => {
    it('elimina una imagen por su identificador', async () => {
      const id = '019b1234-5678-7abc-8def-0123456789ab';

      apiSymfonyMock.delete.mockResolvedValue(undefined);

      await expect(repository.delete(id)).resolves.toBeUndefined();

      expect(apiSymfonyMock.delete).toHaveBeenCalledOnce();
      expect(apiSymfonyMock.delete).toHaveBeenCalledWith(`/imatge/${id}`);
    });

    it('codifica el identificador antes de construir el endpoint', async () => {
      const id = 'id de prueba/123';

      apiSymfonyMock.delete.mockResolvedValue(undefined);

      await repository.delete(id);

      expect(apiSymfonyMock.delete).toHaveBeenCalledWith(`/imatge/${encodeURIComponent(id)}`);
    });

    it('propaga los errores de la API', async () => {
      apiSymfonyMock.delete.mockRejectedValue(new Error('Error al eliminar'));

      await expect(repository.delete('123')).rejects.toThrow('Error al eliminar');
    });
  });
});
