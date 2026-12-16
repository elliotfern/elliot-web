import { Imatge } from '../../../Domain/Imatge/Entity/Imatge';
import { ImatgeRepository } from '../../../Domain/Imatge/Repository/ImatgeRepository';

export class GetImatge {
  constructor(private readonly repository: ImatgeRepository) {}

  async execute(id: string): Promise<Imatge> {
    return this.repository.getById(id);
  }
}
