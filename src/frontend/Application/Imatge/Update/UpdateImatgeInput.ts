import type { Imatge } from '../../../Domain/Imatge/Entity/Imatge';
import type { ImatgeFile } from './ImatgeFile';

export interface UpdateImatgeInput {
  imatge: string;
  tipus: Imatge['tipus'];
  dataImatge: string | null;
  any: number | null;
  fitxer?: ImatgeFile | null;
}
