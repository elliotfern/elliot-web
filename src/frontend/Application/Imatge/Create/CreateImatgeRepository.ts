import type { Imatge } from '../../../Domain/Imatge/Entity/Imatge';
import type { CreateImatgeInput } from './CreateImatgeInput';

export interface CreateImatgeRepository {
  create(input: CreateImatgeInput): Promise<Imatge>;
}
