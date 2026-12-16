import { ImatgeRepository } from '../../../Domain/Imatge/Repository/ImatgeRepository';

export class DeleteImatge {
  constructor(private readonly repository: ImatgeRepository) {}

  async execute(id: string): Promise<void> {
    return this.repository.delete(id);
  }
}
