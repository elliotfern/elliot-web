import { describe, expect, it, vi } from 'vitest';

import type { Imatge } from '../../../../../../src/frontend/Domain/Imatge/Entity/Imatge';
import type { UpdateImatgeInput } from '../../../../../../src/frontend/Application/Imatge/Update/UpdateImatgeInput';
import type { UpdateImatgeRepository } from '../../../../../../src/frontend/Application/Imatge/Update/UpdateImatgeRepository';
import { UpdateImatge } from '../../../../../../src/frontend/Application/Imatge/Update/UpdateImatge';

function crearImatge(): Imatge {
  return {
    id: '019b1234-5678-7abc-8def-0123456789ab',
    imatge: 'Fotografia actualitzada',
    fitxer: 'fotografia.jpg',
    extension: 'jpg',
    tipus: 'persona',
    data_imatge: '1939-01-01',
    any: null,
    date_created: '2026-12-16 09:00:00',
    date_modified: '2026-12-16 09:30:00',
  };
}

function crearInput(overrides: Partial<UpdateImatgeInput> = {}): UpdateImatgeInput {
  return {
    imatge: 'Fotografia actualitzada',
    tipus: 'persona',
    dataImatge: '1939-01-01',
    any: null,
    ...overrides,
  };
}

describe('UpdateImatge', () => {
  it('actualiza una imagen delegando la operación en el repositorio', async () => {
    const id = '019b1234-5678-7abc-8def-0123456789ab';
    const input = crearInput();
    const imatgeEsperada = crearImatge();

    const repository: UpdateImatgeRepository = {
      update: vi.fn().mockResolvedValue(imatgeEsperada),
    };

    const useCase = new UpdateImatge(repository);

    const resultat = await useCase.execute(id, input);

    expect(repository.update).toHaveBeenCalledOnce();
    expect(repository.update).toHaveBeenCalledWith(id, input);
    expect(resultat).toEqual(imatgeEsperada);
  });

  it('rechaza la actualización cuando se indican simultáneamente una fecha y un año', async () => {
    const id = '019b1234-5678-7abc-8def-0123456789ab';
    const input = crearInput({
      dataImatge: '1939-01-01',
      any: 1939,
    });

    const repository: UpdateImatgeRepository = {
      update: vi.fn(),
    };

    const useCase = new UpdateImatge(repository);

    await expect(useCase.execute(id, input)).rejects.toThrow('La data de la imatge i l’any no es poden indicar simultàniament.');

    expect(repository.update).not.toHaveBeenCalled();
  });

  it('permite actualizar indicando únicamente un año', async () => {
    const id = '019b1234-5678-7abc-8def-0123456789ab';
    const input = crearInput({
      dataImatge: null,
      any: 1939,
    });

    const imatgeEsperada = crearImatge();

    const repository: UpdateImatgeRepository = {
      update: vi.fn().mockResolvedValue(imatgeEsperada),
    };

    const useCase = new UpdateImatge(repository);

    const resultat = await useCase.execute(id, input);

    expect(repository.update).toHaveBeenCalledWith(id, input);
    expect(resultat).toEqual(imatgeEsperada);
  });

  it('permite actualizar sin fecha ni año', async () => {
    const id = '019b1234-5678-7abc-8def-0123456789ab';
    const input = crearInput({
      dataImatge: null,
      any: null,
    });

    const imatgeEsperada = crearImatge();

    const repository: UpdateImatgeRepository = {
      update: vi.fn().mockResolvedValue(imatgeEsperada),
    };

    const useCase = new UpdateImatge(repository);

    const resultat = await useCase.execute(id, input);

    expect(repository.update).toHaveBeenCalledWith(id, input);
    expect(resultat).toEqual(imatgeEsperada);
  });

  it('propaga los errores del repositorio', async () => {
    const id = '019b1234-5678-7abc-8def-0123456789ab';
    const input = crearInput();

    const repository: UpdateImatgeRepository = {
      update: vi.fn().mockRejectedValue(new Error('Error de persistencia')),
    };

    const useCase = new UpdateImatge(repository);

    await expect(useCase.execute(id, input)).rejects.toThrow('Error de persistencia');
  });
});
