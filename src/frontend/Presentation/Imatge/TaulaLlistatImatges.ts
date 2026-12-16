import { ImatgeApiRepository } from '../../Infrastructure/Api/Imatge/ImatgeApiRepository';
import { GetImatges } from '../../Application/Imatge/List/GetImatges';
import { DeleteImatge } from '../../Application/Imatge/Delete/DeleteImatge';
import { Imatge } from '../../Domain/Imatge/Entity/Imatge';
import { TaulaDinamica } from '../../types/TaulaDinamica';
import { taulaDinamica } from '../Components/Table/TaulaRender';
import { Button } from '../Components/Button/Button';
import { registerDeleteHandler, initDeleteHandlers } from '../Components/Table/handleDelete';
import { getIsAdmin } from '../../services/auth/isAdmin';
import { formatData } from '../../utils/formataData';

const DELETE_HANDLER = 'deleteImatge';

const URLS = {
  CREATE: '/gestio/auxiliars/nova-imatge',
  DETAIL: (id: string): string => `/gestio/auxiliars/fitxa-imatge/${encodeURIComponent(id)}`,
  EDIT: (id: string): string => `/gestio/auxiliars/modifica-imatge/${encodeURIComponent(id)}`,
} as const;

export async function taulaLlistatImatges(): Promise<void> {
  const isAdmin = await getIsAdmin();

  const repository = new ImatgeApiRepository();
  const getImatges = new GetImatges(repository);
  const deleteImatge = new DeleteImatge(repository);

  let imatges: Imatge[];

  try {
    imatges = await getImatges.execute();
  } catch (error) {
    console.error('Error en obtenir el llistat d’imatges:', error);
    return;
  }

  // Registrar el handler d'eliminació.
  registerDeleteHandler(DELETE_HANDLER, async (id: string): Promise<void> => {
    await deleteImatge.execute(id);
  });

  initDeleteHandlers();

  // Botó per crear una imatge nova.
  const tableContainer = document.getElementById('taulaLlistatImatges');

  if (!tableContainer) {
    console.error('No s’ha trobat el contenidor taulaLlistatImatges.');
    return;
  }

  if (isAdmin && !document.getElementById('novaImatgeButton')) {
    const createButton = Button.create('Nova imatge', URLS.CREATE);

    createButton.id = 'novaImatgeButton';
    createButton.className = 'btn btn-primary mb-3';

    tableContainer.before(createButton);
  }

  const columns: TaulaDinamica<Imatge>[] = [
    {
      header: 'Imatge',
      field: 'imatge',
    },
    {
      header: 'Fitxer',
      field: 'fitxer',
    },
    {
      header: 'Tipus',
      field: 'tipus',
    },
    {
      header: 'Any',
      field: 'any',
      sortValue: (row) => row.any,
    },
    {
      header: 'Data de la imatge',
      field: 'data_imatge',
      render: (_value: unknown, row: Imatge) => (row.data_imatge ? formatData(row.data_imatge) : '—'),
    },
    {
      header: 'Data de creació',
      field: 'date_created',
      render: (_value: unknown, row: Imatge) => formatData(row.date_created),
    },
    {
      header: 'Accions',
      field: 'id',
      render: (_value: unknown, row: Imatge): HTMLElement => {
        const actions = document.createElement('div');

        actions.className = 'd-flex flex-wrap gap-2';

        // Fitxa de la imatge.
        actions.appendChild(Button.create('Fitxa', URLS.DETAIL(row.id)));

        if (isAdmin) {
          // Modificar la imatge.
          actions.appendChild(Button.edit('Modificar', URLS.EDIT(row.id)));

          // Eliminar la imatge.
          actions.appendChild(Button.delete('Eliminar', row.id, DELETE_HANDLER));
        }

        return actions;
      },
    },
  ];

  taulaDinamica({
    data: imatges,
    containerId: 'taulaLlistatImatges',
    columns,
    filterKeys: ['imatge', 'fitxer'],
    filterByField: 'tipus',
    rowsPerPage: 25,
  });
}
