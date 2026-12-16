export interface Imatge {
  id: string;
  imatge: string;
  fitxer: string;
  extension: string;
  tipus: string;
  data_imatge: string | null;
  any: number | null;
  date_created: string;
  date_modified: string | null;
}
