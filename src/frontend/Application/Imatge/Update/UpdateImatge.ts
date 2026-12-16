import type { Imatge } from '../../../Domain/Imatge/Entity/Imatge';
import type { UpdateImatgeRepository } from './UpdateImatgeRepository';
import type { UpdateImatgeInput } from './UpdateImatgeInput';

export class UpdateImatge {
  constructor(private readonly repository: UpdateImatgeRepository) {}

  async execute(id: string, input: UpdateImatgeInput): Promise<Imatge> {
    if (input.dataImatge !== null && input.any !== null) {
      throw new Error('La data de la imatge i l’any no es poden indicar simultàniament.');
    }

    return this.repository.update(id, input);
  }
}
