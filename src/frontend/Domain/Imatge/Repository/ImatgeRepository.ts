import { Imatge } from '../Entity/Imatge';

export interface ImatgeRepository {
  getAll(): Promise<Imatge[]>;
  getById(id: string): Promise<Imatge>;
  delete(id: string): Promise<void>;
}
