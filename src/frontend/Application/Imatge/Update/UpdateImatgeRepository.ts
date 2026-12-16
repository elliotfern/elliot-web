import type { Imatge } from '../../../Domain/Imatge/Entity/Imatge';
import type { UpdateImatgeInput } from './UpdateImatgeInput';

export interface UpdateImatgeRepository {
  update(id: string, input: UpdateImatgeInput): Promise<Imatge>;
}
