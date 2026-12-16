import type { Imatge } from '../../../Domain/Imatge/Entity/Imatge';
import type { ImatgeRepository } from '../../../Domain/Imatge/Repository/ImatgeRepository';
import type { CreateImatgeRepository } from '../../../Application/Imatge/Create/CreateImatgeRepository';
import type { CreateImatgeInput } from '../../../Application/Imatge/Create/CreateImatgeInput';
import type { UpdateImatgeRepository } from '../../../Application/Imatge/Update/UpdateImatgeRepository';
import type { UpdateImatgeInput } from '../../../Application/Imatge/Update/UpdateImatgeInput';
import { apiSymfony } from '../Client/ApiClient';

interface ImatgesResponse {
  imatges: Imatge[];
}

interface ImatgeResponse {
  imatge: Imatge;
}

interface PaginationMetadata {
  page: number;
  limit: number;
  total: number;
  total_pages: number;
}

const ENDPOINTS = {
  LIST: '/imatges',
  CREATE: '/imatge',
  GET: (id: string): string => `/imatge/${encodeURIComponent(id)}`,
  UPDATE: (id: string): string => `/imatge/${encodeURIComponent(id)}`,
  DELETE: (id: string): string => `/imatge/${encodeURIComponent(id)}`,
} as const;

const PAGE_LIMIT = 100;

export class ImatgeApiRepository implements ImatgeRepository, CreateImatgeRepository, UpdateImatgeRepository {
  async getById(id: string): Promise<Imatge> {
    const response = await apiSymfony.get<ImatgeResponse>(ENDPOINTS.GET(id));

    return response.imatge;
  }

  async getAll(): Promise<Imatge[]> {
    const firstResponse = await apiSymfony.getResponse<ImatgesResponse>(ENDPOINTS.LIST, { page: 1, limit: PAGE_LIMIT });

    const pagination = this.getPagination(firstResponse.meta);

    if (pagination.total_pages <= 1) {
      return firstResponse.data.imatges;
    }

    const remainingRequests = Array.from({ length: pagination.total_pages - 1 }, (_, index) => index + 2);

    const remainingResponses = await Promise.all(remainingRequests.map((page) => apiSymfony.getResponse<ImatgesResponse>(ENDPOINTS.LIST, { page, limit: PAGE_LIMIT })));

    return [...firstResponse.data.imatges, ...remainingResponses.flatMap((response) => response.data.imatges)];
  }

  async create(input: CreateImatgeInput): Promise<Imatge> {
    const formData = new FormData();

    formData.append('imatge', input.imatge);
    formData.append('tipus', input.tipus);
    formData.append('data_imatge', input.dataImatge ?? '');
    formData.append('any', input.any?.toString() ?? '');

    const file = new Blob([input.fitxer.content], {
      type: input.fitxer.mimeType,
    });

    formData.append('fitxer', file, input.fitxer.name);

    const response = await apiSymfony.post<ImatgeResponse>(ENDPOINTS.CREATE, formData);

    return response.imatge;
  }

  async update(id: string, input: UpdateImatgeInput): Promise<Imatge> {
    const formData = new FormData();

    formData.append('imatge', input.imatge);
    formData.append('tipus', input.tipus);
    formData.append('data_imatge', input.dataImatge ?? '');
    formData.append('any', input.any?.toString() ?? '');

    if (input.fitxer !== null && input.fitxer !== undefined) {
      const file = new Blob([input.fitxer.content], {
        type: input.fitxer.mimeType,
      });

      formData.append('fitxer', file, input.fitxer.name);
    }

    const response = await apiSymfony.put<ImatgeResponse>(ENDPOINTS.UPDATE(id), formData);

    return response.imatge;
  }

  async delete(id: string): Promise<void> {
    await apiSymfony.delete<void>(ENDPOINTS.DELETE(id));
  }

  private getPagination(meta: Record<string, unknown>): PaginationMetadata {
    const pagination = meta.pagination;

    if (typeof pagination !== 'object' || pagination === null || !('page' in pagination) || !('limit' in pagination) || !('total' in pagination) || !('total_pages' in pagination)) {
      throw new Error('La resposta de l’API no conté metadades de paginació vàlides.');
    }

    const { page, limit, total, total_pages } = pagination;

    if (typeof page !== 'number' || typeof limit !== 'number' || typeof total !== 'number' || typeof total_pages !== 'number') {
      throw new Error('Les metadades de paginació tenen un format incorrecte.');
    }

    return { page, limit, total, total_pages };
  }
}
