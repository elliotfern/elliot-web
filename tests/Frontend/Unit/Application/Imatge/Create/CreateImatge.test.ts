import { describe, expect, it, vi } from 'vitest';

import type { Imatge } from '../../../../../../src/frontend/Domain/Imatge/Entity/Imatge';
import type { CreateImatgeInput } from '../../../../../../src/frontend/Application/Imatge/Create/CreateImatgeInput';
import type { CreateImatgeRepository } from '../../../../../../src/frontend/Application/Imatge/Create/CreateImatgeRepository';
import { CreateImatge } from '../../../../../../src/frontend/Application/Imatge/Create/CreateImatge';

function crearImatge(): Imatge {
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
  };
}

function crearInput(overrides: Partial<CreateImatgeInput> = {}): CreateImatgeInput {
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
    ...overrides,
  };
}

describe('CreateImatge', () => {
  it('crea una imatge delegando la operación en el repositorio', async () => {
    const input = crearInput();
    const imatgeEsperada = crearImatge();

    const repository: CreateImatgeRepository = {
      create: vi.fn().mockResolvedValue(imatgeEsperada),
    };

    const useCase = new CreateImatge(repository);

    const resultat = await useCase.execute(input);

    expect(repository.create).toHaveBeenCalledOnce();
    expect(repository.create).toHaveBeenCalledWith(input);
    expect(resultat).toEqual(imatgeEsperada);
  });

  it('rechaza la creación cuando se indican simultáneamente una fecha y un año', async () => {
    const input = crearInput({
      dataImatge: '1939-01-01',
      any: 1939,
    });

    const repository: CreateImatgeRepository = {
      create: vi.fn(),
    };

    const useCase = new CreateImatge(repository);

    await expect(useCase.execute(input)).rejects.toThrow('La data de la imatge i l’any no es poden indicar simultàniament.');

    expect(repository.create).not.toHaveBeenCalled();
  });

  it('permite crear una imagen indicando únicamente un año', async () => {
    const input = crearInput({
      dataImatge: null,
      any: 1939,
    });

    const imatgeEsperada = crearImatge();

    const repository: CreateImatgeRepository = {
      create: vi.fn().mockResolvedValue(imatgeEsperada),
    };

    const useCase = new CreateImatge(repository);

    const resultat = await useCase.execute(input);

    expect(repository.create).toHaveBeenCalledWith(input);
    expect(resultat).toEqual(imatgeEsperada);
  });

  it('permite crear una imagen sin fecha ni año', async () => {
    const input = crearInput({
      dataImatge: null,
      any: null,
    });

    const imatgeEsperada = crearImatge();

    const repository: CreateImatgeRepository = {
      create: vi.fn().mockResolvedValue(imatgeEsperada),
    };

    const useCase = new CreateImatge(repository);

    const resultat = await useCase.execute(input);

    expect(repository.create).toHaveBeenCalledWith(input);
    expect(resultat).toEqual(imatgeEsperada);
  });

  it('propaga los errores del repositorio', async () => {
    const input = crearInput();

    const repository: CreateImatgeRepository = {
      create: vi.fn().mockRejectedValue(new Error('Error de persistencia')),
    };

    const useCase = new CreateImatge(repository);

    await expect(useCase.execute(input)).rejects.toThrow('Error de persistencia');
  });
});
