import type { Imatge } from '../../../Domain/Imatge/Entity/Imatge';
import type { CreateImatgeRepository } from './CreateImatgeRepository';
import type { CreateImatgeInput } from './CreateImatgeInput';

export class CreateImatge {
  constructor(private readonly repository: CreateImatgeRepository) {}

  async execute(input: CreateImatgeInput): Promise<Imatge> {
    if (input.dataImatge !== null && input.any !== null) {
      throw new Error('La data de la imatge i l’any no es poden indicar simultàniament.');
    }

    return this.repository.create(input);
  }
}
