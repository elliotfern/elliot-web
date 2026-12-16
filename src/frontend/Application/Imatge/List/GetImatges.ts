import { Imatge } from '../../../Domain/Imatge/Entity/Imatge';
import { ImatgeRepository } from '../../../Domain/Imatge/Repository/ImatgeRepository';

export class GetImatges {
  constructor(private readonly repository: ImatgeRepository) {}

  async execute(): Promise<Imatge[]> {
    return this.repository.getAll();
  }
}
