import type { Imatge } from '../../../Domain/Imatge/Entity/Imatge';
import type { ImatgeFile } from '../Update/ImatgeFile';

export interface CreateImatgeInput {
  imatge: string;
  tipus: Imatge['tipus'];
  dataImatge: string | null;
  any: number | null;
  fitxer: ImatgeFile;
}
